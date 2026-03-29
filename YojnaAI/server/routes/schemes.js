const router = require('express').Router();
const { pool } = require('../index');
const authenticate = require('../middleware/authenticate');
const scoreScheme = require('../utils/scoreScheme');

// Get all schemes with optional category filter
router.get('/', async (req, res) => {
  try {
    const { category, search } = req.query;
    let query = 'SELECT * FROM schemes WHERE is_active = true';
    const params = [];
    if (category && category !== 'all') {
      params.push(category);
      query += ` AND category = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      query += ` AND (name ILIKE $${params.length} OR description ILIKE $${params.length} OR name_hi ILIKE $${params.length})`;
    }
    query += ' ORDER BY view_count DESC, id ASC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (e) {
    console.error('Get schemes error:', e);
    res.status(500).json({ error: 'Failed to fetch schemes' });
  }
});

// Get single scheme
router.get('/:id', async (req, res) => {
  try {
    await pool.query('UPDATE schemes SET view_count = view_count + 1 WHERE id = $1', [req.params.id]);
    const result = await pool.query('SELECT * FROM schemes WHERE id = $1', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Scheme not found' });
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch scheme' });
  }
});

// Get matched schemes for a user
router.get('/match/user', authenticate, async (req, res) => {
  try {
    const profileResult = await pool.query('SELECT * FROM user_profiles WHERE user_id = $1', [req.user.userId]);
    const profile = profileResult.rows[0];
    if (!profile) return res.status(404).json({ error: 'Profile not found. Please complete onboarding.' });

    const schemesResult = await pool.query('SELECT * FROM schemes WHERE is_active = true');
    const { hybridScore, explainScore } = require('../utils/scoreScheme');

    const scoredPromises = schemesResult.rows.map(async scheme => {
      const { confidence, breakdown } = await hybridScore(scheme, profile);
      const eligibilityReasons = explainScore(scheme, profile);
      return { ...scheme, confidence, breakdown, eligibilityReasons };
    });

    let scored = await Promise.all(scoredPromises);
    scored = scored.filter(s => s.confidence >= 40)
                   .sort((a, b) => b.confidence - a.confidence)
                   .slice(0, 10);

    res.json(scored);
  } catch (e) {
    console.error('Match schemes error:', e);
    res.status(500).json({ error: 'Failed to match schemes' });
  }
});

// Legacy match endpoint
router.post('/match', authenticate, async (req, res) => {
  try {
    const profileResult = await pool.query('SELECT * FROM user_profiles WHERE user_id = $1', [req.user.userId]);
    const profile = profileResult.rows[0] || {};
    const schemes = await pool.query('SELECT * FROM schemes WHERE is_active = true');
    const { hybridScore, explainScore } = require('../utils/scoreScheme');

    const scoredPromises = schemes.rows.map(async scheme => {
      const { confidence, breakdown } = await hybridScore(scheme, profile);
      const eligibilityReasons = explainScore(scheme, profile);
      return { ...scheme, confidence, breakdown, eligibilityReasons };
    });

    let scored = await Promise.all(scoredPromises);
    scored = scored.filter(s => s.confidence >= 40)
                   .sort((a, b) => b.confidence - a.confidence)
                   .slice(0, 10);
    res.json(scored);
  } catch (e) {
    console.error('Legacy match error:', e);
    res.status(500).json({ error: 'Failed to match schemes' });
  }
});

module.exports = router;
