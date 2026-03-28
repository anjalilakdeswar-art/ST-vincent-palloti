import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import api from '../utils/api';

const STATUS_CONFIG = {
  planning:     { label: 'Planning',     color: '#6b7280', bg: '#F3F4F6', icon: '📋', next: 'applied' },
  applied:      { label: 'Applied',      color: '#185FA5', bg: '#EFF6FF', icon: '📤', next: 'under_review' },
  under_review: { label: 'Under Review', color: '#854F0B', bg: '#FFFBEB', icon: '🔍', next: 'approved' },
  approved:     { label: 'Approved ✅',  color: '#3B6D11', bg: '#EAF3DE', icon: '✅', next: null },
  rejected:     { label: 'Rejected',     color: '#A32D2D', bg: '#FCEBEB', icon: '❌', next: null },
};

const CATEGORY_COLORS = {
  agriculture: '#3B6D11', education: '#185FA5', health: '#991b1b',
  housing: '#854F0B', women: '#6D2E46', employment: '#0F6E56',
  business: '#534AB7', finance: '#444441', 'social-welfare': '#166534'
};

export default function Tracker() {
  const navigate = useNavigate();
  const { getName } = useLanguage();
  const [entries, setEntries] = useState([]);
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [updateModal, setUpdateModal] = useState(null);
  const [newEntry, setNewEntry] = useState({ scheme_id: '', status: 'planning', applied_date: '', notes: '' });
  const [updateForm, setUpdateForm] = useState({ status: '', notes: '', rejection_reason: '' });
  const [saving, setSaving] = useState(false);

  const fetchAll = async () => {
    const [trackerRes, schemesRes] = await Promise.all([
      api.get('/tracker').catch(() => ({ data: [] })),
      api.get('/schemes').catch(() => ({ data: [] })),
    ]);
    setEntries(trackerRes.data);
    setSchemes(schemesRes.data);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newEntry.scheme_id) return;
    setSaving(true);
    try {
      await api.post('/tracker', newEntry);
      setShowModal(false);
      setNewEntry({ scheme_id: '', status: 'planning', applied_date: '', notes: '' });
      fetchAll();
    } catch {}
    setSaving(false);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/tracker/${updateModal.id}`, updateForm);
      setUpdateModal(null);
      fetchAll();
    } catch {}
    setSaving(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this application from tracker?')) return;
    await api.delete(`/tracker/${id}`);
    fetchAll();
  };

  const openUpdate = (entry) => {
    setUpdateModal(entry);
    setUpdateForm({ status: entry.status, notes: entry.notes || '', rejection_reason: entry.rejection_reason || '' });
  };

  if (loading) return (
    <div style={{ padding: '20px 16px', maxWidth: 800, margin: '0 auto' }}>
      {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 130, borderRadius: 16, marginBottom: 12 }} />)}
    </div>
  );

  const PIPELINE = ['planning', 'applied', 'under_review', 'approved'];

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '20px 16px 100px', fontFamily: "'Noto Sans', 'Noto Sans Devanagari', sans-serif" }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#1a1a1a', marginBottom: 4 }}>📋 My Applications</h1>
          <p style={{ color: '#6b7280', fontSize: 13 }}>{entries.length} application{entries.length !== 1 ? 's' : ''} tracked</p>
        </div>
        <button onClick={() => setShowModal(true)} style={{ padding: '10px 18px', borderRadius: 10, background: '#0F6E56', color: '#fff', border: 'none', fontWeight: 700, fontSize: 13 }}>
          + Add New
        </button>
      </div>

      {entries.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 24px', background: '#fff', borderRadius: 20, border: '1px solid #e5e7eb' }}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>📋</div>
          <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>No applications tracked yet</h3>
          <p style={{ color: '#6b7280', fontSize: 14, marginBottom: 24, maxWidth: 280, margin: '0 auto 24px' }}>
            Start tracking your scheme applications to stay organized and never miss a deadline
          </p>
          <button onClick={() => setShowModal(true)} style={{ padding: '12px 28px', borderRadius: 12, background: '#0F6E56', color: '#fff', border: 'none', fontWeight: 700 }}>
            Track First Application →
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {entries.map(entry => {
            const sc = STATUS_CONFIG[entry.status] || STATUS_CONFIG.planning;
            const catColor = CATEGORY_COLORS[entry.category] || '#0F6E56';
            const pipelineIdx = PIPELINE.indexOf(entry.status);

            return (
              <div key={entry.id} style={{ background: '#fff', borderRadius: 16, border: '1px solid #e5e7eb', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                {/* Status bar */}
                <div style={{ background: sc.bg, borderBottom: '1px solid #e5e7eb', padding: '10px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: sc.color }}>{sc.icon} {sc.label}</span>
                  {entry.applied_date && (
                    <span style={{ fontSize: 11, color: '#6b7280' }}>Applied: {new Date(entry.applied_date).toLocaleDateString('en-IN')}</span>
                  )}
                </div>

                <div style={{ padding: '14px 18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                    <div>
                      <h3 style={{ fontSize: 15, fontWeight: 700, color: '#1a1a1a', marginBottom: 4 }}>
                        {entry.name_hi || entry.name}
                      </h3>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: catColor + '15', color: catColor, textTransform: 'capitalize' }}>
                          {entry.category}
                        </span>
                        <span style={{ fontSize: 11, color: '#6b7280' }}>{entry.ministry?.replace('Ministry of ', '')}</span>
                      </div>
                    </div>
                  </div>

                  {/* Pipeline Progress */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 12, overflowX: 'auto' }}>
                    {PIPELINE.map((step, i) => {
                      const conf = STATUS_CONFIG[step];
                      const done = pipelineIdx >= i && entry.status !== 'rejected';
                      const current = pipelineIdx === i && entry.status !== 'rejected';
                      return (
                        <div key={step} style={{ display: 'flex', alignItems: 'center', flex: i < PIPELINE.length - 1 ? 1 : 0, minWidth: 60 }}>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                            <div style={{ width: 24, height: 24, borderRadius: '50%', background: done ? '#0F6E56' : '#e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: done ? '#fff' : '#9ca3af', fontWeight: 700, boxShadow: current ? '0 0 0 3px rgba(15,110,86,0.2)' : 'none', flexShrink: 0 }}>
                              {done ? '✓' : i + 1}
                            </div>
                            <span style={{ fontSize: 9, color: done ? '#0F6E56' : '#9ca3af', fontWeight: done ? 600 : 400, whiteSpace: 'nowrap' }}>{conf.label.replace(' ✅', '')}</span>
                          </div>
                          {i < PIPELINE.length - 1 && (
                            <div style={{ flex: 1, height: 2, background: done && pipelineIdx > i ? '#0F6E56' : '#e5e7eb', margin: '0 4px', marginTop: -12 }} />
                          )}
                        </div>
                      );
                    })}
                    {entry.status === 'rejected' && (
                      <div style={{ marginLeft: 8, fontSize: 11, color: '#A32D2D', fontWeight: 600 }}>❌ Rejected</div>
                    )}
                  </div>

                  {entry.notes && (
                    <p style={{ fontSize: 12, color: '#6b7280', lineHeight: 1.5, marginBottom: 12, padding: '8px 10px', background: '#F9FAFB', borderRadius: 8 }}>
                      📝 {entry.notes}
                    </p>
                  )}

                  {entry.status === 'rejected' && entry.rejection_reason && (
                    <div style={{ background: '#FCEBEB', borderRadius: 8, padding: '8px 12px', marginBottom: 12, fontSize: 12, color: '#A32D2D' }}>
                      Reason: {entry.rejection_reason}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button onClick={() => openUpdate(entry)} style={{ flex: '1 1 100px', padding: '8px', borderRadius: 8, background: '#0F6E56', color: '#fff', border: 'none', fontSize: 12, fontWeight: 600 }}>
                      Update Status
                    </button>
                    {entry.status === 'rejected' && (
                      <button onClick={() => navigate(`/chat?prefill=${encodeURIComponent(`Why was my application for ${entry.name} rejected? How can I reapply?`)}`)} style={{ flex: '1 1 100px', padding: '8px', borderRadius: 8, background: '#EFF6FF', color: '#185FA5', border: '1px solid #bfdbfe', fontSize: 12, fontWeight: 600 }}>
                        💬 Get Help →
                      </button>
                    )}
                    <button onClick={() => navigate(`/schemes/${entry.scheme_id}`)} style={{ padding: '8px 12px', borderRadius: 8, background: '#F9FAFB', color: '#374151', border: '1px solid #e5e7eb', fontSize: 12 }}>
                      View
                    </button>
                    <button onClick={() => handleDelete(entry.id)} style={{ padding: '8px 12px', borderRadius: 8, background: '#FEF2F2', color: '#991b1b', border: '1px solid #FECACA', fontSize: 12 }}>
                      🗑
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 1000, padding: '0 0 0 0' }}>
          <div style={{ background: '#fff', borderRadius: '20px 20px 0 0', padding: '24px 20px 40px', width: '100%', maxWidth: 500, animation: 'slideUp 0.3s ease' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ fontSize: 17, fontWeight: 700 }}>Track New Application</h3>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', fontSize: 20, color: '#6b7280', cursor: 'pointer' }}>✕</button>
            </div>
            <form onSubmit={handleAdd}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Scheme</label>
                <select value={newEntry.scheme_id} onChange={e => setNewEntry(f => ({ ...f, scheme_id: e.target.value }))} required>
                  <option value="">Select a scheme...</option>
                  {schemes.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Current Status</label>
                <select value={newEntry.status} onChange={e => setNewEntry(f => ({ ...f, status: e.target.value }))}>
                  {Object.entries(STATUS_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Application Date (Optional)</label>
                <input type="date" value={newEntry.applied_date} onChange={e => setNewEntry(f => ({ ...f, applied_date: e.target.value }))} />
              </div>
              <div style={{ marginBottom: 20 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Notes (Optional)</label>
                <textarea value={newEntry.notes} onChange={e => setNewEntry(f => ({ ...f, notes: e.target.value }))} placeholder="Any important notes about this application..." style={{ minHeight: 70 }} />
              </div>
              <button type="submit" disabled={saving} style={{ width: '100%', padding: '13px', borderRadius: 10, border: 'none', background: saving ? '#9ca3af' : '#0F6E56', color: '#fff', fontWeight: 700, fontSize: 15 }}>
                {saving ? 'saving...' : '+ Add to Tracker'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Update Modal */}
      {updateModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: '#fff', borderRadius: '20px 20px 0 0', padding: '24px 20px 40px', width: '100%', maxWidth: 500, animation: 'slideUp 0.3s ease' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ fontSize: 17, fontWeight: 700 }}>Update Application</h3>
              <button onClick={() => setUpdateModal(null)} style={{ background: 'none', border: 'none', fontSize: 20, color: '#6b7280', cursor: 'pointer' }}>✕</button>
            </div>
            <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 16 }}>{updateModal.name}</p>
            <form onSubmit={handleUpdate}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>New Status</label>
                <select value={updateForm.status} onChange={e => setUpdateForm(f => ({ ...f, status: e.target.value }))}>
                  {Object.entries(STATUS_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
              {updateForm.status === 'rejected' && (
                <div style={{ marginBottom: 14 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Rejection Reason</label>
                  <input value={updateForm.rejection_reason} onChange={e => setUpdateForm(f => ({ ...f, rejection_reason: e.target.value }))} placeholder="Why was it rejected?" />
                </div>
              )}
              <div style={{ marginBottom: 20 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Notes</label>
                <textarea value={updateForm.notes} onChange={e => setUpdateForm(f => ({ ...f, notes: e.target.value }))} placeholder="Update notes..." style={{ minHeight: 70 }} />
              </div>
              <button type="submit" disabled={saving} style={{ width: '100%', padding: '13px', borderRadius: 10, border: 'none', background: saving ? '#9ca3af' : '#0F6E56', color: '#fff', fontWeight: 700, fontSize: 15 }}>
                {saving ? 'Saving...' : 'Update Application'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
