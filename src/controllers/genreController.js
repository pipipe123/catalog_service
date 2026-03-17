const { query } = require('../config/database');

const getAll = async (req, res) => {
  try {
    const { rows } = await query('SELECT id, name FROM genres ORDER BY name');
    return res.status(200).json(rows);
  } catch (err) {
    console.error('getAll genres error:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

module.exports = { getAll };
