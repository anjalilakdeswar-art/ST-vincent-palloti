import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const STATS = [
  { value: 2316, suffix: '+', label: 'Government Schemes', icon: '📋' },
  { value: 28, suffix: '', label: 'States Covered', icon: '🗺️' },
  { value: 8, suffix: '', label: 'Languages Supported', icon: '🗣️' },
  { value: 100, suffix: '%', label: 'Free to Use', icon: '✅' },
];

const TARGET_GROUPS = [
  { icon: '🌾', title: 'Farmers', desc: 'PM Kisan, KCC, Fasal Bima & more' },
  { icon: '📚', title: 'Students', desc: 'Scholarships & skill programs' },
  { icon: '👩‍💼', title: 'Women Entrepreneurs', desc: 'Mudra loans, Stand Up India' },
  { icon: '👴', title: 'Senior Citizens', desc: 'Pension & health schemes' },
  { icon: '🏪', title: 'Small Businesses', desc: 'PMEGP, SVANidhi loans' },
];

function AnimatedCounter({ target, suffix, duration = 1500 }) {
  const [count, setCount] = useState(0);
  const ref = useRef();
  const started = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started.current) {
        started.current = true;
        const start = Date.now();
        const tick = () => {
          const elapsed = Date.now() - start;
          const progress = Math.min(elapsed / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          setCount(Math.floor(eased * target));
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }, { threshold: 0.3 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [target, duration]);

  return <span ref={ref}>{count.toLocaleString('en-IN')}{suffix}</span>;
}

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div style={{ fontFamily: "'Noto Sans', 'Noto Sans Devanagari', sans-serif", background: '#FAFAF9' }}>
      {/* Tricolor stripe */}
      <div className="tricolor-stripe" />

      {/* Navbar */}
      <nav style={{
        background: '#fff', padding: '0 24px', height: 64,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        borderBottom: '1px solid #e5e7eb', position: 'sticky', top: 0, zIndex: 100,
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 38, height: 38, borderRadius: '50%',
            background: 'linear-gradient(135deg, #0F6E56, #085041)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 800, fontSize: 20, color: 'white'
          }}>Y</div>
          <span style={{ fontWeight: 700, fontSize: 20, color: '#0F6E56' }}>YojnaAI</span>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={() => navigate('/login')} style={{
            padding: '8px 18px', borderRadius: 8, border: '1.5px solid #0F6E56',
            background: 'transparent', color: '#0F6E56', fontSize: 14, fontWeight: 600
          }}>Login</button>
          <button onClick={() => navigate('/login')} style={{
            padding: '8px 20px', borderRadius: 8, border: 'none',
            background: '#0F6E56', color: '#fff', fontSize: 14, fontWeight: 600
          }}>Get Started</button>
        </div>
      </nav>

      {/* Hero */}
      <section style={{
        background: 'linear-gradient(160deg, #f0fdf4 0%, #FAFAF9 60%, #fff8e7 100%)',
        padding: '80px 24px 60px', textAlign: 'center',
        borderBottom: '1px solid #e5e7eb'
      }}>
        <div style={{
          display: 'inline-block', background: '#E1F5EE', color: '#0F6E56',
          padding: '6px 16px', borderRadius: 20, fontSize: 12, fontWeight: 600,
          marginBottom: 24, letterSpacing: 0.5
        }}>
          🏆 Pallotti National Hackfest — Generative AI for Public Good
        </div>

        <h1 style={{
          fontSize: 'clamp(28px, 5vw, 54px)', fontWeight: 800, lineHeight: 1.15,
          color: '#1a1a1a', marginBottom: 16, fontFamily: "'Noto Sans Devanagari', 'Noto Sans', sans-serif"
        }}>
          सरकारी योजनाएं,<br />
          <span style={{ color: '#0F6E56' }}>अब आपकी भाषा में</span>
        </h1>

        <p style={{ fontSize: 18, color: '#4b5563', maxWidth: 560, margin: '0 auto 32px', lineHeight: 1.7 }}>
          AI-powered Government Scheme Companion — discover schemes you're eligible for,
          apply with step-by-step guidance, in <strong>Hindi, Marathi, English</strong> and 5 more languages.
        </p>

        <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button onClick={() => navigate('/login')} style={{
            padding: '14px 32px', borderRadius: 10, border: 'none',
            background: 'linear-gradient(135deg, #0F6E56, #085041)',
            color: '#fff', fontSize: 16, fontWeight: 700,
            boxShadow: '0 4px 16px rgba(15,110,86,0.35)'
          }}>
            🚀 Start Chatting Free
          </button>
          <button onClick={() => navigate('/login')} style={{
            padding: '14px 32px', borderRadius: 10,
            border: '2px solid #0F6E56', background: '#fff',
            color: '#0F6E56', fontSize: 16, fontWeight: 600
          }}>
            🔍 Explore Schemes
          </button>
        </div>

        {/* Trust badges */}
        <div style={{ display: 'flex', gap: 20, justifyContent: 'center', marginTop: 40, flexWrap: 'wrap' }}>
          {['🔒 Aadhaar-safe', '🆓 100% Free', '🌐 8 Languages', '📱 Works on Mobile'].map(badge => (
            <span key={badge} style={{
              fontSize: 12, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 4
            }}>{badge}</span>
          ))}
        </div>
      </section>

      {/* Impact Stats */}
      <section style={{ padding: '60px 24px', background: '#fff' }}>
        <h2 style={{ textAlign: 'center', fontSize: 28, fontWeight: 700, marginBottom: 8, color: '#1a1a1a' }}>
          Making Government Work for Everyone
        </h2>
        <p style={{ textAlign: 'center', color: '#6b7280', marginBottom: 40, fontSize: 15 }}>
          Bridging the gap between citizens and welfare schemes
        </p>
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20,
          maxWidth: 900, margin: '0 auto'
        }}>
          {STATS.map((stat, i) => (
            <div key={i} style={{
              textAlign: 'center', padding: '28px 16px', borderRadius: 16,
              background: 'linear-gradient(135deg, #f0fdf4, #E1F5EE)',
              border: '1px solid #bbf7d0'
            }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>{stat.icon}</div>
              <div style={{ fontSize: 'clamp(24px, 4vw, 36px)', fontWeight: 800, color: '#0F6E56', lineHeight: 1 }}>
                <AnimatedCounter target={stat.value} suffix={stat.suffix} />
              </div>
              <div style={{ fontSize: 13, color: '#374151', marginTop: 6, fontWeight: 500 }}>{stat.label}</div>
            </div>
          ))}
        </div>
        <style>{`@media (max-width: 640px) { .stats-grid { grid-template-columns: repeat(2,1fr) !important; } }`}</style>
      </section>

      {/* How it Works */}
      <section style={{ padding: '60px 24px', background: '#FAFAF9' }}>
        <h2 style={{ textAlign: 'center', fontSize: 28, fontWeight: 700, marginBottom: 40, color: '#1a1a1a' }}>
          How YojnaAI Works
        </h2>
        <div style={{ display: 'flex', gap: 30, justifyContent: 'center', flexWrap: 'wrap', maxWidth: 900, margin: '0 auto' }}>
          {[
            { step: '01', icon: '🪪', title: 'Tell Us About Yourself', desc: 'Connect DigiLocker or fill a quick form. Your name, age, occupation, income — takes 2 minutes.' },
            { step: '02', icon: '💬', title: 'AI with RAG Technology', desc: 'YojnaAI uses Retrieval-Augmented Generation — your question is semantically matched to real scheme data, so the AI never guesses or hallucinates.' },
            { step: '03', icon: '✅', title: 'Apply with Guidance', desc: 'AI walks you through every step, checks your documents, and takes you to the official portal.' },
          ].map((item, i) => (
            <div key={i} style={{
              flex: '1 1 240px', maxWidth: 280,
              background: '#fff', borderRadius: 16, padding: '28px 24px',
              border: '1px solid #e5e7eb', textAlign: 'center',
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
            }}>
              <div style={{
                width: 50, height: 50, borderRadius: '50%',
                background: '#0F6E56', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 800, fontSize: 14, margin: '0 auto 14px'
              }}>{item.step}</div>
              <div style={{ fontSize: 36, marginBottom: 12 }}>{item.icon}</div>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8, color: '#1a1a1a' }}>{item.title}</h3>
              <p style={{ fontSize: 13, color: '#6b7280', lineHeight: 1.6 }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Target Groups */}
      <section style={{ padding: '60px 24px', background: '#fff' }}>
        <h2 style={{ textAlign: 'center', fontSize: 28, fontWeight: 700, marginBottom: 12, color: '#1a1a1a' }}>
          Who is YojnaAI For?
        </h2>
        <p style={{ textAlign: 'center', color: '#6b7280', marginBottom: 40, fontSize: 15 }}>
          Schemes for every Indian, in every situation
        </p>
        <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap', maxWidth: 800, margin: '0 auto' }}>
          {TARGET_GROUPS.map((g, i) => (
            <button
              key={i}
              onClick={() => navigate('/login')}
              style={{
                flex: '1 1 140px', maxWidth: 160,
                background: '#FAFAF9', borderRadius: 14, padding: '20px 14px',
                border: '1.5px solid #e5e7eb', cursor: 'pointer', textAlign: 'center',
                transition: 'border-color 0.2s, box-shadow 0.2s, transform 0.15s'
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#0F6E56'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(15,110,86,0.15)'; e.currentTarget.style.transform = 'translateY(-3px)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.boxShadow = ''; e.currentTarget.style.transform = ''; }}
            >
              <div style={{ fontSize: 32, marginBottom: 8 }}>{g.icon}</div>
              <div style={{ fontWeight: 700, fontSize: 13, color: '#1a1a1a', marginBottom: 4 }}>{g.title}</div>
              <div style={{ fontSize: 11, color: '#6b7280', lineHeight: 1.4 }}>{g.desc}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Demo Chat Section */}
      <section style={{ padding: '60px 24px', background: 'linear-gradient(160deg, #0F2E1E 0%, #0F6E56 100%)' }}>
        <div style={{ maxWidth: 700, margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ color: '#fff', fontSize: 28, fontWeight: 700, marginBottom: 12 }}>
            See YojnaAI in Action
          </h2>
          <p style={{ color: '#86efac', marginBottom: 32, fontSize: 15 }}>
            A real conversation with a farmer from Maharashtra
          </p>

          {/* Mock chat UI */}
          <div style={{ background: '#fff', borderRadius: 20, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
            <div style={{ background: '#0F6E56', padding: '12px 20px', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#0F6E56' }}>Y</div>
              <div>
                <div style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>YojnaAI</div>
                <div style={{ color: '#86efac', fontSize: 11 }}>● Online • Responds in your language</div>
              </div>
            </div>
            <div style={{ padding: 20, background: '#F5F5F0', display: 'flex', flexDirection: 'column', gap: 12, minHeight: 200 }}>
              <div style={{ alignSelf: 'flex-end', background: '#0F6E56', color: '#fff', padding: '10px 16px', borderRadius: '18px 18px 4px 18px', maxWidth: '75%', fontSize: 13 }}>
                मैं किसान हूं, मेरी 2 एकड़ जमीन है। मुझे कौन सी योजनाएं मिलेंगी?
              </div>
              <div style={{ alignSelf: 'flex-start', background: '#fff', padding: '12px 16px', borderRadius: '18px 18px 18px 4px', maxWidth: '80%', fontSize: 13, boxShadow: '0 1px 4px rgba(0,0,0,0.08)', borderLeft: '3px solid #0F6E56' }}>
                नमस्ते! 🙏 मुझे आपकी प्रोफ़ाइल के आधार पर <strong>3 योजनाएं</strong> मिलीं:<br /><br />
                ✅ <strong>PM Kisan</strong> — ₹6000/साल (92% match)<br />
                ✅ <strong>किसान क्रेडिट कार्ड</strong> — 4% ब्याज पर ₹3 लाख (87% match)<br />
                ✅ <strong>PM Fasal Bima</strong> — फसल बीमा सिर्फ 2% प्रीमियम (85% match)
              </div>
              <div style={{ alignSelf: 'flex-start', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {['PM Kisan के लिए docs क्या चाहिए?', 'KCC apply कैसे करें?'].map(q => (
                  <span key={q} style={{ padding: '6px 12px', borderRadius: 16, background: '#E1F5EE', color: '#0F6E56', fontSize: 11, fontWeight: 500, cursor: 'pointer' }}>{q}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section style={{ padding: '70px 24px', background: '#0F2E1E', textAlign: 'center' }}>
        <h2 style={{ color: '#fff', fontSize: 32, fontWeight: 800, marginBottom: 12 }}>
          Start for Free. No middlemen.
        </h2>
        <p style={{ color: '#86efac', marginBottom: 32, fontSize: 16, maxWidth: 480, margin: '0 auto 32px' }}>
          More than 2316 welfare schemes are waiting. Find the ones you deserve — right now.
        </p>
        <button onClick={() => navigate('/login')} style={{
          padding: '16px 40px', borderRadius: 12, border: 'none',
          background: '#EF9F27', color: '#fff', fontSize: 18, fontWeight: 700,
          boxShadow: '0 6px 20px rgba(239,159,39,0.4)', cursor: 'pointer'
        }}>
          Get Started — It's Free →
        </button>
      </section>

      {/* Footer */}
      <footer style={{ background: '#0F2E1E', borderTop: '1px solid rgba(255,255,255,0.1)', padding: '20px 24px', textAlign: 'center' }}>
        <p style={{ color: '#4b9b7a', fontSize: 12 }}>
          Made for Digital India 🇮🇳 | Pallotti National Hackfest 2025 | Open Source
        </p>
      </footer>
    </div>
  );
}
