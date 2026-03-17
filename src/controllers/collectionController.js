const crypto = require('crypto');
const { query } = require('../config/database');
const { createPresignedUrl } = require('../utils/s3');

const getAll = async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT c.id, c.name, c.description, c.poster_url, c.created_at,
              COUNT(mc.movie_id)::int AS movie_count
         FROM collections c
         LEFT JOIN movie_collections mc ON mc.collection_id = c.id
        GROUP BY c.id
        ORDER BY c.created_at DESC`
    );
    return res.status(200).json(rows);
  } catch (err) {
    console.error('getAll collections error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

const getById = async (req, res) => {
  try {
    const { rows: colRows } = await query(
      'SELECT id, name, description, poster_url, created_at FROM collections WHERE id = $1',
      [req.params.id]
    );

    if (colRows.length === 0) {
      return res.status(404).json({ error: 'Colección no encontrada' });
    }

    const { rows: movies } = await query(
      `SELECT m.id, m.title, m.poster_url, m.release_year, m.is_premium,
              g.name AS genre_name, mc.position
         FROM movie_collections mc
         JOIN movies m ON m.id = mc.movie_id
         LEFT JOIN genres g ON g.id = m.genre_id
        WHERE mc.collection_id = $1
        ORDER BY mc.position ASC, m.title ASC`,
      [req.params.id]
    );

    return res.status(200).json({ ...colRows[0], movies });
  } catch (err) {
    console.error('getById collection error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

const presign = async (req, res) => {
  try {
    const ext = req.body.ext || 'jpg';
    const id = crypto.randomBytes(16).toString('hex');
    const key = `collections/${id}.${ext}`;

    const result = await createPresignedUrl(key, ext, 900);

    return res.status(200).json({
      presignUrl: result.presignUrl,
      url: result.url,
    });
  } catch (err) {
    console.error('presign collection error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

const create = async (req, res) => {
  try {
    const { name, description, poster_url } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'name es requerido' });
    }

    const { rows } = await query(
      `INSERT INTO collections (name, description, poster_url)
       VALUES ($1, $2, $3) RETURNING *`,
      [name, description || null, poster_url || null]
    );

    return res.status(201).json(rows[0]);
  } catch (err) {
    console.error('create collection error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

const update = async (req, res) => {
  try {
    const allowedFields = ['name', 'description', 'poster_url'];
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
      `UPDATE collections SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Colección no encontrada' });
    }

    return res.status(200).json(rows[0]);
  } catch (err) {
    console.error('update collection error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

const remove = async (req, res) => {
  try {
    const { rows } = await query(
      'DELETE FROM collections WHERE id = $1 RETURNING id',
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Colección no encontrada' });
    }

    return res.status(200).json({ message: 'Colección eliminada' });
  } catch (err) {
    console.error('delete collection error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

const addMovie = async (req, res) => {
  try {
    const { movie_id, position } = req.body;

    if (!movie_id) {
      return res.status(400).json({ error: 'movie_id es requerido' });
    }

    await query(
      `INSERT INTO movie_collections (collection_id, movie_id, position)
       VALUES ($1, $2, $3)
       ON CONFLICT (movie_id, collection_id) DO UPDATE SET position = EXCLUDED.position`,
      [req.params.id, movie_id, position || 0]
    );

    return res.status(201).json({ message: 'Película agregada a colección' });
  } catch (err) {
    console.error('addMovie collection error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

const removeMovie = async (req, res) => {
  try {
    const { rows } = await query(
      'DELETE FROM movie_collections WHERE collection_id = $1 AND movie_id = $2 RETURNING movie_id',
      [req.params.id, req.params.movie_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'No encontrado' });
    }

    return res.status(200).json({ message: 'Película eliminada de colección' });
  } catch (err) {
    console.error('removeMovie collection error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

const reorderMovies = async (req, res) => {
  try {
    const { items } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'items es requerido y no puede estar vacío' });
    }

    for (const item of items) {
      await query(
        'UPDATE movie_collections SET position = $1 WHERE collection_id = $2 AND movie_id = $3',
        [item.position, req.params.id, item.movie_id]
      );
    }

    return res.status(200).json({ message: 'Orden actualizado' });
  } catch (err) {
    console.error('reorderMovies collection error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

module.exports = { getAll, getById, presign, create, update, remove, addMovie, removeMovie, reorderMovies };
