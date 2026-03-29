import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import VoiceInput from '../components/VoiceInput';
import ConfidenceRing from '../components/ConfidenceRing';
import RAGStatusBadge from '../components/RAGStatusBadge';
import api from '../utils/api';

const STARTERS = [
  'मुझे कौन सी योजनाएं मिलेंगी?',
  'PM Kisan ke liye eligible hoon kya?',
  'I want to apply for Ayushman Bharat',
  'Show me schemes for women entrepreneurs',
];

const LANG_OPTIONS = [
  { code: 'en', label: 'EN' },
  { code: 'hi', label: 'हि' },
  { code: 'mr', label: 'मर' },
  { code: 'ta', label: 'த' },
  { code: 'te', label: 'తె' },
  { code: 'bn', label: 'বাং' },
];

function TypingIndicator() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', animation: 'fadeIn 0.2s ease' }}>
      <div style={{
        width: 32, height: 32, borderRadius: '50%', background: '#0F6E56',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: 'white', fontWeight: 800, fontSize: 13, flexShrink: 0
      }}>Y</div>
      <div style={{ background: '#fff', borderRadius: '18px 18px 18px 4px', padding: '12px 16px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
      </div>
    </div>
  );
}

function SchemeChip({ scheme, onNavigate }) {
  const { getName } = useLanguage();
  return (
    <div style={{
      background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb',
      padding: '10px 12px', minWidth: 200, maxWidth: 240, flexShrink: 0,
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)', cursor: 'pointer'
    }} onClick={() => onNavigate(scheme.id)}>
      {scheme.confidence !== undefined && (
        <ConfidenceRing percent={scheme.confidence} size={40} />
      )}
      <div style={{ fontWeight: 600, fontSize: 12, color: '#1a1a1a', marginTop: 6, marginBottom: 2 }}>
        {getName(scheme)}
      </div>
      <div style={{ fontSize: 10, color: '#6b7280' }}>
        {scheme.ministry?.replace('Ministry of ', '')}
      </div>
    </div>
  );
}

