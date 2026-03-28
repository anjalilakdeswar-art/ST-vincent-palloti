const router = require('express').Router();
const { pool } = require('../index');
const authenticate = require('../middleware/authenticate');

router.get('/', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.*, s.name, s.name_hi, s.name_mr, s.ministry, s.category, s.benefits, s.description
       FROM bookmarks b
       JOIN schemes s ON b.scheme_id = s.id
       WHERE b.user_id = $1
       ORDER BY b.created_at DESC`,
      [req.user.userId]
    );
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch bookmarks' });
  }
});

router.post('/', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      'INSERT INTO bookmarks (user_id, scheme_id) VALUES ($1, $2) RETURNING *',
      [req.user.userId, req.body.scheme_id]
    );
    res.json(result.rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(400).json({ error: 'Already bookmarked' });
    res.status(500).json({ error: 'Failed to bookmark scheme' });
  }
});

router.delete('/:schemeId', authenticate, async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM bookmarks WHERE user_id = $1 AND scheme_id = $2',
      [req.user.userId, req.params.schemeId]
    );
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: 'Failed to remove bookmark' });
  }
});

module.exports = router;
