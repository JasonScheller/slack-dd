import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getJob } from '../api';

export default function JobStatus() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let timer;
    const poll = async () => {
      try {
        const data = await getJob(jobId);
        setJob(data);
        if (data.status === 'complete') navigate(`/jobs/${jobId}/results`);
        else if (data.status === 'failed') setError(data.error || 'Job failed');
        else timer = setTimeout(poll, 3000);
      } catch (err) { setError(err.message); }
    };
    poll();
    return () => clearTimeout(timer);
  }, [jobId, navigate]);

  const p = job?.progress || {};
  const pct = p.channels_total > 0 ? Math.round((p.channels_scraped / p.channels_total) * 100) : 0;

  return (
    <div style={{ maxWidth: 600, margin: '0 auto', textAlign: 'center' }}>
      <h1 style={{ color: '#1B2A4A', marginBottom: 8 }}>Analyzing {job?.company_name || '...'}</h1>
      {error ? (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 12, padding: 24, color: '#991B1B', marginTop: 24 }}>
          <h3>Analysis Failed</h3><p>{error}</p>
        </div>
      ) : (
        <div style={{ background: 'white', borderRadius: 16, padding: 32, boxShadow: '0 1px 3px rgba(0,0,0,0.06), 0 4px 12px rgba(0,0,0,0.04)', marginTop: 24 }}>
          <div style={{ fontSize: 18, fontWeight: 600, color: '#2E6BF2', marginBottom: 16, textTransform: 'capitalize' }}>
            {job?.status === 'scraping' ? 'Scraping Slack data...' : job?.status === 'analyzing' ? 'Running analysis...' : 'Processing...'}
          </div>
          <div style={{ background: '#E2E8F0', borderRadius: 999, height: 12, overflow: 'hidden', marginBottom: 16 }}>
            <div style={{ background: job?.status === 'analyzing' ? '#10B981' : '#2E6BF2', height: '100%', borderRadius: 999, width: job?.status === 'analyzing' ? '95%' : `${pct}%`, transition: 'width 0.5s ease' }} />
          </div>
          <div style={{ fontSize: 14, color: '#64748B', lineHeight: 2 }}>
            {p.channels_total > 0 && <div>Channels: {p.channels_scraped} / {p.channels_total}</div>}
            {p.messages_fetched > 0 && <div>Messages fetched: {p.messages_fetched.toLocaleString()}</div>}
            {p.users_fetched > 0 && <div>Users indexed: {p.users_fetched.toLocaleString()}</div>}
            {p.current_channel && <div style={{ fontFamily: 'monospace', fontSize: 13, color: '#94A3B8' }}>Current: #{p.current_channel}</div>}
          </div>
        </div>
      )}
    </div>
  );
}
