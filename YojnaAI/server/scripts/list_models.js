require('dotenv').config({ path: __dirname + '/../.env' });
const { GoogleGenerativeAI } = require("@google/generative-ai");

async function listModels() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  try {
    const models = await genAI.getGenerativeModel({ model: "gemini-1.5-flash" }).listModels();
    // Wait, the SDK has a listModels method on the genAI object
    const result = await genAI.listModels();
    console.log("Available Models:");
    result.models.forEach(m => console.log(`- ${m.name} (supports: ${m.supportedGenerationMethods})`));
  } catch (e) {
    const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`;
    try {
        const res = await fetch(url);
        const data = await res.json();
        if (data.models) {
            console.log("Available Models (via fetch):");
            data.models.forEach(m => console.log(`- ${m.name}`));
        } else {
            console.log("Error listing models:", JSON.stringify(data, null, 2));
        }
    } catch (err) {
        console.error("Fetch failed:", err.message);
    }
  }
}

listModels();
