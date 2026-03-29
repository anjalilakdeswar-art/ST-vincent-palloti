import { useState, useEffect } from 'react';
import api from '../utils/api';

export default function RAGStatusBadge() {
  const [status, setStatus] = useState(null);

  useEffect(() => {
    // Poll the status every 3 seconds until it is initialized
    const checkStatus = () => {
      api.get('/rag/status')
        .then(res => {
          setStatus(res.data);
          if (res.data && !res.data.isInitialized) {
            setTimeout(checkStatus, 3000);
          }
        })
        .catch(() => {});
    };
    checkStatus();
  }, []);

  if (!status) return null;

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 5,
      padding: '3px 10px', borderRadius: 20,
      background: status.isInitialized ? '#EAF3DE' : '#FAEEDA',
      border: `1px solid ${status.isInitialized ? '#97C459' : '#EF9F27'}`
    }}>
      <div style={{
        width: 6, height: 6, borderRadius: '50%',
        background: status.isInitialized ? '#3B6D11' : '#BA7517',
        animation: status.isInitializing ? 'pulse 1s infinite' : 'none'
      }} />
      <span style={{
        fontSize: 10, fontWeight: 500,
        color: status.isInitialized ? '#3B6D11' : '#854F0B'
      }}>
        {status.isInitialized
          ? `RAG • ${status.totalSchemes} schemes indexed`
          : status.isInitializing
          ? 'RAG indexing...'
          : 'RAG offline'}
      </span>
    </div>
  );
}
