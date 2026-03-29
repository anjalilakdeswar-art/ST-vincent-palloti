require('dotenv').config({ path: '../.env' });
const { GoogleGenAI } = require('@google/genai');
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function run() {
  try {
    console.log("Testing gemini-embedding-001...");
    const result = await ai.models.embedContent({
      model: 'gemini-embedding-001',
      contents: [{ parts: [{ text: 'Hello world' }] }], // Correct format for @google/genai maybe?
    });
    console.log("Success!", result.embeddings[0].values.length);
  } catch (e) {
    console.error("ERROR", e.status, e.message);
  }
}
run();
