const crypto = require('crypto');
const { query } = require('../config/database');
const { createPresignedUrl } = require('../utils/s3');

const getAll = async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT m.id, m.title, m.description, m.release_year, m.is_premium,
              m.poster_url, m.genre_id, g.name AS genre_name, m.created_at
         FROM movies m
         LEFT JOIN genres g ON g.id = m.genre_id
        ORDER BY m.created_at DESC`
    );
    return res.status(200).json(rows);
  } catch (err) {
    console.error('getAll movies error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

const getById = async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT m.id, m.title, m.description, m.release_year, m.is_premium,
              m.poster_url, m.video_key, m.genre_id, g.name AS genre_name, m.created_at
         FROM movies m
         LEFT JOIN genres g ON g.id = m.genre_id
        WHERE m.id = $1`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Película no encontrada' });
    }

    return res.status(200).json(rows[0]);
  } catch (err) {
    console.error('getById movie error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

const presign = async (req, res) => {
  try {
    const posterExt = req.body.posterExt || 'jpg';
    const videoExt = req.body.videoExt || 'mp4';

    const posterId = crypto.randomBytes(16).toString('hex');
    const videoId = crypto.randomBytes(16).toString('hex');

    const posterKey = `posters/${posterId}.${posterExt}`;
    const videoKey = `videos/${videoId}.${videoExt}`;

    const poster = await createPresignedUrl(posterKey, posterExt, 900);
    const video = await createPresignedUrl(videoKey, videoExt, 3600);

    return res.status(200).json({
      posterPresignUrl: poster.presignUrl,
      videoPresignUrl: video.presignUrl,
      posterKey: poster.key,
      videoKey: video.key,
      posterUrl: poster.url,
    });
  } catch (err) {
    console.error('presign movie error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

const create = async (req, res) => {
  try {
    const { title, description, release_year, is_premium, poster_url, video_key, genre_id } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'title es requerido' });
    }

    const { rows } = await query(
      `INSERT INTO movies (title, description, release_year, is_premium, poster_url, video_key, genre_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, title, description, release_year, is_premium, poster_url, video_key, genre_id, created_at`,
      [title, description || null, release_year || null, is_premium || false, poster_url || null, video_key || null, genre_id || null]
    );

    return res.status(201).json(rows[0]);
  } catch (err) {
    console.error('create movie error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

const update = async (req, res) => {
  try {
    const allowedFields = ['title', 'description', 'release_year', 'is_premium', 'genre_id'];
    const fields = [];
    const values = [];
    let idx = 1;

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        fields.push(`${field} = $${idx}`);
        values.push(req.body[field]);
        idx++;
      }
    }

    if (fields.length === 0) {
      return res.status(400).json({ error: 'Nada que actualizar' });
    }

    values.push(req.params.id);

    const { rows } = await query(
      `UPDATE movies SET ${fields.join(', ')} WHERE id = $${idx}
       RETURNING id, title, description, release_year, is_premium, poster_url, genre_id`,
      values
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Película no encontrada' });
    }

    return res.status(200).json(rows[0]);
  } catch (err) {
    console.error('update movie error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

const remove = async (req, res) => {
  try {
    const { rows } = await query(
      'DELETE FROM movies WHERE id = $1 RETURNING id',
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Película no encontrada' });
    }

    return res.status(200).json({ message: 'Película eliminada' });
  } catch (err) {
    console.error('delete movie error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

module.exports = { getAll, getById, presign, create, update, remove };
