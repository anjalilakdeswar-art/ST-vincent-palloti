import { useState, useEffect } from 'react';
import SchemeCard from '../components/SchemeCard';
import api from '../utils/api';

const CATEGORIES = [
  { value: 'all', label: '🌐 All', color: '#374151' },
  { value: 'agriculture', label: '🌾 Agriculture', color: '#3B6D11' },
  { value: 'education', label: '📚 Education', color: '#185FA5' },
  { value: 'health', label: '🏥 Health', color: '#991b1b' },
  { value: 'housing', label: '🏠 Housing', color: '#854F0B' },
  { value: 'women', label: '👩 Women', color: '#6D2E46' },
  { value: 'employment', label: '💼 Employment', color: '#0F6E56' },
  { value: 'business', label: '🏪 Business', color: '#534AB7' },
  { value: 'finance', label: '💰 Finance', color: '#444441' },
  { value: 'social-welfare', label: '🤝 Social', color: '#166534' },
];

function SkeletonCard() {
  return (
    <div className="card" style={{ padding: '14px 16px', display: 'flex', gap: 12 }}>
      <div className="skeleton" style={{ width: 64, height: 64, borderRadius: '50%', flexShrink: 0 }} />
      <div style={{ flex: 1 }}>
        <div className="skeleton" style={{ height: 14, borderRadius: 4, marginBottom: 8, width: '70%' }} />
        <div className="skeleton" style={{ height: 10, borderRadius: 4, marginBottom: 6, width: '40%' }} />
        <div className="skeleton" style={{ height: 10, borderRadius: 4, marginBottom: 12 }} />
        <div className="skeleton" style={{ height: 30, borderRadius: 8 }} />
      </div>
    </div>
  );
}

export default function Schemes() {
  const [schemes, setSchemes] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/schemes')
      .then(r => { setSchemes(r.data); setFiltered(r.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let results = schemes;
    if (category !== 'all') results = results.filter(s => s.category === category);
    if (search.trim()) {
      const q = search.toLowerCase();
      results = results.filter(s =>
        s.name?.toLowerCase().includes(q) ||
        s.name_hi?.toLowerCase().includes(q) ||
        s.description?.toLowerCase().includes(q) ||
        s.benefits?.toLowerCase().includes(q) ||
        s.ministry?.toLowerCase().includes(q)
      );
    }
    setFiltered(results);
  }, [category, search, schemes]);

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '20px 16px 100px', fontFamily: "'Noto Sans', 'Noto Sans Devanagari', sans-serif" }}>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: '#1a1a1a', marginBottom: 4 }}>
          🔍 Explore All Schemes
        </h1>
        <p style={{ color: '#6b7280', fontSize: 13 }}>
          {loading ? 'Loading schemes...' : `${filtered.length} scheme${filtered.length !== 1 ? 's' : ''} found`}
        </p>
      </div>

      {/* Search */}
      <div style={{ position: 'relative', marginBottom: 16 }}>
        <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 16 }}>🔍</span>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search schemes by name, ministry, benefit..."
          style={{ paddingLeft: 40, borderRadius: 12, fontSize: 14 }}
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#9ca3af', fontSize: 18, cursor: 'pointer', padding: '0 4px' }}
          >✕</button>
        )}
      </div>

      {/* Category Filter */}
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 12, marginBottom: 20 }}>
        {CATEGORIES.map(cat => (
          <button
            key={cat.value}
            onClick={() => setCategory(cat.value)}
            style={{
              flexShrink: 0, padding: '8px 16px', borderRadius: 24,
              border: '1.5px solid ' + (category === cat.value ? cat.color : '#e5e7eb'),
              background: category === cat.value ? cat.color + '18' : '#fff',
              color: category === cat.value ? cat.color : '#6b7280',
              fontSize: 12, fontWeight: category === cat.value ? 700 : 500,
              cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.15s'
            }}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
          {[...Array(9)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 24px', background: '#fff', borderRadius: 16, border: '1px solid #e5e7eb' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🔍</div>
          <p style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>No schemes found</p>
          <p style={{ color: '#6b7280', fontSize: 13 }}>Try a different search term or category</p>
          <button onClick={() => { setSearch(''); setCategory('all'); }} style={{ marginTop: 16, padding: '10px 20px', borderRadius: 10, background: '#0F6E56', color: '#fff', border: 'none', fontWeight: 600 }}>
            Show All Schemes
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
          {filtered.map(scheme => (
            <SchemeCard key={scheme.id} scheme={scheme} />
          ))}
        </div>
      )}
    </div>
  );
}
