const router = require('express').Router();
const { pool } = require('../index');
const authenticate = require('../middleware/authenticate');

router.get('/', authenticate, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM user_profiles WHERE user_id = $1', [req.user.userId]);
    res.json(result.rows[0] || {});
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

router.put('/', authenticate, async (req, res) => {
  const {
    full_name, age, gender, state, district, occupation,
    income_range, education, caste_category, has_disability,
    is_bpl, preferred_language, digilocker_verified,
    aadhaar_masked, onboarding_complete
  } = req.body;

  try {
    const result = await pool.query(
      `UPDATE user_profiles SET
        full_name=$1, age=$2, gender=$3, state=$4, district=$5,
        occupation=$6, income_range=$7, education=$8, caste_category=$9,
        has_disability=$10, is_bpl=$11, preferred_language=$12,
        digilocker_verified=$13, aadhaar_masked=$14, onboarding_complete=$15
      WHERE user_id=$16 RETURNING *`,
      [
        full_name, age, gender, state, district, occupation,
        income_range, education, caste_category,
        has_disability || false, is_bpl || false,
        preferred_language || 'en', digilocker_verified || false,
        aadhaar_masked, onboarding_complete || false,
        req.user.userId
      ]
    );
    res.json(result.rows[0]);
  } catch (e) {
    console.error('Profile update error:', e);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

module.exports = router;
