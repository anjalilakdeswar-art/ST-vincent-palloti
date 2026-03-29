const { embedText } = require("./embedder");
const { pool } = require("../index"); // existing pg pool

function cosineSimilarity(a, b) {
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  return dot / (Math.sqrt(magA) * Math.sqrt(magB) + 1e-10);
}

// In-memory cache: avoid re-fetching chunks on every request
let chunksCache = null;
let cacheTimestamp = 0;
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

async function getAllChunks() {
  if (chunksCache && Date.now() - cacheTimestamp < CACHE_TTL) {
    return chunksCache;
  }
  const { rows } = await pool.query(`
    SELECT sc.*, s.name as scheme_name, s.ministry,
           s.category, s.application_url, s.benefits,
           s.application_steps, s.eligibility_rules
    FROM scheme_chunks sc
    JOIN schemes s ON sc.scheme_id = s.id
  `);
  chunksCache = rows;
  cacheTimestamp = Date.now();
  return rows;
}

async function retrieveRelevantChunks(query, options = {}) {
  const { topK = 8, minScore = 0.30 } = options;

  let queryEmbedding;
  let useFallback = false;

  try {
    queryEmbedding = await embedText(`query: ${query}`);
  } catch (error) {
    console.warn('[Retriever] API Quota Hit or Error, using keyword fallback:', error.message);
    useFallback = true;
  }

  const chunks = await getAllChunks();

  // If API worked, use vector search; else use keyword search
  const scored = chunks.map(chunk => {
    let score = 0;
    if (useFallback) {
      // Simple keyword matching score
      const terms = query.toLowerCase().split(/\s+/).filter(t => t.length > 2);
      const text = chunk.chunk_text.toLowerCase();
      terms.forEach(t => { if (text.includes(t)) score += 0.2; });
      score = Math.min(score, 0.8);
    } else {
      const emb = Array.isArray(chunk.embedding)
        ? chunk.embedding
        : JSON.parse(chunk.embedding);
      score = cosineSimilarity(queryEmbedding, emb);
    }
    
    if (chunk.chunk_type === "eligibility") score *= (chunk.weight || 1.5);
    return { ...chunk, score };
  });

  const sorted = scored
    .filter(c => useFallback ? c.score > 0 : c.score >= minScore)
    .sort((a, b) => b.score - a.score);

  // Max 2 chunks per scheme for diversity
  const seen = {};
  const results = [];
  for (const chunk of sorted) {
    const count = seen[chunk.scheme_id] || 0;
    if (count < 2) {
      results.push(chunk);
      seen[chunk.scheme_id] = count + 1;
    }
    if (results.length >= topK) break;
  }
  return results;
}

function extractSchemeNames(chunks) {
  return [...new Map(chunks.map(c => [c.scheme_id, {
    id: c.scheme_id,
    name: c.scheme_name,
    applyUrl: c.application_url,
    category: c.category
  }])).values()];
}

module.exports = { retrieveRelevantChunks, extractSchemeNames };
