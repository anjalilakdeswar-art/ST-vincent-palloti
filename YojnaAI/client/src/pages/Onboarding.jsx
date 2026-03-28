import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

const STATES = ['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Delhi','Jammu & Kashmir'];

const FIELDS = [
  { key: 'full_name', label: 'Full Name', type: 'text', placeholder: 'e.g. Ramesh Kumar' },
  { key: 'age', label: 'Age', type: 'number', placeholder: 'e.g. 35' },
  {
    key: 'gender', label: 'Gender', type: 'select',
    options: [{ value: '', label: 'Select gender' }, { value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }, { value: 'other', label: 'Other' }]
  },
  {
    key: 'state', label: 'State', type: 'select',
    options: [{ value: '', label: 'Select state' }, ...STATES.map(s => ({ value: s, label: s }))]
  },
  { key: 'district', label: 'District', type: 'text', placeholder: 'e.g. Pune' },
  {
    key: 'occupation', label: 'Occupation', type: 'select',
    options: [
      { value: '', label: 'Select occupation' },
      { value: 'farmer', label: '🌾 Farmer' },
      { value: 'student', label: '📚 Student' },
      { value: 'self-employed', label: '🏪 Self-Employed / Business' },
      { value: 'unemployed', label: '🔍 Unemployed' },
      { value: 'salaried', label: '💼 Salaried Employee' },
      { value: 'homemaker', label: '🏠 Homemaker' },
    ]
  },
  {
    key: 'income_range', label: 'Annual Family Income', type: 'select',
    options: [
      { value: '', label: 'Select income range' },
      { value: '<1L', label: 'Less than ₹1 Lakh' },
      { value: '1-3L', label: '₹1 Lakh – ₹3 Lakh' },
      { value: '3-5L', label: '₹3 Lakh – ₹5 Lakh' },
      { value: '5-10L', label: '₹5 Lakh – ₹10 Lakh' },
      { value: '>10L', label: 'More than ₹10 Lakh' },
    ]
  },
  {
    key: 'education', label: 'Education Level', type: 'select',
    options: [
      { value: '', label: 'Select education' },
      { value: 'none', label: 'No Formal Schooling' },
      { value: 'primary', label: 'Primary (up to Class 5)' },
      { value: 'secondary', label: 'Secondary (up to Class 10/12)' },
      { value: 'graduate', label: 'Graduate' },
      { value: 'postgraduate', label: 'Post-Graduate' },
    ]
  },
  {
    key: 'caste_category', label: 'Caste Category', type: 'select',
    options: [
      { value: '', label: 'Select category' },
      { value: 'General', label: 'General' },
      { value: 'OBC', label: 'OBC (Other Backward Class)' },
      { value: 'SC', label: 'SC (Scheduled Caste)' },
      { value: 'ST', label: 'ST (Scheduled Tribe)' },
    ]
  },
  {
    key: 'preferred_language', label: 'Preferred Language', type: 'select',
    options: [
      { value: 'en', label: '🇬🇧 English' },
      { value: 'hi', label: '🇮🇳 हिंदी (Hindi)' },
      { value: 'mr', label: '🇮🇳 मराठी (Marathi)' },
      { value: 'ta', label: '🇮🇳 தமிழ் (Tamil)' },
      { value: 'te', label: '🇮🇳 తెలుగు (Telugu)' },
      { value: 'bn', label: '🇮🇳 বাংলা (Bengali)' },
      { value: 'gu', label: '🇮🇳 ગુજરાતી (Gujarati)' },
      { value: 'kn', label: '🇮🇳 ಕನ್ನಡ (Kannada)' },
    ]
  },
];

