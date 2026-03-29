const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const EMBED_MODEL = 'gemini-embedding-001';

/**
 * Generate a 768-dimensional vector embedding for a given text.
 * @param {string} text - The content to embed.
 * @param {string} taskType - Optional task type (RETRIEVAL_DOCUMENT, RETRIEVAL_QUERY).
 * @returns {Promise<number[]>} - The embedding vector.
 */
async function embedText(text, taskType = 'RETRIEVAL_DOCUMENT') {
  try {
    const model = genAI.getGenerativeModel({ model: EMBED_MODEL });
    const result = await model.embedContent({
      content: { parts: [{ text: text.slice(0, 30000) }] },
      taskType
    });
    return result.embedding.values;
  } catch (error) {
    console.error('Embed API Error:', error.message);
    throw error;
  }
}

async function embedScheme(scheme) {
  const chunks = [
    {
      type: "overview",
      weight: 1.0,
      text: `${scheme.name} by ${scheme.ministry}. Category: ${scheme.category}. ${scheme.description}`
    },
    {
      type: "eligibility",
      weight: 1.5,
      text: `Who is eligible for ${scheme.name}? ${typeof scheme.eligibility_rules === 'object' ? JSON.stringify(scheme.eligibility_rules) : scheme.eligibility_rules || scheme.description}`
    },
    {
      type: "application",
      weight: 1.0,
      text: `How to apply for ${scheme.name}: ${
        Array.isArray(scheme.application_steps)
          ? scheme.application_steps.map(s => s.en || s.text || s).join(". ")
          : typeof scheme.application_steps === 'string' ? scheme.application_steps : "Refer to official website"
      }. Benefits: ${scheme.benefits}. Documents: ${
        Array.isArray(scheme.documents_required)
          ? scheme.documents_required.join(", ")
          : scheme.documents_required
      }. Apply at: ${scheme.application_url}`
    }
  ];

  const result = [];
  for (const chunk of chunks) {
    const embedding = await embedText(chunk.text);
    result.push({ ...chunk, embedding });
    // Safe delay to stay under 100 RPM
    await new Promise(r => setTimeout(r, 650));
  }
  return result;
}

module.exports = { embedText, embedScheme };
