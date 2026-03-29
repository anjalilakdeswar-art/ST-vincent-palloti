require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function testConnection() {
  try {
    const res = await pool.query('SELECT NOW()');
    console.log('Successfully connected to the database:', res.rows[0]);
    process.exit(0);
  } catch (err) {
    console.error('Failed to connect to the database:', err.message);
    process.exit(1);
  }
}

testConnection();
