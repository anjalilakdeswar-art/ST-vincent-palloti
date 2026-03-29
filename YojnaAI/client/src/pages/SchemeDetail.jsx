import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import ConfidenceRing from '../components/ConfidenceRing';
import api from '../utils/api';

function scoreSchemeClient(userProfile, scheme) {
  const rules = scheme.eligibility_rules || {};
  let score = 0, maxScore = 0;
  const breakdown = [];
  const incomeMap = { '<1L': 100000, '1-3L': 300000, '3-5L': 500000, '5-10L': 1000000, '>10L': 9999999 };

  if (rules.occupation?.length) {
    maxScore += 25;
    const met = rules.occupation.includes(userProfile?.occupation);
    score += met ? 25 : 0;
    breakdown.push({ criterion: 'Occupation', met, detail: met ? `${userProfile?.occupation} qualifies` : `Needs: ${rules.occupation.join(' or ')}` });
  }
  if (rules.income_max) {
    maxScore += 25;
    const userIncome = incomeMap[userProfile?.income_range] || 999999;
    const met = userIncome <= rules.income_max;
    score += met ? 25 : 0;
    breakdown.push({ criterion: 'Income', met, detail: met ? 'Your income is within limit' : `Must be below ₹${(rules.income_max / 100000).toFixed(0)} lakh` });
  }
  if (rules.gender && rules.gender !== 'All') {
    maxScore += 15;
    const met = rules.gender === userProfile?.gender;
    score += met ? 15 : 0;
    breakdown.push({ criterion: 'Gender', met, detail: met ? 'Gender matches' : `For ${rules.gender} applicants` });
  }
  if (rules.age_min || rules.age_max) {
    maxScore += 20;
    const met = (!rules.age_min || userProfile?.age >= rules.age_min) && (!rules.age_max || userProfile?.age <= rules.age_max);
    score += met ? 20 : 0;
    breakdown.push({ criterion: 'Age', met, detail: met ? `Age ${userProfile?.age} qualifies` : `Age must be ${rules.age_min || 0}–${rules.age_max || 100}` });
  }
  if (rules.caste_category?.length) {
    maxScore += 15;
    const met = rules.caste_category.includes(userProfile?.caste_category);
    score += met ? 15 : 0;
    breakdown.push({ criterion: 'Category', met, detail: met ? `${userProfile?.caste_category} qualifies` : `Needs: ${rules.caste_category.join('/')}` });
  }
  if (rules.is_bpl) {
    maxScore += 10;
    const met = !!userProfile?.is_bpl;
    score += met ? 10 : 0;
    breakdown.push({ criterion: 'BPL Status', met, detail: met ? 'BPL card holder qualifies' : 'BPL card preferred' });
  }

  const eligibilityReasons = [];
  if (userProfile?.occupation && userProfile.occupation === "Farmer" && scheme.category === "agriculture") eligibilityReasons.push("✅ Occupation matches (Farmer)");
  if (userProfile?.income_range && ["<1L", "1-3L"].includes(userProfile.income_range) && scheme.name.toLowerCase().includes("bpl")) eligibilityReasons.push("✅ Income qualifies");
  if (userProfile?.is_bpl) eligibilityReasons.push("✅ BPL status qualifies");
  if (userProfile?.gender === "Female" && ["women", "Girl Child"].includes(scheme.category)) eligibilityReasons.push("✅ Gender matches (women's scheme)");
  if (scheme.state && scheme.state.toLowerCase() === "central") eligibilityReasons.push("✅ Central scheme — all states eligible");
  else if (userProfile?.state && scheme.state === userProfile.state) eligibilityReasons.push(`✅ State matches (${scheme.state})`);
  if(eligibilityReasons.length === 0) eligibilityReasons.push("ℹ️ Generalized match based on your basic profile");

  return { confidence: maxScore > 0 ? Math.round((score / maxScore) * 100) : 65, breakdown, eligibilityReasons };
}