export default function Onboarding() {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();

  const [form, setForm] = useState({
    full_name: '', age: '', gender: '', state: '', district: '',
    occupation: '', income_range: '', education: '', caste_category: '',
    is_bpl: false, has_disability: false, preferred_language: 'en'
  });
  const [digiStatus, setDigiStatus] = useState('idle'); // idle | loading | success | error
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verified, setVerified] = useState([]);

  const connectDigiLocker = async () => {
    setDigiStatus('loading');
    try {
      const res = await api.post('/digilocker/create', { redirectUrl: window.location.origin + '/onboarding' });
      const { id, url } = res.data;
      const popup = window.open(url, '_blank', 'width=600,height=700');

      // Poll for completion
      const pollInterval = setInterval(async () => {
        try {
          const status = await api.get(`/digilocker/status/${id}`);
          if (status.data.status === 'AUTHENTICATED') {
            clearInterval(pollInterval);
            popup?.close();
            const fetchRes = await api.post('/digilocker/fetch', { id });
            const d = fetchRes.data;
            setForm(f => ({ ...f, full_name: d.name || f.full_name, age: d.age || f.age, gender: d.gender || f.gender, state: d.state || f.state, district: d.district || f.district }));
            setVerified(['full_name', 'age', 'gender', 'state', 'district']);
            setDigiStatus('success');
          }
        } catch {}
      }, 2000);

      setTimeout(() => { clearInterval(pollInterval); if (digiStatus === 'loading') setDigiStatus('error'); }, 60000);
    } catch {
      setDigiStatus('error');
    }
  };

  const handleChange = (key, value) => {
    setForm(f => ({ ...f, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.occupation) { setError('Please select your occupation'); return; }
    setLoading(true);
    try {
      await api.put('/profile', {
        ...form,
        age: parseInt(form.age) || null,
        onboarding_complete: true,
        digilocker_verified: digiStatus === 'success',
      });
      await refreshProfile();
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save profile. Please try again.');
    }
    setLoading(false);
  };

  return (
    <div style={{
      minHeight: '100vh', background: '#FAFAF9',
      fontFamily: "'Noto Sans', 'Noto Sans Devanagari', sans-serif"
    }}>
      <div className="tricolor-stripe" />

      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #0F6E56, #085041)',
        padding: '24px 24px 32px', textAlign: 'center'
      }}>
        <div style={{
          width: 48, height: 48, borderRadius: '50%', background: 'rgba(255,255,255,0.2)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 800, fontSize: 24, color: 'white', margin: '0 auto 12px'
        }}>Y</div>
        <h1 style={{ color: '#fff', fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
          Tell us about yourself
        </h1>
        <p style={{ color: '#86efac', fontSize: 13 }}>
          So we can find the right schemes for you 🎯
        </p>
      </div>

      <div style={{ maxWidth: 600, margin: '0 auto', padding: '24px 16px 80px' }}>

        {/* DigiLocker Section */}
        <div style={{
          background: '#fff', borderRadius: 16, padding: '20px',
          border: '1.5px solid #e5e7eb', marginBottom: 24,
          boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
        }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#374151', marginBottom: 4 }}>
            ⚡ Quick Auto-fill via DigiLocker
          </div>
          <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 14, lineHeight: 1.5 }}>
            Fetches your name, age, gender, and state from Aadhaar in 30 seconds. Completely secure — no data stored.
          </p>

          {digiStatus === 'success' ? (
            <div style={{ background: '#E1F5EE', color: '#0F6E56', padding: '10px 14px', borderRadius: 10, fontSize: 13, fontWeight: 600 }}>
              ✅ DigiLocker Connected — Details auto-filled!
            </div>
          ) : digiStatus === 'error' ? (
            <div style={{ background: '#FEF2F2', color: '#991b1b', padding: '10px 14px', borderRadius: 10, fontSize: 13 }}>
              ⚠️ Could not connect to DigiLocker. Please fill details manually below.
            </div>
          ) : (
            <button
              onClick={connectDigiLocker}
              disabled={digiStatus === 'loading'}
              style={{
                width: '100%', padding: '12px', borderRadius: 10, border: '2px solid #185FA5',
                background: '#EFF6FF', color: '#185FA5', fontSize: 14, fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
              }}
            >
              {digiStatus === 'loading' ? (
                <><div className="spinner" style={{ borderTopColor: '#185FA5', borderColor: '#bfdbfe', width: 18, height: 18 }} />Connecting to DigiLocker...</>
              ) : (
                '🔗 Connect DigiLocker — Auto-fill from Aadhaar'
              )}
            </button>
          )}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div style={{ background: '#fff', borderRadius: 16, padding: '24px 20px', border: '1px solid #e5e7eb', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: '#374151', marginBottom: 20 }}>
              Your Profile Details
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              {FIELDS.map(field => (
                <div key={field.key} style={{ gridColumn: ['state', 'district', 'full_name'].includes(field.key) ? '1 / -1' : 'auto' }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>
                    {field.label}
                    {verified.includes(field.key) && (
                      <span style={{ marginLeft: 6, color: '#0F6E56', fontSize: 11 }}>✓ Verified</span>
                    )}
                  </label>
                  {field.type === 'select' ? (
                    <select value={form[field.key]} onChange={e => handleChange(field.key, e.target.value)}
                      style={{ borderColor: verified.includes(field.key) ? '#0F6E56' : undefined }}>
                      {field.options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                    </select>
                  ) : (
                    <input
                      type={field.type} value={form[field.key]}
                      onChange={e => handleChange(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      style={{ borderColor: verified.includes(field.key) ? '#0F6E56' : undefined }}
                    />
                  )}
                </div>
              ))}
            </div>

            {/* Toggle fields */}
            <div style={{ display: 'flex', gap: 12, marginTop: 16, flexWrap: 'wrap' }}>
              {[
                { key: 'is_bpl', label: '🪪 BPL Card Holder' },
                { key: 'has_disability', label: '♿ Has Disability' },
              ].map(item => (
                <label key={item.key} style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  background: form[item.key] ? '#E1F5EE' : '#F9FAFB',
                  border: '1.5px solid ' + (form[item.key] ? '#0F6E56' : '#e5e7eb'),
                  borderRadius: 10, padding: '10px 14px', cursor: 'pointer', flex: '1 1 180px'
                }}>
                  <input
                    type="checkbox" checked={form[item.key]}
                    onChange={e => handleChange(item.key, e.target.checked)}
                    style={{ width: 'auto', padding: 0 }}
                  />
                  <span style={{ fontSize: 13, fontWeight: 500, color: form[item.key] ? '#0F6E56' : '#374151' }}>
                    {item.label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {error && (
            <div style={{ background: '#FEF2F2', color: '#991b1b', borderRadius: 10, padding: '12px 16px', marginTop: 16, fontSize: 13, border: '1px solid #FECACA' }}>
              ⚠️ {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%', marginTop: 20, padding: '15px', borderRadius: 12, border: 'none',
              background: loading ? '#9ca3af' : 'linear-gradient(135deg, #0F6E56, #085041)',
              color: '#fff', fontSize: 16, fontWeight: 700,
              boxShadow: loading ? 'none' : '0 4px 14px rgba(15,110,86,0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
            }}
          >
            {loading ? (
              <><div className="spinner" />Finding your schemes...</>
            ) : '🎯 Find My Schemes →'}
          </button>
        </form>
      </div>
    </div>
  );
}
