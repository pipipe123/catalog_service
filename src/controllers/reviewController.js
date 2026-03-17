const { query } = require('../config/database');
const { publishEvent } = require('../services/rabbitmq');

const getByMovie = async (req, res) => {
  try {
    const movieId = req.params.id;

    const { rows: reviews } = await query(
      `SELECT id, user_id, user_name, rating, comment, created_at
         FROM reviews WHERE movie_id = $1 ORDER BY created_at DESC`,
      [movieId]
    );

    const { rows: agg } = await query(
      `SELECT ROUND(AVG(rating)::numeric, 1) AS avg_rating, COUNT(*) AS total
         FROM reviews WHERE movie_id = $1`,
      [movieId]
    );

    return res.status(200).json({
      reviews,
      avg_rating: parseFloat(agg[0].avg_rating) || 0,
      total: parseInt(agg[0].total),
    });
  } catch (err) {
    console.error('getByMovie reviews error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

const upsert = async (req, res) => {
  try {
    const movieId = req.params.id;
    const { rating, comment } = req.body;
    const userId = req.user.id;
    const userName = req.user.name;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'rating debe ser 1-5' });
    }

    const { rows: existing } = await query(
      'SELECT id FROM reviews WHERE movie_id = $1 AND user_id = $2',
      [movieId, userId]
    );

    let review;
    if (existing.length > 0) {
      const { rows } = await query(
        `UPDATE reviews SET rating = $1, comment = $2, created_at = NOW()
         WHERE movie_id = $3 AND user_id = $4
         RETURNING id, movie_id, user_id, user_name, rating, comment, created_at`,
        [rating, comment || null, movieId, userId]
      );
      review = rows[0];
    } else {
      const { rows } = await query(
        `INSERT INTO reviews (movie_id, user_id, user_name, rating, comment)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, movie_id, user_id, user_name, rating, comment, created_at`,
        [movieId, userId, userName, rating, comment || null]
      );
      review = rows[0];
    }

    res.status(201).json(review);

    // Fire-and-forget: publish event with genre info
    try {
      const { rows: movieRows } = await query(
        `SELECT m.genre_id, g.name AS genre_name
           FROM movies m LEFT JOIN genres g ON g.id = m.genre_id
          WHERE m.id = $1`,
        [movieId]
      );
      if (movieRows.length > 0) {
        publishEvent('review.created', {
          user_id: userId,
          movie_id: parseInt(movieId),
          rating,
          genre_id: movieRows[0].genre_id,
          genre_name: movieRows[0].genre_name,
        });
      }
    } catch (eventErr) {
      console.error('Failed to publish review.created:', eventErr.message);
    }
  } catch (err) {
    console.error('upsert review error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

const remove = async (req, res) => {
  try {
    const { rows } = await query(
      'DELETE FROM reviews WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Review no encontrada o no pertenece al usuario' });
    }

    return res.status(200).json({ message: 'Review eliminada' });
  } catch (err) {
    console.error('delete review error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

module.exports = { getByMovie, upsert, remove };