export default function SchemeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { language, getName } = useLanguage();

  const [scheme, setScheme] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookmarked, setBookmarked] = useState(false);
  const [tracked, setTracked] = useState(false);
  const [docChecked, setDocChecked] = useState({});
  const [activeStep, setActiveStep] = useState(0);
  const [eligibility, setEligibility] = useState({ confidence: 0, breakdown: [] });
  const [expandedDoc, setExpandedDoc] = useState(null);

  useEffect(() => {
    api.get(`/schemes/${id}`)
      .then(r => {
        setScheme(r.data);
        if (profile) setEligibility(scoreSchemeClient(profile, r.data));
      })
      .catch(() => navigate('/schemes'))
      .finally(() => setLoading(false));
  }, [id, profile]);

  const toggleBookmark = async () => {
    try {
      if (bookmarked) { await api.delete(`/bookmarks/${id}`); setBookmarked(false); }
      else { await api.post('/bookmarks', { scheme_id: id }); setBookmarked(true); }
    } catch {}
  };

  const addToTracker = async () => {
    try {
      await api.post('/tracker', { scheme_id: id, status: 'planning' });
      setTracked(true);
    } catch {}
  };

  if (loading) return (
    <div style={{ maxWidth: 800, margin: '24px auto', padding: '0 16px' }}>
      {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 120, borderRadius: 16, marginBottom: 16 }} />)}
    </div>
  );

  if (!scheme) return null;

  const steps = (() => { try { return Array.isArray(scheme.application_steps) ? scheme.application_steps : JSON.parse(scheme.application_steps || '[]'); } catch { return []; } })();
  const docs = scheme.documents_required || [];
  const confirmedDocs = Object.values(docChecked).filter(Boolean).length;

  const CATEGORY_COLORS = {
    agriculture: '#3B6D11', education: '#185FA5', health: '#991b1b',
    housing: '#854F0B', women: '#6D2E46', employment: '#0F6E56',
    business: '#534AB7', finance: '#444441', 'social-welfare': '#166534'
  };
  const catColor = CATEGORY_COLORS[scheme.category] || '#0F6E56';

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '16px 16px 100px', fontFamily: "'Noto Sans', 'Noto Sans Devanagari', sans-serif" }}>
      {/* Back */}
      <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', color: '#0F6E56', fontWeight: 600, fontSize: 14, marginBottom: 16, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>
        ← Back
      </button>

      {/* Header Card */}
      <div style={{ background: '#fff', borderRadius: 20, padding: '24px 20px', marginBottom: 16, border: '1px solid #e5e7eb', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
          <div>
            <ConfidenceRing percent={eligibility.confidence} size={90} />
            {eligibility.eligibilityReasons?.length > 0 && (
              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <p style={{ fontSize: 10, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 0.5, textAlign: 'center' }}>
                  Why this score
                </p>
                {eligibility.eligibilityReasons.map((r, i) => (
                  <p key={i} style={{ fontSize: 11, color: r.includes('✅') ? '#3B6D11' : '#374151', textAlign: 'center', lineHeight: 1.2 }}>{r}</p>
                ))}
              </div>
            )}
          </div>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: 'clamp(16px, 3vw, 22px)', fontWeight: 700, color: '#1a1a1a', marginBottom: 8, lineHeight: 1.3 }}>
              {getName(scheme)}
            </h1>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 20, background: catColor + '18', color: catColor, textTransform: 'capitalize' }}>
                {scheme.category}
              </span>
              <span style={{ fontSize: 11, color: '#6b7280', padding: '3px 0' }}>
                {scheme.ministry}
              </span>
            </div>
            <p style={{ fontSize: 13, color: '#6b7280', lineHeight: 1.6 }}>{scheme.description}</p>
          </div>
        </div>
      </div>

      {/* Eligibility Breakdown */}
      <div style={{ background: '#fff', borderRadius: 16, padding: '20px', marginBottom: 16, border: '1px solid #e5e7eb' }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14, color: '#1a1a1a' }}>📊 Your Eligibility Breakdown</h2>
        {eligibility.breakdown.length === 0 ? (
          <p style={{ color: '#6b7280', fontSize: 13 }}>Complete your profile to see detailed eligibility.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {eligibility.breakdown.map((item, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
                borderRadius: 10, background: item.met ? '#EAF3DE' : '#FEF2F2',
                border: `1px solid ${item.met ? '#bbf7d0' : '#FECACA'}`
              }}>
                <span style={{ fontSize: 16 }}>{item.met ? '✅' : '❌'}</span>
                <div style={{ flex: 1 }}>
                  <span style={{ fontWeight: 600, fontSize: 13, color: item.met ? '#3B6D11' : '#A32D2D' }}>{item.criterion}</span>
                  <span style={{ fontSize: 12, color: '#6b7280', marginLeft: 8 }}>{item.detail}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Benefits */}
      <div style={{ background: 'linear-gradient(135deg, #f0fdf4, #E1F5EE)', borderRadius: 16, padding: '20px', marginBottom: 16, border: '1px solid #bbf7d0' }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12, color: '#0F6E56' }}>💰 What You Get</h2>
        <div style={{ fontSize: 14, color: '#1a1a1a', lineHeight: 1.8 }}>
          {scheme.benefits?.split('. ').map((b, i) => b.trim() && (
            <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
              <span style={{ color: '#0F6E56', fontWeight: 700, flexShrink: 0 }}>✓</span>
              <span>{b.trim()}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Document Checklist */}
      <div style={{ background: '#fff', borderRadius: 16, padding: '20px', marginBottom: 16, border: '1px solid #e5e7eb' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#1a1a1a' }}>📄 Documents Required</h2>
          <span style={{ fontSize: 12, color: confirmedDocs === docs.length && docs.length > 0 ? '#0F6E56' : '#6b7280', fontWeight: 600 }}>
            {confirmedDocs}/{docs.length} ready
          </span>
        </div>
        {docs.map((doc, i) => (
          <div key={i}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: i < docs.length - 1 ? '1px solid #f3f4f6' : 'none' }}>
              <input type="checkbox" id={`doc-${i}`} checked={!!docChecked[i]} onChange={e => setDocChecked(d => ({ ...d, [i]: e.target.checked }))} style={{ width: 18, height: 18, accentColor: '#0F6E56', cursor: 'pointer', flexShrink: 0, padding: 0 }} />
              <label htmlFor={`doc-${i}`} style={{ flex: 1, fontSize: 13, color: docChecked[i] ? '#3B6D11' : '#374151', fontWeight: docChecked[i] ? 600 : 400, cursor: 'pointer', textDecoration: docChecked[i] ? 'line-through' : 'none', textDecorationColor: '#3B6D11' }}>
                {doc}
              </label>
              {!docChecked[i] && (
                <button onClick={() => setExpandedDoc(expandedDoc === i ? null : i)} style={{ fontSize: 11, color: '#185FA5', background: '#EFF6FF', border: 'none', borderRadius: 6, padding: '3px 8px', cursor: 'pointer', flexShrink: 0 }}>
                  How to get?
                </button>
              )}
            </div>
            {expandedDoc === i && !docChecked[i] && (
              <div style={{ background: '#FFF8E7', borderRadius: 8, padding: '10px 12px', marginBottom: 8, fontSize: 12, color: '#854F0B', lineHeight: 1.6 }}>
                💡 <strong>{doc}</strong> can usually be obtained from your nearest government office, CSC centre, or downloaded from DigiLocker. Takes 1–7 working days.
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Application Steps */}
      {steps.length > 0 && (
        <div style={{ background: '#fff', borderRadius: 16, padding: '20px', marginBottom: 16, border: '1px solid #e5e7eb' }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14, color: '#1a1a1a' }}>🗺️ How to Apply — Step by Step</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {steps.map((step, i) => {
              const text = step[language] || step.en || step.hi || `Step ${i + 1}`;
              const isActive = i === activeStep;
              const isDone = i < activeStep;
              return (
                <div key={i} onClick={() => setActiveStep(i)} style={{ display: 'flex', gap: 12, cursor: 'pointer', padding: '12px 14px', borderRadius: 12, background: isActive ? '#E1F5EE' : isDone ? '#f0fdf4' : '#FAFAF9', border: `1.5px solid ${isActive ? '#0F6E56' : isDone ? '#bbf7d0' : '#e5e7eb'}`, transition: 'all 0.2s' }}>
                  <div style={{ width: 28, height: 28, borderRadius: '50%', background: isDone ? '#0F6E56' : isActive ? '#EF9F27' : '#e5e7eb', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 12, flexShrink: 0 }}>
                    {isDone ? '✓' : step.step}
                  </div>
                  <p style={{ fontSize: 13, color: isActive ? '#0F2E1E' : '#374151', lineHeight: 1.5, flex: 1 }}>{text}</p>
                  {i > 0 && <button onClick={e => { e.stopPropagation(); setActiveStep(Math.max(0, i - 1)); }} style={{ color: '#9ca3af', background: 'none', border: 'none', fontSize: 16, cursor: 'pointer' }}>✓</button>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <a href={scheme.application_url} target="_blank" rel="noopener noreferrer" style={{ flex: '2 1 180px', padding: '14px', borderRadius: 12, background: 'linear-gradient(135deg, #0F6E56, #085041)', color: '#fff', textDecoration: 'none', textAlign: 'center', fontWeight: 700, fontSize: 15, boxShadow: '0 4px 12px rgba(15,110,86,0.3)' }}>
          🚀 Apply Now on Official Site →
        </a>
        <button onClick={() => navigate(`/chat?scheme=${scheme.id}&name=${encodeURIComponent(getName(scheme))}`)} style={{ flex: '1 1 120px', padding: '14px', borderRadius: 12, background: '#EF9F27', color: '#fff', border: 'none', fontWeight: 700, fontSize: 13 }}>
          💬 Get AI Help
        </button>
        <button onClick={toggleBookmark} style={{ padding: '14px 18px', borderRadius: 12, border: '1.5px solid #e5e7eb', background: bookmarked ? '#FFF3DC' : '#fff', fontSize: 20, cursor: 'pointer' }}>
          {bookmarked ? '🔖' : '📌'}
        </button>
        <button onClick={addToTracker} disabled={tracked} style={{ flex: '1 1 120px', padding: '14px', borderRadius: 12, background: tracked ? '#E1F5EE' : '#fff', color: tracked ? '#0F6E56' : '#374151', border: '1.5px solid #e5e7eb', fontWeight: 600, fontSize: 13, cursor: tracked ? 'default' : 'pointer' }}>
          {tracked ? '✅ Tracking' : '📋 Track App'}
        </button>
      </div>
    </div>
  );
}
