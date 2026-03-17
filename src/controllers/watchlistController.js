const { query } = require('../config/database');

const getAll = async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT m.id, m.title, m.description, m.release_year, m.is_premium,
              m.poster_url, m.genre_id, g.name AS genre_name, w.added_at
         FROM watchlist w
         JOIN movies m ON m.id = w.movie_id
         LEFT JOIN genres g ON g.id = m.genre_id
        WHERE w.user_id = $1
        ORDER BY w.added_at DESC`,
      [req.user.id]
    );

    return res.status(200).json(rows);
  } catch (err) {
    console.error('getAll watchlist error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

const add = async (req, res) => {
  try {
    const { movie_id } = req.body;

    if (!movie_id) {
      return res.status(400).json({ error: 'movie_id es requerido' });
    }

    await query(
      `INSERT INTO watchlist (user_id, movie_id) VALUES ($1, $2)
       ON CONFLICT (user_id, movie_id) DO NOTHING`,
      [req.user.id, movie_id]
    );

    return res.status(201).json({ message: 'Agregado a watchlist' });
  } catch (err) {
    console.error('add watchlist error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

const remove = async (req, res) => {
  try {
    const { rows } = await query(
      'DELETE FROM watchlist WHERE user_id = $1 AND movie_id = $2 RETURNING id',
      [req.user.id, req.params.movie_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'No encontrado en watchlist' });
    }

    return res.status(200).json({ message: 'Eliminado de watchlist' });
  } catch (err) {
    console.error('remove watchlist error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

const check = async (req, res) => {
  try {
    const { rows } = await query(
      'SELECT id FROM watchlist WHERE user_id = $1 AND movie_id = $2',
      [req.user.id, req.params.movie_id]
    );

    return res.status(200).json({ in_watchlist: rows.length > 0 });
  } catch (err) {
    console.error('check watchlist error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

module.exports = { getAll, add, remove, check };
