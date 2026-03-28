import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import VoiceInput from '../components/VoiceInput';
import ConfidenceRing from '../components/ConfidenceRing';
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
        schemes: res.data.referencedSchemes || [],
        suggestions: res.data.suggestions || [],
        ts: new Date(),
        isError: res.data.error,
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: language === 'hi'
          ? 'क्षमा करें, AI से जुड़ने में समस्या है। कृपया दोबारा कोशिश करें।'
          : 'Sorry, I\'m having trouble connecting. Please try again.',
        schemes: [], suggestions: [], ts: new Date(), isError: true,
      }]);
    }
    setLoading(false);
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
          <div style={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>YojnaAI</div>
          <div style={{ color: '#86efac', fontSize: 11 }}>● Online • Responds in your language</div>
        </div>

        {/* Language selector */}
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
              }}>
                {msg.content}
              </div>
            </div>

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
