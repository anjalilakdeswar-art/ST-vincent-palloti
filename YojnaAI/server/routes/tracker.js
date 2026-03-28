const router = require('express').Router();
const { pool } = require('../index');
const authenticate = require('../middleware/authenticate');

router.get('/', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT t.*, s.name, s.name_hi, s.name_mr, s.category, s.ministry
       FROM application_tracker t
       JOIN schemes s ON t.scheme_id = s.id
       WHERE t.user_id = $1
       ORDER BY t.updated_at DESC`,
      [req.user.userId]
    );
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch tracker' });
  }
});

router.post('/', authenticate, async (req, res) => {
  const { scheme_id, status, applied_date, notes } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO application_tracker (user_id, scheme_id, status, applied_date, notes) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [req.user.userId, scheme_id, status || 'planning', applied_date || null, notes || null]
    );
    res.json(result.rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(400).json({ error: 'Already tracking this scheme' });
    res.status(500).json({ error: 'Failed to add tracker entry' });
  }
});

router.put('/:id', authenticate, async (req, res) => {
  const { status, notes, rejection_reason, applied_date } = req.body;
  try {
    const result = await pool.query(
      `UPDATE application_tracker
       SET status=$1, notes=$2, rejection_reason=$3, applied_date=$4, updated_at=NOW()
       WHERE id=$5 AND user_id=$6 RETURNING *`,
      [status, notes, rejection_reason, applied_date, req.params.id, req.user.userId]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Tracker entry not found' });
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: 'Failed to update tracker' });
  }
});

router.delete('/:id', authenticate, async (req, res) => {
  try {
    await pool.query('DELETE FROM application_tracker WHERE id=$1 AND user_id=$2', [req.params.id, req.user.userId]);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: 'Failed to delete tracker entry' });
  }
});

module.exports = router;
