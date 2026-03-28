import { useState } from 'react';

export default function VoiceInput({ onTranscript, language }) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');

  const langMap = {
    en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN',
    ta: 'ta-IN', te: 'te-IN', bn: 'bn-IN',
    gu: 'gu-IN', kn: 'kn-IN'
  };

  const startListening = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setError('Voice input requires Chrome browser');
      setTimeout(() => setError(''), 3000);
      return;
    }

    const recognition = new SR();
    recognition.lang = langMap[language] || 'hi-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => { setListening(true); setError(''); };

    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      onTranscript(transcript);
      setListening(false);
    };

    recognition.onerror = (e) => {
      setListening(false);
      if (e.error === 'not-allowed') setError('Microphone permission denied');
      else if (e.error === 'no-speech') setError('No speech detected. Try again.');
      else setError('Voice error: ' + e.error);
      setTimeout(() => setError(''), 3000);
    };

    recognition.onend = () => setListening(false);

    try { recognition.start(); } catch { setListening(false); }
  };

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={startListening}
        disabled={listening}
        title={listening ? 'Listening... speak now' : 'Speak your question (Hindi/Marathi/English)'}
        style={{
          width: 44, height: 44, borderRadius: '50%', border: 'none',
          background: listening ? '#ef4444' : '#EF9F27',
          color: 'white', fontSize: 18,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0, transition: 'background 0.2s',
          animation: listening ? 'pulse 1s ease-in-out infinite' : 'none',
          boxShadow: listening ? '0 0 0 4px rgba(239, 68, 68, 0.2)' : 'none',
        }}
      >
        {listening ? '⏹' : '🎙️'}
      </button>
      {error && (
        <div style={{
          position: 'absolute', bottom: 50, right: 0, background: '#1a1a1a',
          color: 'white', fontSize: 11, padding: '6px 10px', borderRadius: 8,
          whiteSpace: 'nowrap', zIndex: 100
        }}>
          {error}
        </div>
      )}
    </div>
  );
}
