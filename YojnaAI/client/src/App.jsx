import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import Chat from './pages/Chat';
import SchemeDetail from './pages/SchemeDetail';
import Schemes from './pages/Schemes';
import Bookmarks from './pages/Bookmarks';
import Tracker from './pages/Tracker';
import Navbar from './components/Navbar';

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100vh', flexDirection: 'column', gap: 16
      }}>
        <div style={{
          width: 48, height: 48, borderRadius: '50%',
          background: '#0F6E56', display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 24, fontWeight: 700, color: 'white'
        }}>Y</div>
        <div className="spinner" style={{ borderTopColor: '#0F6E56', borderColor: '#E1F5EE', width: 28, height: 28 }} />
        <span style={{ color: '#6b7280', fontSize: 14 }}>Loading YojnaAI...</span>
      </div>
    );
  }
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/onboarding" element={<PrivateRoute><Onboarding /></PrivateRoute>} />
            <Route path="/dashboard" element={<PrivateRoute><><Navbar /><Dashboard /></></PrivateRoute>} />
            <Route path="/chat" element={<PrivateRoute><Chat /></PrivateRoute>} />
            <Route path="/schemes" element={<PrivateRoute><><Navbar /><Schemes /></></PrivateRoute>} />
            <Route path="/schemes/:id" element={<PrivateRoute><><Navbar /><SchemeDetail /></></PrivateRoute>} />
            <Route path="/bookmarks" element={<PrivateRoute><><Navbar /><Bookmarks /></></PrivateRoute>} />
            <Route path="/tracker" element={<PrivateRoute><><Navbar /><Tracker /></></PrivateRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </LanguageProvider>
    </AuthProvider>
  );
}
