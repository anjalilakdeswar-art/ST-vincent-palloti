const { embedText: geminiEmbed } = require('./embedder');

let isInitialized = false;
let isInitializing = false;
let schemeVectors = [];

function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Initialize the RAG store by loading embeddings from the database.
 */
async function initRAGStore(pool, retryCount = 0) {
  if (isInitialized || isInitializing) return;
  isInitializing = true;
  console.log('[RAG] Initializing scheme store...');

  try {
    const result = await pool.query(`
      SELECT s.id, s.name, s.description, s.eligibility_rules, s.application_steps, s.application_url, s.category,
             c.chunk_text, c.embedding, c.chunk_type
      FROM schemes s
      LEFT JOIN scheme_chunks c ON s.id = c.scheme_id
      WHERE c.embedding IS NOT NULL
    `);

    schemeVectors = result.rows.map(row => ({
      schemeId: row.id,
      schemeName: row.name,
      text: row.chunk_text,
      embedding: typeof row.embedding === 'string' ? JSON.parse(row.embedding) : row.embedding,
      scheme: {
        id: row.id,
        name: row.name,
        description: row.description,
        eligibility_rules: row.eligibility_rules,
        application_steps: row.application_steps,
        application_url: row.application_url,
        category: row.category
      },
      similarity: 0
    }));

    isInitialized = true;
    isInitializing = false;
    console.log(`[RAG] Initialization complete (DB-LOADED). ${schemeVectors.length} schemes ready.`);
  } catch (error) {
    console.warn(`[RAG] Initialization attempt ${retryCount + 1} failed:`, error.message);
    isInitializing = false;
    
    if (retryCount < 2) {
      console.log('[RAG] Retrying in 5 seconds...');
      setTimeout(() => initRAGStore(pool, retryCount + 1), 5000);
    } else {
      console.error('[RAG] Critical error: Failed to load context after 3 attempts.');
    }
  }
}

/**
 * Simple keyword-based search fallback when API quota is exceeded.
 */
function keywordSearch(query, topK = 5) {
  const terms = query.toLowerCase().split(/\s+/).filter(t => t.length > 2);
  if (terms.length === 0) return schemeVectors.slice(0, topK).map(v => ({ 
    schemeId: v.schemeId, 
    schemeName: v.schemeName, 
    similarity: 0.5,
    scheme: v.scheme || {}
  }));

  const scored = schemeVectors.map(entry => {
    let score = 0;
    const text = entry.text.toLowerCase();
    terms.forEach(term => {
      if (text.includes(term)) score += 1;
    });
    return {
      schemeId: entry.schemeId,
      schemeName: entry.schemeName,
      similarity: score / terms.length,
      scheme: entry.scheme || {}
    };
  });

  scored.sort((a, b) => b.similarity - a.similarity);
  return scored.slice(0, topK).filter(s => s.similarity > 0);
}

/**
 * Semantic search: find the top-K most relevant schemes for a query.
 */
async function semanticSearch(query, topK = 5) {
  if (!isInitialized || schemeVectors.length === 0) {
    console.warn('[RAG] Store not initialized or empty. Attempting re-init.');
    return keywordSearch(query, topK);
  }

  try {
    const queryEmbed = await geminiEmbed(query, 'RETRIEVAL_QUERY');
    if (!queryEmbed.success) {
      console.warn('[RAG] Query embedding failed (Quota?), falling back to keyword search.');
      return keywordSearch(query, topK);
    }

    const scored = schemeVectors.map(entry => ({
      schemeId: entry.schemeId,
      schemeName: entry.schemeName,
      similarity: cosineSimilarity(queryEmbed.embedding, entry.embedding),
      scheme: entry.scheme || {}
    }));

    scored.sort((a, b) => b.similarity - a.similarity);
    return scored.slice(0, topK);
  } catch (error) {
    console.error('[RAG] Search error, using keyword fallback:', error.message);
    return keywordSearch(query, topK);
  }
}

/**
 * Re-embed all schemes.
 */
async function reindexRAGStore(pool) {
  isInitialized = false;
  schemeVectors = [];
  await initRAGStore(pool);
}

/**
 * Get current RAG store status.
 */
function getRAGStatus() {
  return {
    isInitialized,
    isInitializing,
    totalSchemes: schemeVectors.length,
    strategy: 'database-first',
    dimensions: schemeVectors.length > 0 ? (schemeVectors[0].embedding?.length || 0) : 0
  };
}

module.exports = { 
  initRAGStore, 
  semanticSearch, 
  reindexRAGStore, 
  getRAGStatus 
};
