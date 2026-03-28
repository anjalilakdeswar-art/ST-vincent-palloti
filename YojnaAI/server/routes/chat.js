const router = require('express').Router();
const { pool } = require('../index');
const authenticate = require('../middleware/authenticate');
const scoreScheme = require('../utils/scoreScheme');
const OpenAI = require('openai');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

function detectLanguage(text) {
  if (!text) return 'en';
  const devanagari = /[\u0900-\u097F]/;
  if (devanagari.test(text)) return 'hi';
  const tamil = /[\u0B80-\u0BFF]/;
  if (tamil.test(text)) return 'ta';
  return 'en';
}

// POST /api/chat — Main chat endpoint
router.post('/', authenticate, async (req, res) => {
  const { message, language, conversationHistory = [], sessionId } = req.body;
  if (!message) return res.status(400).json({ error: 'Message is required' });

  try {
    // Load user profile
    const profileResult = await pool.query('SELECT * FROM user_profiles WHERE user_id = $1', [req.user.userId]);
    const profile = profileResult.rows[0] || {};

    // Score and rank all schemes
    const schemesResult = await pool.query('SELECT * FROM schemes WHERE is_active = true');
    const scoredSchemes = schemesResult.rows
      .map(s => ({ ...s, ...scoreScheme(profile, s) }))
      .filter(s => s.confidence >= 40)
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 6);

    const detectedLang = detectLanguage(message) || language || profile.preferred_language || 'en';

    const systemPrompt = `You are YojnaAI, a warm and helpful AI assistant for Indian government welfare schemes. You speak like a trusted friend — simple, caring, and genuinely helpful.

USER PROFILE:
${JSON.stringify({
  name: profile.full_name || 'Friend',
  age: profile.age,
  gender: profile.gender,
  occupation: profile.occupation,
  income_range: profile.income_range,
  state: profile.state,
  caste_category: profile.caste_category,
  is_bpl: profile.is_bpl,
  education: profile.education
}, null, 2)}

TOP MATCHED SCHEMES FOR THIS USER (use ONLY these, never invent schemes):
${JSON.stringify(scoredSchemes.map(s => ({
  id: s.id,
  name: s.name,
  name_hi: s.name_hi,
  name_mr: s.name_mr,
  confidence: s.confidence,
  benefits: s.benefits,
  documents_required: s.documents_required,
  application_steps: s.application_steps,
  application_url: s.application_url,
  ministry: s.ministry,
  category: s.category
})), null, 2)}

RESPONSE LANGUAGE: ${detectedLang}
- If 'hi': respond entirely in simple conversational Hindi using Devanagari script. Avoid formal Sanskrit.
- If 'mr': respond entirely in Marathi using Devanagari script.
- Otherwise: respond in simple, clear English.

YOUR CORE JOBS:
1. IDENTIFY SCHEMES: Tell users which schemes they are eligible for with confidence %.
2. GUIDE APPLICATION: When user wants to apply:
   a. Do a Document Readiness Check — ask one by one
   b. For missing docs, tell WHERE to get them and HOW LONG
   c. Walk through application_steps one by one in user's language
   d. Explain confusing terms like Khasra, 7/12, eKYC, DBT in plain language

BEHAVIOR:
- Be warm and encouraging. Celebrate when user qualifies.
- Always mention: main benefit amount, most important document, how to start
- If user mentions life event (baby born, job lost, starting business), detect and recommend relevant schemes
- End every response with exactly 3 short follow-up question chips
- Never invent scheme data. Only use above schemes.

RESPOND IN THIS EXACT JSON FORMAT:
{
  "reply": "your full response in user's language",
  "referencedSchemeIds": [array of integer scheme IDs mentioned],
  "suggestions": ["question 1", "question 2", "question 3"],
  "documentCheckActive": false,
  "lifeEventDetected": null
}`;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory.slice(-6),
      { role: 'user', content: message }
    ];

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages,
      max_tokens: 1000,
      temperature: 0.7,
      response_format: { type: 'json_object' }
    });

    let parsed;
    try {
      parsed = JSON.parse(completion.choices[0].message.content);
    } catch {
      parsed = {
        reply: completion.choices[0].message.content,
        referencedSchemeIds: [],
        suggestions: ['Tell me more about my eligible schemes', 'How do I apply?', 'What documents do I need?']
      };
    }

    const referencedSchemes = scoredSchemes.filter(s =>
      (parsed.referencedSchemeIds || []).map(Number).includes(Number(s.id))
    );

    // Save to session if sessionId provided
    if (sessionId) {
      try {
        const userMsg = { role: 'user', content: message, timestamp: new Date().toISOString() };
        const aiMsg = { role: 'assistant', content: parsed.reply, timestamp: new Date().toISOString() };
        await pool.query(
          'UPDATE chat_sessions SET messages = messages || $1::jsonb, updated_at = NOW() WHERE id = $2 AND user_id = $3',
          [JSON.stringify([userMsg, aiMsg]), sessionId, req.user.userId]
        );
      } catch (saveErr) {
        console.error('Failed to save messages:', saveErr.message);
      }
    }

    res.json({ ...parsed, referencedSchemes, language: detectedLang });

  } catch (e) {
    console.error('Chat error:', e.message);
    // Graceful fallback
    try {
      const fallback = await pool.query('SELECT * FROM schemes WHERE is_active = true LIMIT 5');
      res.json({
        reply: language === 'hi'
          ? 'मुझे AI से जुड़ने में परेशानी हो रही है। लेकिन आपके प्रोफ़ाइल के आधार पर, यहाँ कुछ योजनाएं हैं जिनके लिए आप पात्र हो सकते हैं।'
          : 'I\'m having trouble connecting to AI right now. Here are your top matched schemes based on your profile.',
        referencedSchemes: fallback.rows,
        suggestions: [
          'Tell me about PM Kisan scheme',
          'What housing schemes am I eligible for?',
          'How do I apply for Ayushman Bharat?'
        ],
        error: true
      });
    } catch {
      res.status(500).json({ error: 'Service temporarily unavailable. Please try again.' });
    }
  }
});

// Create new chat session
router.post('/session', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      'INSERT INTO chat_sessions (user_id, language) VALUES ($1, $2) RETURNING *',
      [req.user.userId, req.body.language || 'en']
    );
    res.json(result.rows[0]);
  } catch (e) {
    res.status(500).json({ error: 'Failed to create session' });
  }
});

// Get recent chat sessions
router.get('/sessions', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, language, created_at, updated_at FROM chat_sessions WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 10',
      [req.user.userId]
    );
    res.json(result.rows);
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch sessions' });
  }
});

module.exports = router;
