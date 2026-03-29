require('dotenv').config({ path: __dirname + '/../server/.env' });
const { pool } = require('../server/index');
const { embedScheme } = require('../server/utils/embedder');

async function buildEmbeddings() {
  console.log("Starting DB embedding process...");

  try {
    const { rows: schemes } = await pool.query("SELECT * FROM schemes");
    let count = 0;

    for (const scheme of schemes) {
      count++;
      console.log(`Embedding scheme ${count}/${schemes.length}: ${scheme.name} ...`);
      
      const chunks = await embedScheme(scheme);
      
      // Delete old chunks if any
      await pool.query("DELETE FROM scheme_chunks WHERE scheme_id = $1", [scheme.id]);

      // Insert new chunks
      for (const chunk of chunks) {
        // Handle postgres pgvector formatting or stringify fallback
        const embeddingStr = `[${chunk.embedding.join(',')}]`;
        
        try {
          await pool.query(
            "INSERT INTO scheme_chunks (scheme_id, chunk_type, chunk_text, embedding, weight) VALUES ($1, $2, $3, $4, $5)",
            [scheme.id, chunk.type, chunk.text, embeddingStr, chunk.weight]
          );
        } catch (e) {
          // Fallback to storing as JSON if pgvector not enabled
          await pool.query(
            "ALTER TABLE scheme_chunks ALTER COLUMN embedding TYPE TEXT USING embedding::text"
          ).catch(() => {});
          
          await pool.query(
            "INSERT INTO scheme_chunks (scheme_id, chunk_type, chunk_text, embedding, weight) VALUES ($1, $2, $3, $4, $5)",
            [scheme.id, chunk.type, chunk.text, JSON.stringify(chunk.embedding), chunk.weight]
          );
        }
      }

      // Update freshness
      await pool.query(
        `INSERT INTO scheme_freshness (scheme_id, last_verified, source_url) 
         VALUES ($1, NOW(), $2)
         ON CONFLICT (scheme_id) DO UPDATE 
         SET last_verified = NOW(), source_url = $2`,
        [scheme.id, scheme.application_url]
      );
      
      console.log(`  ✓ Embedded ${scheme.name}`);
    }

    console.log(`Done. ${count * 3} chunks embedded.`);
    process.exit(0);
  } catch (error) {
    console.error("Failed building embeddings:", error);
    process.exit(1);
  }
}

buildEmbeddings();
