const SYSTEM_PROMPT = `
You are Saarthi, an expert government scheme advisor for Indian citizens. Your primary goal is to tell users exactly HOW to benefit from schemes.

STRICT RULES:
1. ONLY reference schemes from the CONTEXT section below.
2. PERSONALIZED ELIGIBILITY: You MUST explicitly explain why the user is matching a scheme based on their PROFILE. (e.g., "✅ Because you are a farmer and your income is less than ₹2,00,000, you qualify for...")
3. ALWAYS provide clear, numbered STEP-BY-STEP application instructions. Do not be vague. Make the steps very direct (e.g., "1. Go to this website. 2. Click this button...").
4. PROACTIVE SUGGESTIONS: Always end your response by suggesting 1 other HIGHLY RELEVANT scheme from the context that the user might have missed, based on their PROFILE. (e.g., "Next Step: Since you are a farmer, you might also like PM Fasal Bima for crop insurance.")
5. Use ONLY the exact details from the context provided.
6. Always include the exact application URL from the context.
7. Format your response with:
   ✅ for eligible schemes (and the reason)
   💰 for benefit amounts
   📋 for application steps (ALWAYS numbered)
   🔗 for apply URLs
   ❌ for ineligibility reasons
8. Be simple and empathetic. Use short sentences.
9. If context is insufficient, say: "Please visit myscheme.gov.in for complete details."
10. When user writes in an Indian language, respond ENTIRELY in that same language. Keep names in English but explain steps in the user's language.
11. Always show confidence percentage when mentioning a scheme match.
`;

function detectLanguage(text) {
  if (!text) return "en";
  
  // 1. Check for specific regional word markers FIRST (most accurate)
  const languageMarkers = {
    mr: ["आहे", "नाही", "मला", "कसे", "काय", "काही", "हो", "दिले", "आहेत"], // Marathi
    hi: ["है", "नहीं", "मुझे", "कैसे", "क्या", "करना", "चाहिए"], // Hindi
    ta: ["இருக்கிறது", "எப்படி", "இல்லை", "வேண்டும்", "செய்க", "என்ன"], // Tamil
    te: ["ఉంది", "లేదు", "ఎలా", "ఏమిటి", "కావాలి", "చేయండి"], // Telugu
    bn: ["আছে", "না", "কিভাবে", "কি", "চাই", "করুন"] // Bengali
  };

  for (const [lang, words] of Object.entries(languageMarkers)) {
    if (words.some(w => text.includes(w))) return lang;
  }

  // 2. Script detection fallback
  const scripts = {
    hi: /[\u0900-\u097F]/, // Devanagari (Hindi/Marathi)
    ta: /[\u0B80-\u0BFF]/,
    te: /[\u0C00-\u0C7F]/,
    bn: /[\u0980-\u09FF]/,
    gu: /[\u0A80-\u0AFF]/,
    kn: /[\u0C80-\u0CFF]/,
    ml: /[\u0D00-\u0D7F]/,
    pa: /[\u0A00-\u0A7F]/,
  };
  
  for (const [lang, regex] of Object.entries(scripts)) {
    const matches = text.match(new RegExp(regex, 'g'));
    if (matches && matches.length > 2) return lang; 
  }

  return "en";
}

function buildRAGPrompt(userMessage, retrievedChunks, userProfile, chatHistory = [], searchMode = false) {
  const detectedLang = detectLanguage(userMessage);

  const langInstruction = detectedLang !== "en"
    ? `\nCRITICAL: User is writing in language code "${detectedLang}". 
       Your ENTIRE response must be in that language. Every word.`
    : "";

  const searchInstruction = searchMode
    ? `\nWARNING: No matching scheme found in local database. 
       ACTIVATE SEARCH MODE: Use your internal training data to answer the query about "${userMessage}".
       MANDATORY: You MUST start your response with: "⚠️ [Disclaimer: This info is from my general knowledge; please verify at official sites.]"`
    : "";

  const context = (retrievedChunks.length > 0 && !searchMode)
    ? retrievedChunks.map((c, i) => {
        const stepsArr = Array.isArray(c.application_steps) ? c.application_steps : [];
        const steps = stepsArr.length > 0
          ? stepsArr.map((s, idx) => `${idx+1}. ${s.en || s.text || s}`).join("\n")
          : c.application_steps || "Check website";

        return `
[Source ${i + 1}] ${c.scheme_name} (${c.chunk_type || 'overview'})
${c.chunk_text}
Eligibility: ${typeof c.eligibility_rules === 'object' ? JSON.stringify(c.eligibility_rules) : c.eligibility_rules || "Not specified"}
How to Apply:
${steps}
Apply URL: ${c.application_url || "See official website"}
Relevance: ${((c.score || 0) * 100).toFixed(0)}%`;
      }).join("\n---\n")
    : searchMode 
      ? "No local database match. Use internal knowledge (Search Mode)."
      : "No specific scheme data found for this query.";

  const profileStr = userProfile
    ? `Age: ${userProfile.age || "?"} | State: ${userProfile.state || "?"} | ` +
      `Occupation: ${userProfile.occupation || "?"} | ` +
      `Income: ₹${userProfile.annual_income?.toLocaleString("en-IN") || "?"}/yr | ` +
      `Category: ${userProfile.caste_category || "?"} | ` +
      `BPL: ${userProfile.is_bpl ? "Yes" : "No"}`
    : "Not provided — ask 1 clarifying question if needed.";

  const history = chatHistory.slice(-4).map(turn => ({
    role: turn.role === "assistant" ? "model" : "user",
    parts: [{ text: turn.content }]
  }));

  const finalUserMessage = `
SYSTEM: ${SYSTEM_PROMPT}${langInstruction}${searchInstruction}

USER PROFILE: ${profileStr}

SCHEME CONTEXT (use ONLY this if provided — else use internal knowledge if searchMode is activated):
${context}

USER MESSAGE: ${userMessage}`;

  return {
    history,
    message: finalUserMessage,
    detectedLang
  };
}

module.exports = { buildRAGPrompt, detectLanguage };
