import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import ConfidenceRing from './ConfidenceRing';
import api from '../utils/api';

const CATEGORY_COLORS = {
  agriculture: '#3B6D11', education: '#185FA5', health: '#991b1b',
  housing: '#854F0B', women: '#6D2E46', employment: '#0F6E56',
  business: '#534AB7', finance: '#444441', 'social-welfare': '#166534'
};

const CATEGORY_ICONS = {
  agriculture: '🌾', education: '📚', health: '🏥',
  housing: '🏠', women: '👩', employment: '💼',
  business: '🏪', finance: '💰', 'social-welfare': '🤝'
};

export default function SchemeCard({ scheme, onBookmark, isBookmarked: initialBookmarked = false }) {
  const navigate = useNavigate();
  const { getName } = useLanguage();
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [bookmarkLoading, setBookmarkLoading] = useState(false);

  const toggleBookmark = async (e) => {
    e.stopPropagation();
    if (bookmarkLoading) return;
    setBookmarkLoading(true);
    try {
      if (bookmarked) {
        await api.delete(`/bookmarks/${scheme.id}`);
        setBookmarked(false);
      } else {
        await api.post('/bookmarks', { scheme_id: scheme.id });
        setBookmarked(true);
      }
      onBookmark?.();
    } catch {}
    setBookmarkLoading(false);
  };

  const catColor = CATEGORY_COLORS[scheme.category] || '#0F6E56';
  const catIcon = CATEGORY_ICONS[scheme.category] || '📋';

  return (
    <div
      onClick={() => navigate(`/schemes/${scheme.id}`)}
      className="card message-enter"
      style={{
        padding: '14px 16px', cursor: 'pointer',
        display: 'flex', gap: 12, alignItems: 'flex-start',
        transition: 'box-shadow 0.2s, transform 0.15s',
        minWidth: 260, animation: 'fadeIn 0.3s ease-out'
      }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.12)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = ''; e.currentTarget.style.transform = ''; }}
    >
      {scheme.confidence !== undefined && (
        <ConfidenceRing percent={scheme.confidence} size={64} />
      )}

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 5, lineHeight: 1.3, color: '#1a1a1a' }}>
          {catIcon} {getName(scheme)}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 7, flexWrap: 'wrap' }}>
          <span style={{
            fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 20,
            background: catColor + '18', color: catColor, textTransform: 'capitalize'
          }}>
            {scheme.category}
          </span>
          <span style={{ fontSize: 10, color: '#6b7280' }}>
            {scheme.ministry?.replace('Ministry of ', '').replace('Ministry for ', '')}
          </span>
        </div>

        <div style={{
          fontSize: 11, color: '#6b7280', lineHeight: 1.5,
          display: '-webkit-box', WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical', overflow: 'hidden', marginBottom: 10
        }}>
          {scheme.benefits?.slice(0, 90)}...
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button
            onClick={e => {
              e.stopPropagation();
              navigate(`/chat?scheme=${scheme.id}&name=${encodeURIComponent(getName(scheme))}`);
            }}
            style={{
              flex: 1, background: '#0F6E56', color: '#fff', border: 'none',
              borderRadius: 7, padding: '7px 10px', fontSize: 11, fontWeight: 600
            }}
          >
            Apply Guide →
          </button>
          <button
            onClick={toggleBookmark}
            style={{
              padding: '7px 10px', borderRadius: 7,
              border: '1.5px solid ' + (bookmarked ? '#EF9F27' : '#e5e7eb'),
              background: bookmarked ? '#FFF3DC' : '#fff',
              fontSize: 14, minWidth: 36
            }}
          >
            {bookmarkLoading ? '...' : bookmarked ? '🔖' : '📌'}
          </button>
        </div>
      </div>
    </div>
  );
}
