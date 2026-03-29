const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const CHAT_MODEL = 'gemini-2.5-flash';
const EMBED_MODEL = 'gemini-embedding-001';

/**
 * Generate a chat completion using Gemini 2.0 Flash.
 * messages: array of { role: 'user'|'model', parts: [{ text: string }] }
 * systemInstruction: string — the system prompt
 */
async function geminiChat(messages, systemInstruction, options = {}) {
  const { maxTokens = 1024, temperature = 0.7 } = options;

  try {
    const model = genAI.getGenerativeModel({ 
      model: CHAT_MODEL,
      systemInstruction,
      generationConfig: {
        maxOutputTokens: maxTokens,
        temperature,
        responseMimeType: 'application/json'
      }
    });

    const result = await model.generateContent({ contents: messages });
    const text = result.response.text();

    try {
      return { success: true, content: JSON.parse(text), raw: text };
    } catch {
      return { success: true, content: { reply: text, referencedSchemeIds: [], suggestions: [] }, raw: text };
    }
  } catch (error) {
    console.error('Gemini chat error:', error.message);
    return { success: false, content: null, error: error.message };
  }
}

/**
 * Generate an embedding vector for a single text string.
 * taskType: RETRIEVAL_DOCUMENT | RETRIEVAL_QUERY | SEMANTIC_SIMILARITY
 * Returns: float array of length 3072
 */
async function geminiEmbed(text, taskType = 'RETRIEVAL_DOCUMENT') {
  try {
    const model = genAI.getGenerativeModel({ model: EMBED_MODEL });
    const result = await model.embedContent({
      content: { parts: [{ text: text.slice(0, 30000) }] },
      taskType
    });

    return {
      success: true,
      embedding: result.embedding.values
    };
  } catch (error) {
    console.error('Gemini embed error:', error.message);
    return { success: false, embedding: null, error: error.message };
  }
}

/**
 * Compute cosine similarity between two vectors.
 * Returns a score between -1 and 1. Higher = more similar.
 */
function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    magA += vecA[i] * vecA[i];
    magB += vecB[i] * vecB[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dot / denom;
}

module.exports = { geminiChat, geminiEmbed, cosineSimilarity, CHAT_MODEL, EMBED_MODEL };
