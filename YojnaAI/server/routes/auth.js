const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool, getMockMode } = require('../index');

router.post('/register', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });

  if (getMockMode()) {
    console.log(`[Auth] MOCK MODE: REGISTER attempt for ${email}`);
    const mockUser = { id: 999, email: email.toLowerCase().trim() };
    const token = jwt.sign(mockUser, process.env.JWT_SECRET || 'mock_secret', { expiresIn: '7d' });
    console.log(`[Auth] MOCK MODE: REGISTER Success for ${email}`);
    return res.json({ token, user: mockUser, isMock: true });
  }

  try {
    console.log('[Auth] Registering user:', email);
    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email',
      [email.toLowerCase().trim(), hash]
    );
    await pool.query('INSERT INTO user_profiles (user_id) VALUES ($1)', [result.rows[0].id]);
    const token = jwt.sign(
      { userId: result.rows[0].id, email: result.rows[0].email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.json({ token, user: result.rows[0] });
  } catch (e) {
    if (e.code === '23505') return res.status(400).json({ error: 'This email is already registered. Please login.' });
    console.error('[Auth] Registration error:', e.message, e.stack);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });

  if (getMockMode()) {
    console.log(`[Auth] MOCK MODE: LOGIN attempt for ${email}`);
    const mockUser = { id: 999, email: email.toLowerCase().trim() };
    const token = jwt.sign(mockUser, process.env.JWT_SECRET || 'mock_secret', { expiresIn: '7d' });
    console.log(`[Auth] MOCK MODE: LOGIN Success for ${email}`);
    return res.json({ token, user: mockUser, isMock: true });
  }

  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase().trim()]);
    if (!result.rows.length) return res.status(400).json({ error: 'Invalid email or password' });
    const valid = await bcrypt.compare(password, result.rows[0].password_hash);
    if (!valid) return res.status(400).json({ error: 'Invalid email or password' });
    const token = jwt.sign(
      { userId: result.rows[0].id, email: result.rows[0].email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.json({ token, user: { id: result.rows[0].id, email: result.rows[0].email } });
  } catch (e) {
    console.error('Login error:', e);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

module.exports = router;
