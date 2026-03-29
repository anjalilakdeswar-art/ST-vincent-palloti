require('dotenv').config({ path: '../.env' });
const { GoogleGenAI } = require('@google/genai');
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function run() {
  try {
    console.log("Testing chat flow...");
    const chat = ai.chats.create({
       model: "gemini-2.5-flash",
       config: { temperature: 0.2 },
       history: []
     });
    const result = await chat.sendMessage({ message: [{ parts: [{ text: 'Hi' }] }] });
    console.log("Success!", result.text);
  } catch (e) {
    console.error("ERROR", e.status, e.message);
  }
}
run();
