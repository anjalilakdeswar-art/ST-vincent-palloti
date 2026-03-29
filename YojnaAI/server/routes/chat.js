const router = require('express').Router();
const { pool } = require('../index');
const authenticate = require('../middleware/authenticate');
const { buildRAGPrompt } = require("../utils/promptBuilder");
const { GoogleGenerativeAI } = require("@google/generative-ai");

router.post('/', authenticate, async (req, res) => {
  const { message, conversationHistory = [], sessionId } = req.body;

  if (!message || !message.trim()) {
    return res.status(400).json({ error: 'Message is required' });
  }

  try {
    const profileResult = await pool.query(
      'SELECT * FROM user_profiles WHERE user_id = $1',
      [req.user.userId]
    );
    const userProfile = profileResult.rows[0] || {};

    // 1. Retrieve relevant scheme chunks using the resilient semantic/keyword search
    const { semanticSearch } = require('../utils/ragStore');
    const searchResults = await semanticSearch(message, 5);

    // 2. Build grounded RAG prompt
    const relevantChunks = searchResults.map(s => ({
      scheme_id: s.schemeId,
      scheme_name: s.schemeName,
      chunk_text: s.scheme?.description || '',
      chunk_type: 'overview',
      score: s.similarity,
      eligibility_rules: s.scheme?.eligibility_rules,
      application_steps: s.scheme?.application_steps,
      application_url: s.scheme?.application_url
    }));

    const hasContext = relevantChunks.length > 0 && relevantChunks[0].score > 0.35;

    const { history, message: ragMessage, detectedLang } =
      buildRAGPrompt(
        message, 
        relevantChunks, 
        userProfile, 
        conversationHistory,
        !hasContext // searchMode is TRUE if no strong context found
      );

    let reply;
    let modelUsed = "gemini-2.5-flash";
    let isRescueMode = false;

    try {
      // 3. Call Gemini with RAG context
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: modelUsed });
      
      const result = await model.generateContent({
        contents: [
          ...history,
          { role: 'user', parts: [{ text: ragMessage }] }
        ],
        generationConfig: { temperature: 0.2 }
      });
      reply = result.response.text();
    } catch (llmError) {
      console.warn('[Chat] LLM API Quota or Connection Error, engaging Multi-Rescue Mode:', llmError.message);
      isRescueMode = true;
      modelUsed = "Multi-Rule Rescue";
      
      const locales = {
        mr: { head: "नमस्ते! AI सध्या व्यस्त आहे, म्हणून मी तुम्हाला ही थेट माहिती देत आहे:", sch: "योजना", ben: "फायदा", stp: "अर्ज करण्याचे टप्पे", lnk: "लिंक", err: "क्षमस्व, मला संबंधित कोणतीही योजना सापडली नाही." },
        hi: { head: "नमस्ते! AI अभी व्यस्त है, इसलिए मैं आपको यह सीधी जानकारी दे रहा हूँ:", sch: "योजना", ben: "लाभ", stp: "आवेदन के चरण", lnk: "लिंक", err: "क्षमस्व, मला संबंधित कोणतीही योजना सापडली नाही." },
        ta: { head: "வணக்கம்! AI தற்போது பிஸியாக உள்ளது, அதனால் நான் நேரடி தகவலை வழங்குகிறேன்:", sch: "திட்டம்", ben: "பலன்கள்", stp: "விண்ணப்ப படிகள்", lnk: "இணைப்பு", err: "மன்னிக்கவும், அதற்கான திட்டம் எதுவும் கிடைக்கவில்லை." },
        te: { head: "నమస్కారం! AI ప్రస్తుతం బిజీగా ఉంది, అందుకే నేను ప్రత్యక్ష సమాచారాన్ని అందిస్తున్నాను:", sch: "పథకం", ben: "ప్రయోజనాలు", stp: "దరఖాస్తు దశలు", lnk: "లింక్", err: "క్షమించండి, దానికి సంబంధించిన పథకం ఏదీ దొరకలేదు." },
        bn: { head: "নমস্কার! AI বর্তমানে ব্যস্ত আছে, তাই আমি সরাসরি তথ্য দিচ্ছি:", sch: "প্রকল্প", ben: "সুবিধা", stp: "আবেদনের ধাপ", lnk: "লিঙ্ক", err: "দুঃখিত, কোনো প্রকল্প খুঁজে পাওয়া যায়নি।" },
        en: { head: "Hello! The AI is at capacity, so I am providing direct guidance:", sch: "Scheme", ben: "Benefits", stp: "How to Apply", lnk: "Link", err: "I couldn't find a specific scheme for that." }
      };

      const loc = locales[detectedLang] || locales.en;

      if (relevantChunks.length > 0) {
        const top3 = relevantChunks.slice(0, 3);
        const reportParts = top3.map((top, index) => {
          const stepsArr = Array.isArray(top.application_steps) ? top.application_steps : [];
          const steps = stepsArr.length > 0
            ? stepsArr.map((s, i) => `${i+1}. ${s[detectedLang] || s.en || s.text || s}`).join('\n')
            : "Official website for details.";
            
          return `${loc.sch} ${index+1}: **${top.scheme_name}**\n💰 **${loc.ben}:** ${top.chunk_text.split('|')[1]?.trim() || top.chunk_text.slice(0,100)}\n📋 **${loc.stp}:**\n${steps}\n🔗 **${loc.lnk}:** ${top.application_url}`;
        });

        reply = `${loc.head}\n\n${reportParts.join('\n\n---\n\n')}`;
      } else {
        reply = loc.err;
      }
    }

    // 4. Extract cited sources
    const citedSchemes = searchResults.map(s => ({
      id: s.schemeId,
      name: s.schemeName,
      applyUrl: s.scheme?.application_url,
      category: s.scheme?.category
    }));

    // 5. Save session
    if (sessionId) {
      const sessionMessages = [
        { role: 'user', content: message, timestamp: new Date().toISOString() },
        { role: 'assistant', content: reply, timestamp: new Date().toISOString() }
      ];
      await pool.query(
        'UPDATE chat_sessions SET messages = messages || $1::jsonb, updated_at = NOW() WHERE id = $2 AND user_id = $3',
        [JSON.stringify(sessionMessages), sessionId, req.user.userId]
      ).catch(() => {});
    }

    // 6. Return response
    res.json({
      reply,
      schemesReferenced: citedSchemes,
      detectedLanguage: detectedLang,
      ragUsed: true,
      model: modelUsed,
      isRescueMode,
      suggestions: []
    });

  } catch (error) {
    console.error('[Chat] Fatal Error:', error.message);
    res.status(500).json({
      error: 'Chat failed',
      reply: 'I am experiencing internal difficulties. Please refresh the page.',
      schemesReferenced: [],
      suggestions: []
    });
  }
});

router.post('/session', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      'INSERT INTO chat_sessions (user_id, language) VALUES ($1, $2) RETURNING *',
      [req.user.userId, req.body.language || 'en']
    );
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: 'Session creation failed' });
  }
});

router.get('/sessions', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, language, created_at, updated_at FROM chat_sessions WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 10',
      [req.user.userId]
    );
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: 'Sessions fetch failed' });
  }
});

module.exports = router;
