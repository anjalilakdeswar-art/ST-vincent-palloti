require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function checkData() {
  try {
    const schemeCount = await pool.query('SELECT COUNT(*) FROM schemes');
    const chunkCount = await pool.query('SELECT COUNT(*) FROM scheme_chunks');
    console.log('Schemes:', schemeCount.rows[0].count);
    console.log('Chunks:', chunkCount.rows[0].count);
    
    if (chunkCount.rows[0].count > 0) {
      const firstChunk = await pool.query('SELECT embedding FROM scheme_chunks LIMIT 1');
      console.log('Dimension:', firstChunk.rows[0].embedding.length);
    }
    
    process.exit(0);
  } catch (err) {
    console.error('Failed:', err.message);
    process.exit(1);
  }
}

checkData();