export default function Chat() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { profile } = useAuth();
  const { language, setLanguage } = useLanguage();

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [recommendations, setRecommendations] = useState([]);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Handle URL params
  useEffect(() => {
    const schemeName = searchParams.get('name');
    const schemeId = searchParams.get('scheme');
    const prefill = searchParams.get('prefill');

    if (schemeName && schemeId) {
      const msg = `I want to apply for ${schemeName}. Please help me step by step.`;
      setTimeout(() => sendMessage(msg), 500);
    } else if (prefill) {
      setInput(decodeURIComponent(prefill));
    }

    // Create session
    api.post('/chat/session', { language }).then(r => setSessionId(r.data.id)).catch(() => {});

    // Fetch proactive recommendations
    api.get('/schemes/match/user').then(res => {
      setRecommendations(res.data.slice(0, 3));
    }).catch(e => console.warn('Recommendation fetch failed:', e));
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Sync language from profile
  useEffect(() => {
    if (profile?.preferred_language) setLanguage(profile.preferred_language);
  }, [profile]);

  const sendMessage = async (text) => {
    const msgText = text || input.trim();
    if (!msgText || loading) return;
    setInput('');

    const userMsg = { role: 'user', content: msgText, ts: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const history = messages.slice(-6).map(m => ({ role: m.role, content: m.content }));
      const res = await api.post('/chat', {
        message: msgText,
        language,
        conversationHistory: history,
        sessionId,
      });

      const aiMsg = {
        role: 'assistant',
        content: res.data.reply,
        schemes: res.data.schemesReferenced || res.data.referencedSchemes || [],
        sources: res.data.schemesReferenced || [],
        detectedLanguage: res.data.detectedLanguage,
        suggestions: res.data.suggestions || [],
        model: res.data.model,
        ragUsed: res.data.ragUsed,
        liveData: res.data.liveData,
        isRescueMode: res.data.isRescueMode,
        ts: new Date(),
        isError: false,
      };
      setMessages(prev => [...prev, aiMsg]);
      
      // Auto-speak new AI messages with a slight delay for smoother UI transition
      if (!isMuted) {
        setTimeout(() => {
          speak(aiMsg.content, aiMsg.detectedLanguage || language);
        }, 300);
      }
    } catch (err) {
      console.error('Chat API Error:', err);
      // FATAL Fallback (only if server is completely down)
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: language === 'hi'
          ? 'नमस्ते! सर्वर अभी व्यस्त है। कृपया 1 मिनट बाद दोबारा पूछें।'
          : 'Connecting... The server is at high capacity. Please try again in a moment.',
        schemes: [], suggestions: [], ts: new Date(), isError: true,
      }]);
    }
    setLoading(false);
  };

  const speak = (text, langCode) => {
    // Stop any existing speech
    window.speechSynthesis.cancel();
    
    if (!text) return;
    
    // Clean text: strip markdown symbols (*, #, _, etc.) so they aren't read aloud
    const cleanText = text
      .replace(/[*#_~]/g, '') // Remove formatting symbols
      .replace(/\[Source \d+\]/g, '') // Remove source citations like [Source 1]
      .replace(/\n/g, '. '); // Replace newlines with pauses
    
    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    // Language mapping for TTS
    const langMap = {
      en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN',
      ta: 'ta-IN', te: 'te-IN', bn: 'bn-IN',
      gu: 'gu-IN', kn: 'kn-IN'
    };
    
    const targetLang = langMap[langCode] || langMap[language] || 'en-IN';
    utterance.lang = targetLang;
    
    // Find the best matching voice for this language
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang.startsWith(targetLang)) || 
                  voices.find(v => v.lang.startsWith(targetLang.split('-')[0]));
    if (voice) utterance.voice = voice;
    
    utterance.rate = 0.95;
    utterance.pitch = 1.0;
    
    window.speechSynthesis.speak(utterance);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const formatTime = (ts) => ts ? new Date(ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '';

  return (
    <div style={{ height: '100dvh', display: 'flex', flexDirection: 'column', background: '#F5F5F0', fontFamily: "'Noto Sans', 'Noto Sans Devanagari', sans-serif" }}>

      {/* Chat Header */}
      <div style={{
        background: '#0F6E56', padding: '12px 16px',
        display: 'flex', alignItems: 'center', gap: 12,
        boxShadow: '0 2px 8px rgba(0,0,0,0.15)', flexShrink: 0
      }}>
        <button onClick={() => navigate('/dashboard')} style={{
          width: 36, height: 36, borderRadius: '50%', border: 'none',
          background: 'rgba(255,255,255,0.15)', color: '#fff', fontSize: 18, cursor: 'pointer'
        }}>←</button>

        <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#fff', fontSize: 18 }}>Y</div>

        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>YojnaAI</span>
            <RAGStatusBadge />
          </div>
          <div style={{ color: '#86efac', fontSize: 11 }}>● Online • Responds in your language</div>
        </div>

        {/* Language selector and Audio toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button onClick={() => {
            const nextMuted = !isMuted;
            setIsMuted(nextMuted);
            if (nextMuted) window.speechSynthesis.cancel();
          }} style={{
            width: 32, height: 32, borderRadius: 8, border: 'none',
            background: isMuted ? '#ef4444' : 'rgba(255,255,255,0.25)',
            color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'all 0.2s', fontSize: 14
          }} title={isMuted ? "Unmute AI Voice" : "Mute AI Voice"}>
            {isMuted ? '🔇' : '🔊'}
          </button>
          
          <div style={{ display: 'flex', gap: 4 }}>
            {LANG_OPTIONS.map(l => (
              <button key={l.code} onClick={() => setLanguage(l.code)} style={{
                padding: '5px 8px', borderRadius: 6, border: 'none', fontSize: 11, fontWeight: 600,
                background: language === l.code ? 'rgba(255,255,255,0.25)' : 'transparent',
                color: '#fff', cursor: 'pointer'
              }}>{l.label}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 12 }}>

        {/* Welcome / Starters */}
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🙏</div>
            <p style={{ fontWeight: 700, fontSize: 16, color: '#1a1a1a', marginBottom: 4 }}>
              {profile?.preferred_language === 'hi' ? 'नमस्ते! मैं YojnaAI हूं' : 'Namaste! I\'m YojnaAI'}
            </p>
            <p style={{ color: '#6b7280', fontSize: 13, marginBottom: 20, maxWidth: 320, margin: '0 auto 20px' }}>
              Ask me anything in Hindi, Marathi, or English about government schemes
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
              {STARTERS.map((s, i) => (
                <button key={i} onClick={() => sendMessage(s)} style={{
                  padding: '10px 14px', borderRadius: 20, border: '1.5px solid #0F6E56',
                  background: '#E1F5EE', color: '#0F6E56', fontSize: 12, fontWeight: 500,
                  cursor: 'pointer', maxWidth: 220, textAlign: 'center', lineHeight: 1.4
                }}>{s}</button>
              ))}
            </div>
          </div>
        )}

        {/* Messages */}
        {messages.map((msg, i) => (
          <div key={i} className="message-enter" style={{ display: 'flex', flexDirection: 'column', alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', maxWidth: '85%' }}>
              {msg.role === 'assistant' && (
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#0F6E56', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 13, flexShrink: 0 }}>Y</div>
              )}
              <div style={{
                background: msg.role === 'user' ? '#0F6E56' : '#fff',
                color: msg.role === 'user' ? '#fff' : '#1a1a1a',
                padding: '10px 14px',
                borderRadius: msg.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
                borderLeft: msg.role === 'assistant' ? '3px solid #0F6E56' : 'none',
                maxWidth: '100%',
                lineHeight: 1.6,
                fontSize: 14,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                position: 'relative'
              }}>
                {msg.content}
                {msg.role === 'assistant' && (
                  <button onClick={() => speak(msg.content, msg.detectedLanguage || language)} style={{
                    position: 'absolute', bottom: -10, right: -10, width: 28, height: 28,
                    borderRadius: '50%', background: '#fff', border: '1px solid #e5e7eb',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', fontSize: 12
                  }} title="Listen again">🔉</button>
                )}
              </div>
            </div>

              {/* Model and RAG Badges */}
              {msg.role === 'assistant' && msg.model && (
                <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginLeft: 40 }}>
                  <span style={{ fontSize: 10, color: '#9ca3af', background: '#e5e7eb', padding: '2px 6px', borderRadius: 4 }}>
                    ✦ {msg.model}
                  </span>
                  {msg.ragUsed && (
                    <span style={{ fontSize: 10, color: '#3B6D11', background: '#EAF3DE', padding: '2px 6px', borderRadius: 4 }}>
                      RAG grounded
                    </span>
                  )}
                  {msg.liveData && (
                    <span style={{ fontSize: 10, color: '#185FA5', background: '#E6F1FB', padding: '2px 6px', borderRadius: 4 }}>
                      🌐 Live data
                    </span>
                  )}
                </div>
              )}

            {/* Source chips */}
            {msg.sources?.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8, marginLeft: 40 }}>
                <span style={{ fontSize: 12, color: '#9ca3af', marginTop: 3 }}>Sources:</span>
                {msg.sources.map(s => (
                  <a key={s.id} href={s.applyUrl} target="_blank" rel="noopener noreferrer"
                     style={{
                       fontSize: 12, background: '#FFF1F2', color: '#BE123C', border: '1px solid #FFE4E6',
                       padding: '2px 10px', borderRadius: 12, textDecoration: 'none', transition: 'background 0.2s'
                     }}>
                    {s.name} ↗
                  </a>
                ))}
              </div>
            )}

            {/* Language badge */}
            {msg.detectedLanguage && msg.detectedLanguage !== "en" && (
              <span style={{ fontSize: 11, color: '#9ca3af', marginLeft: 40, marginTop: 4, display: 'block' }}>
                🌐 Responded in {{
                  hi:"हिंदी", mr:"मराठी", ta:"தமிழ்",
                  te:"తెలుగు", bn:"বাংলা", gu:"ગુજરાતી", kn:"ಕನ್ನಡ"
                }[msg.detectedLanguage] || msg.detectedLanguage}
              </span>
            )}

            {/* Scheme chips */}
            {msg.schemes?.length > 0 && (
              <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4, marginTop: 8, marginLeft: 40, paddingLeft: 4 }}>
                {msg.schemes.slice(0, 3).map(s => (
                  <SchemeChip key={s.id} scheme={s} onNavigate={id => navigate(`/schemes/${id}`)} />
                ))}
              </div>
            )}

            {/* Suggestions */}
            {msg.role === 'assistant' && msg.suggestions?.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8, marginLeft: 40 }}>
                {msg.suggestions.map((s, j) => (
                  <button key={j} onClick={() => sendMessage(s)} style={{
                    padding: '6px 12px', borderRadius: 16, border: '1.5px solid #E1F5EE',
                    background: '#E1F5EE', color: '#0F6E56', fontSize: 11, fontWeight: 500, cursor: 'pointer'
                  }}>{s}</button>
                ))}
              </div>
            )}

            <span style={{ fontSize: 10, color: '#9ca3af', marginTop: 3, marginLeft: msg.role === 'assistant' ? 40 : 0 }}>
              {formatTime(msg.ts)}
            </span>
          </div>
        ))}

        {loading && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      {/* Discovery / Recommendation Bar */}
      {recommendations.length > 0 && (
        <div style={{
          background: '#FFFBEB', padding: '8px 12px', borderTop: '1px solid #FEF3C7',
          display: 'flex', alignItems: 'center', gap: 10, overflowX: 'auto', flexShrink: 0
        }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#92400E', whiteSpace: 'nowrap' }}>
            {language === 'hi' ? 'आपके लिए सुझाव:' : 'SUGGESTED:'}
          </span>
          {recommendations.map(s => (
            <button
              key={s.id}
              onClick={() => sendMessage(`Tell me more about ${s.name}`)}
              style={{
                background: '#fff', border: '1.5px solid #FCD34D', borderRadius: 16,
                padding: '4px 12px', fontSize: 11, fontWeight: 600, color: '#92400E',
                whiteSpace: 'nowrap', cursor: 'pointer', boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                display: 'flex', alignItems: 'center', gap: 4
              }}
            >
              ✨ {s.name_hi && language === 'hi' ? s.name_hi : s.name.split(' ').slice(0, 3).join(' ')}
            </button>
          ))}
        </div>
      )}

      {/* Input Bar */}
      <div style={{
        background: '#fff', padding: '12px 12px',
        borderTop: '1px solid #e5e7eb', flexShrink: 0,
        display: 'flex', gap: 8, alignItems: 'center',
        boxShadow: '0 -2px 8px rgba(0,0,0,0.06)',
        paddingBottom: 'max(12px, env(safe-area-inset-bottom))'
      }}>
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={language === 'hi' ? 'हिंदी, मराठी, या English में टाइप करें...' : 'Type or speak in Hindi, Marathi, English...'}
          disabled={loading}
          style={{ flex: 1, borderRadius: 24, padding: '10px 16px', fontSize: 14, border: '1.5px solid #e5e7eb' }}
        />
        <VoiceInput
          language={language}
          onTranscript={(text) => { setInput(text); setTimeout(() => sendMessage(text), 100); }}
        />
        <button
          onClick={() => sendMessage()}
          disabled={!input.trim() || loading}
          style={{
            width: 44, height: 44, borderRadius: '50%', border: 'none',
            background: input.trim() && !loading ? '#0F6E56' : '#e5e7eb',
            color: '#fff', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'background 0.2s'
          }}
        >
          ➤
        </button>
      </div>
    </div>
  );
}
