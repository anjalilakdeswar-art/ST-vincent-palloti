import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import api from '../utils/api';

export default function Bookmarks() {
  const navigate = useNavigate();
  const { getName } = useLanguage();
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchBookmarks = () => {
    api.get('/bookmarks')
      .then(r => setBookmarks(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchBookmarks(); }, []);

  const removeBookmark = async (schemeId) => {
    await api.delete(`/bookmarks/${schemeId}`);
    setBookmarks(prev => prev.filter(b => b.scheme_id !== schemeId));
  };

  if (loading) return (
    <div style={{ padding: '20px 16px', maxWidth: 900, margin: '0 auto' }}>
      {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 100, borderRadius: 16, marginBottom: 12 }} />)}
    </div>
  );

  const CATEGORY_COLORS = {
    agriculture: '#3B6D11', education: '#185FA5', health: '#991b1b',
    housing: '#854F0B', women: '#6D2E46', employment: '#0F6E56',
    business: '#534AB7', finance: '#444441', 'social-welfare': '#166534'
  };

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '20px 16px 100px', fontFamily: "'Noto Sans', 'Noto Sans Devanagari', sans-serif" }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#1a1a1a', marginBottom: 4 }}>🔖 Saved Schemes</h1>
          <p style={{ color: '#6b7280', fontSize: 13 }}>{bookmarks.length} saved scheme{bookmarks.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => navigate('/schemes')} style={{ padding: '10px 16px', borderRadius: 10, background: '#0F6E56', color: '#fff', border: 'none', fontWeight: 600, fontSize: 13 }}>
          + Explore More
        </button>
      </div>

      {bookmarks.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 24px', background: '#fff', borderRadius: 20, border: '1px solid #e5e7eb', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>📌</div>
          <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>No saved schemes yet</h3>
          <p style={{ color: '#6b7280', fontSize: 14, marginBottom: 24, maxWidth: 280, margin: '0 auto 24px' }}>
            Browse schemes and tap the bookmark icon to save them here for quick access
          </p>
          <button onClick={() => navigate('/schemes')} style={{ padding: '12px 28px', borderRadius: 12, background: '#0F6E56', color: '#fff', border: 'none', fontWeight: 700, fontSize: 14 }}>
            Explore Schemes →
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {bookmarks.map(bm => {
            const catColor = CATEGORY_COLORS[bm.category] || '#0F6E56';
            return (
              <div key={bm.id} style={{ background: '#fff', borderRadius: 16, padding: '16px 20px', border: '1px solid #e5e7eb', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 8 }}>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: 15, fontWeight: 700, color: '#1a1a1a', marginBottom: 4 }}>{getName(bm)}</h3>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: catColor + '18', color: catColor, textTransform: 'capitalize' }}>
                          {bm.category}
                        </span>
                        <span style={{ fontSize: 11, color: '#6b7280' }}>{bm.ministry?.replace('Ministry of ', '')}</span>
                      </div>
                    </div>
                  </div>
                  {bm.benefits && (
                    <p style={{ fontSize: 12, color: '#6b7280', lineHeight: 1.5, marginBottom: 12, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {bm.benefits}
                    </p>
                  )}
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => navigate(`/schemes/${bm.scheme_id}`)} style={{ flex: 1, padding: '8px 12px', borderRadius: 8, background: '#0F6E56', color: '#fff', border: 'none', fontSize: 12, fontWeight: 600 }}>
                      View Details
                    </button>
                    <button onClick={() => navigate(`/chat?scheme=${bm.scheme_id}&name=${encodeURIComponent(getName(bm))}`)} style={{ flex: 1, padding: '8px 12px', borderRadius: 8, background: '#EF9F27', color: '#fff', border: 'none', fontSize: 12, fontWeight: 600 }}>
                      Get AI Help →
                    </button>
                    <button onClick={() => removeBookmark(bm.scheme_id)} style={{ padding: '8px 12px', borderRadius: 8, background: '#FEF2F2', color: '#991b1b', border: '1px solid #FECACA', fontSize: 12 }}>
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
