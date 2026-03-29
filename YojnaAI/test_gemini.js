require('dotenv').config({ path: 'd:\\ST vincent palloti\\YojnaAI\\.env' });
const { GoogleGenAI } = require('@google/genai');
console.log(Object.keys(require('@google/genai')));
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function run() {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: [{role: 'user', parts: [{text: 'Hello'}]}],
    });
    console.log(response.text);
  } catch (e) {
    console.error("ERROR", e);
  }
}
run();
