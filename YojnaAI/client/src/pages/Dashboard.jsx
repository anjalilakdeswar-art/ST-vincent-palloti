import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SchemeCard from '../components/SchemeCard';
import api from '../utils/api';

const LIFE_EVENTS = [
  { icon: '🍼', text: 'Had a baby', message: 'I just had a baby. What schemes can I get for my newborn and family?' },
  { icon: '💼', text: 'Lost my job', message: 'I recently lost my job. Are there any schemes that can help me?' },
  { icon: '🏪', text: 'Starting a business', message: 'I want to start a small business. What loans and schemes are available for me?' },
  { icon: '🎓', text: 'Child starting college', message: 'My child is starting college. What scholarships and education schemes are available?' },
  { icon: '🏠', text: 'Need housing help', message: 'I need help with housing. Are there government schemes for house construction?' },
  { icon: '👩‍🌾', text: 'New farmer', message: 'I have just started farming. What agriculture schemes am I eligible for?' },
];

function SkeletonCard() {
  return (
    <div className="card" style={{ padding: '14px 16px', display: 'flex', gap: 12 }}>
      <div className="skeleton" style={{ width: 64, height: 64, borderRadius: '50%', flexShrink: 0 }} />
      <div style={{ flex: 1 }}>
        <div className="skeleton" style={{ height: 14, borderRadius: 4, marginBottom: 8, width: '80%' }} />
        <div className="skeleton" style={{ height: 10, borderRadius: 4, marginBottom: 6, width: '50%' }} />
        <div className="skeleton" style={{ height: 10, borderRadius: 4, marginBottom: 12, width: '90%' }} />
        <div className="skeleton" style={{ height: 32, borderRadius: 8 }} />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/schemes/match/user')
      .then(r => setSchemes(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const QUICK_ACTIONS = [
    { icon: '💬', label: 'Start Chat', path: '/chat', color: '#0F6E56' },
    { icon: '🔍', label: 'Explore Schemes', path: '/schemes', color: '#185FA5' },
    { icon: '📋', label: 'My Applications', path: '/tracker', color: '#854F0B' },
    { icon: '🔖', label: 'Saved Schemes', path: '/bookmarks', color: '#6D2E46' },
  ];

  return (
    <div style={{ paddingBottom: 80, minHeight: '100vh', background: '#FAFAF9' }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #0F6E56 0%, #085041 100%)',
        padding: '28px 24px 40px'
      }}>
        <p style={{ color: '#86efac', fontSize: 13, marginBottom: 4 }}>{greeting()},</p>
        <h1 style={{ color: '#fff', fontSize: 22, fontWeight: 700, marginBottom: 6 }}>
          {profile?.full_name ? `${profile.full_name} 👋` : 'Welcome Back 👋'}
        </h1>
        <p style={{ color: '#86efac', fontSize: 12 }}>
          {schemes.length > 0
            ? `🎯 ${schemes.length} schemes matched your profile`
            : 'Finding your matched schemes...'}
        </p>
      </div>

      <div style={{ maxWidth: 1100, margin: '-16px auto 0', padding: '0 16px' }}>

        {/* Life Event Triggers */}
        <div style={{
          background: '#fff', borderRadius: 16, padding: '16px 16px',
          border: '1px solid #e5e7eb', marginBottom: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
        }}>
          <p style={{ fontSize: 12, fontWeight: 700, color: '#6b7280', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Life Events — Tap to Get Relevant Schemes
          </p>
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
            {LIFE_EVENTS.map((evt, i) => (
              <button
                key={i}
                onClick={() => navigate(`/chat?prefill=${encodeURIComponent(evt.message)}`)}
                style={{
                  flexShrink: 0, padding: '8px 14px', borderRadius: 20,
                  border: '1.5px solid #e5e7eb', background: '#FAFAF9',
                  fontSize: 12, fontWeight: 500, color: '#374151', cursor: 'pointer',
                  whiteSpace: 'nowrap', transition: 'border-color 0.2s, background 0.2s'
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#0F6E56'; e.currentTarget.style.background = '#E1F5EE'; e.currentTarget.style.color = '#0F6E56'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.background = '#FAFAF9'; e.currentTarget.style.color = '#374151'; }}
              >
                {evt.icon} {evt.text}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 24 }}>
          {QUICK_ACTIONS.map(action => (
            <button
              key={action.path}
              onClick={() => navigate(action.path)}
              style={{
                padding: '16px 8px', borderRadius: 14, border: '1px solid #e5e7eb',
                background: '#fff', cursor: 'pointer', textAlign: 'center',
                boxShadow: '0 1px 4px rgba(0,0,0,0.06)', transition: 'transform 0.15s, box-shadow 0.2s'
              }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(0,0,0,0.12)'; }}
              onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.06)'; }}
            >
              <div style={{ fontSize: 24, marginBottom: 6 }}>{action.icon}</div>
              <div style={{ fontSize: 11, fontWeight: 600, color: action.color }}>{action.label}</div>
            </button>
          ))}
        </div>

        {/* Matched Schemes */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h2 style={{ fontSize: 17, fontWeight: 700, color: '#1a1a1a' }}>
              🎯 Your Matched Schemes
            </h2>
            <button
              onClick={() => navigate('/schemes')}
              style={{ fontSize: 13, color: '#0F6E56', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer' }}
            >
              See all →
            </button>
          </div>

          {loading ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
              {[1,2,3,4,5,6].map(i => <SkeletonCard key={i} />)}
            </div>
          ) : schemes.length === 0 ? (
            <div style={{ background: '#fff', borderRadius: 16, padding: '40px', textAlign: 'center', border: '1px solid #e5e7eb' }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>🔍</div>
              <p style={{ color: '#374151', fontWeight: 600, marginBottom: 8 }}>No schemes matched yet</p>
              <p style={{ color: '#6b7280', fontSize: 13, marginBottom: 20 }}>
                Complete your profile for better matches, or explore all schemes
              </p>
              <button
                onClick={() => navigate('/schemes')}
                style={{ padding: '12px 24px', borderRadius: 10, background: '#0F6E56', color: '#fff', border: 'none', fontWeight: 600 }}
              >
                Explore All Schemes
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
              {schemes.map(scheme => (
                <SchemeCard key={scheme.id} scheme={scheme} />
              ))}
            </div>
          )}
        </div>

        {/* Stats Row */}
        {!loading && schemes.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            {[
              { label: 'Schemes Matched', value: schemes.length, icon: '🎯', color: '#0F6E56' },
              { label: 'High Eligibility (≥80%)', value: schemes.filter(s => s.confidence >= 80).length, icon: '✅', color: '#3B6D11' },
              { label: 'Ready to Apply', value: Math.min(schemes.length, 3), icon: '🚀', color: '#854F0B' },
            ].map((stat, i) => (
              <div key={i} style={{
                background: '#fff', borderRadius: 14, padding: '16px',
                border: '1px solid #e5e7eb', textAlign: 'center'
              }}>
                <div style={{ fontSize: 24, marginBottom: 4 }}>{stat.icon}</div>
                <div style={{ fontSize: 26, fontWeight: 800, color: stat.color }}>{stat.value}</div>
                <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>{stat.label}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
