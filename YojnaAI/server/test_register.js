require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function testRegister() {
  const email = 'test' + Date.now() + '@example.com';
  const password = 'password123';
  try {
    console.log('Registering:', email);
    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email',
      [email, hash]
    );
    console.log('User created:', result.rows[0]);
    
    await pool.query('INSERT INTO user_profiles (user_id) VALUES ($1)', [result.rows[0].id]);
    console.log('Profile created');
    
    process.exit(0);
  } catch (err) {
    console.error('Failed to register:', err.message, err.stack);
    process.exit(1);
  }
}

testRegister();
