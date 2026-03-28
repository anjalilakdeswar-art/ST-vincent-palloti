export default function ConfidenceRing({ percent, size = 72 }) {
  const r = size * 0.38;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (Math.min(percent, 100) / 100) * circumference;
  const color = percent >= 80 ? '#3B6D11' : percent >= 50 ? '#BA7517' : '#A32D2D';
  const bg = percent >= 80 ? '#EAF3DE' : percent >= 50 ? '#FAEEDA' : '#FCEBEB';
  const label = percent >= 80 ? 'High' : percent >= 50 ? 'Medium' : 'Low';

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }} title={`Eligibility: ${percent}% (${label})`}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill={bg} stroke="#e5e7eb" strokeWidth={size * 0.08} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={color} strokeWidth={size * 0.08}
          strokeDasharray={`${circumference - offset} ${offset}`}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 0.6s ease' }}
        />
      </svg>
      <div style={{
        position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
      }}>
        <span style={{ fontSize: size * 0.2, fontWeight: 700, color, lineHeight: 1 }}>{percent}%</span>
        <span style={{ fontSize: size * 0.13, color: '#6b7280', lineHeight: 1.2, marginTop: 1 }}>match</span>
      </div>
    </div>
  );
}
