import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const [tab, setTab] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email || !password) { setError('Please enter email and password'); return; }
    setLoading(true);
    try {
      if (tab === 'login') {
        const profile = await login(email, password);
        if (!profile?.onboarding_complete) navigate('/onboarding');
        else navigate('/dashboard');
      } else {
        await register(email, password);
        navigate('/onboarding');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong. Please try again.');
    }
    setLoading(false);
  };

  return (
    <div style={{
      minHeight: '100vh', background: 'linear-gradient(160deg, #f0fdf4 0%, #FAFAF9 60%)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: 24, fontFamily: "'Noto Sans', 'Noto Sans Devanagari', sans-serif"
    }}>
      <div className="tricolor-stripe" style={{ position: 'fixed', top: 0, left: 0, right: 0 }} />

      {/* Logo */}
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <div style={{
          width: 64, height: 64, borderRadius: '50%',
          background: 'linear-gradient(135deg, #0F6E56, #085041)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 800, fontSize: 32, color: 'white', margin: '0 auto 12px'
        }}>Y</div>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: '#0F6E56', marginBottom: 4 }}>YojnaAI</h1>
        <p style={{ fontSize: 13, color: '#6b7280' }}>Government Scheme Companion</p>
      </div>

      {/* Card */}
      <div style={{
        background: '#fff', borderRadius: 20, padding: '32px 28px',
        width: '100%', maxWidth: 420,
        boxShadow: '0 20px 60px rgba(0,0,0,0.1)', border: '1px solid #e5e7eb'
      }}>
        {/* Tabs */}
        <div style={{ display: 'flex', background: '#F3F4F6', borderRadius: 10, padding: 3, marginBottom: 24 }}>
          {['login', 'register'].map(t => (
            <button
              key={t}
              onClick={() => { setTab(t); setError(''); }}
              style={{
                flex: 1, padding: '9px 0', borderRadius: 8, border: 'none', fontSize: 14, fontWeight: 600,
                background: tab === t ? '#fff' : 'transparent',
                color: tab === t ? '#0F6E56' : '#9ca3af',
                boxShadow: tab === t ? '0 1px 4px rgba(0,0,0,0.1)' : 'none',
                transition: 'all 0.2s'
              }}
            >
              {t === 'login' ? '🔐 Login' : '✨ Register'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              autoComplete="email"
            />
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>
              Password {tab === 'register' && <span style={{ color: '#9ca3af', fontWeight: 400 }}>(min. 6 characters)</span>}
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder={tab === 'login' ? '••••••••' : 'Create a password'}
              required
              autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
            />
          </div>

          {error && (
            <div style={{
              background: '#FEF2F2', color: '#991b1b', borderRadius: 8,
              padding: '10px 14px', fontSize: 13, marginBottom: 16,
              border: '1px solid #FECACA'
            }}>
              ⚠️ {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%', padding: '13px', borderRadius: 10, border: 'none',
              background: loading ? '#9ca3af' : 'linear-gradient(135deg, #0F6E56, #085041)',
              color: '#fff', fontSize: 15, fontWeight: 700,
              boxShadow: loading ? 'none' : '0 4px 12px rgba(15,110,86,0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
            }}
          >
            {loading ? (
              <><div className="spinner" />{tab === 'login' ? 'Logging in...' : 'Creating account...'}</>
            ) : (
              tab === 'login' ? '🔐 Login to YojnaAI' : '🚀 Create Free Account'
            )}
          </button>
        </form>

        <p style={{ textAlign: 'center', fontSize: 12, color: '#9ca3af', marginTop: 20 }}>
          🔒 Your data is secure and never shared
        </p>
      </div>

      <button
        onClick={() => navigate('/')}
        style={{
          marginTop: 20, background: 'transparent', border: 'none',
          color: '#6b7280', fontSize: 13, cursor: 'pointer'
        }}
      >
        ← Back to Home
      </button>
    </div>
  );
}
