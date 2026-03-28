import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { path: '/dashboard', icon: '🏠', label: 'Home' },
  { path: '/chat', icon: '💬', label: 'Chat' },
  { path: '/schemes', icon: '🔍', label: 'Explore' },
  { path: '/tracker', icon: '📋', label: 'Tracker' },
  { path: '/bookmarks', icon: '🔖', label: 'Saved' },
];

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <>
      {/* Desktop top navbar */}
      <nav style={{
        background: '#fff', borderBottom: '1px solid #e5e7eb',
        padding: '0 24px', height: 60,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        position: 'sticky', top: 0, zIndex: 100,
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
      }}>
        {/* Logo */}
        <div
          onClick={() => navigate('/dashboard')}
          style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
        >
          <div style={{
            width: 36, height: 36, borderRadius: '50%',
            background: 'linear-gradient(135deg, #0F6E56, #085041)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 800, fontSize: 18, color: 'white'
          }}>Y</div>
          <span style={{ fontWeight: 700, fontSize: 18, color: '#0F6E56' }}>YojnaAI</span>
        </div>

        {/* Desktop nav links */}
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }} className="desktop-nav">
          {NAV_ITEMS.map(item => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              style={{
                padding: '6px 14px', borderRadius: 8, border: 'none', fontSize: 13, fontWeight: 500,
                background: location.pathname === item.path ? '#E1F5EE' : 'transparent',
                color: location.pathname === item.path ? '#0F6E56' : '#6b7280',
                cursor: 'pointer'
              }}
            >
              {item.icon} {item.label}
            </button>
          ))}
        </div>

        {/* Right side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 12, color: '#6b7280', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {user?.email}
          </span>
          <button
            onClick={handleLogout}
            style={{
              padding: '6px 14px', borderRadius: 8,
              background: '#FEF2F2', color: '#991b1b',
              border: '1px solid #FECACA', fontSize: 12, fontWeight: 500
            }}
          >
            Logout
          </button>
        </div>
      </nav>

      {/* Mobile bottom nav */}
      <div style={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        background: '#fff', borderTop: '1px solid #e5e7eb',
        display: 'flex', zIndex: 100,
        boxShadow: '0 -2px 12px rgba(0,0,0,0.08)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }} className="mobile-nav">
        {NAV_ITEMS.map(item => {
          const active = location.pathname === item.path;
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              style={{
                flex: 1, border: 'none', background: 'transparent',
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                justifyContent: 'center', padding: '10px 0', gap: 3,
                color: active ? '#0F6E56' : '#9ca3af'
              }}
            >
              <span style={{ fontSize: 20 }}>{item.icon}</span>
              <span style={{ fontSize: 10, fontWeight: active ? 600 : 400 }}>{item.label}</span>
              {active && (
                <div style={{
                  position: 'absolute', bottom: 0, width: 32, height: 2,
                  background: '#0F6E56', borderRadius: '2px 2px 0 0'
                }} />
              )}
            </button>
          );
        })}
      </div>

      <style>{`
        @media (min-width: 769px) { .mobile-nav { display: none !important; } }
        @media (max-width: 768px) { .desktop-nav { display: none !important; } }
      `}</style>
    </>
  );
}
