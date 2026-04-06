import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listJobs } from '../api';

export default function JobList() {
  const [jobs, setJobs] = useState([]);
  const [selected, setSelected] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    listJobs().then(setJobs).catch(() => {});
    const timer = setInterval(() => listJobs().then(setJobs).catch(() => {}), 10000);
    return () => clearInterval(timer);
  }, []);

  const toggleSelect = (jobId) => {
    setSelected(prev => prev.includes(jobId) ? prev.filter(id => id !== jobId) : [...prev.slice(-1), jobId]);
  };

  const sc = (s) => s === 'complete' ? { bg: '#D1FAE5', color: '#065F46' } : s === 'failed' ? { bg: '#FEE2E2', color: '#991B1B' } : { bg: '#DBEAFE', color: '#1E40AF' };

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ color: '#1B2A4A', marginBottom: 4 }}>Slack DD Analyses</h1>
          <p style={{ color: '#64748B', fontSize: 14 }}>Community diligence reports for portfolio evaluations</p>
        </div>
        <Link to="/new" style={{ padding: '12px 24px', borderRadius: 12, background: '#2E6BF2', color: 'white', fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>+ New Analysis</Link>
      </div>

      {selected.length === 2 && (
        <div style={{ background: '#EDE9FE', borderRadius: 12, padding: '12px 20px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ color: '#5B21B6', fontWeight: 600, fontSize: 14 }}>2 jobs selected for comparison</span>
          <button onClick={() => navigate(`/compare/${selected[0]}/${selected[1]}`)} style={{ padding: '8px 20px', borderRadius: 8, background: '#7C3AED', color: 'white', fontWeight: 700, border: 'none', cursor: 'pointer', fontSize: 14 }}>Compare</button>
        </div>
      )}

      <div style={{ background: 'white', borderRadius: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.06), 0 4px 12px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead><tr style={{ background: '#1B2A4A', color: 'white' }}>
            <th style={{ padding: '12px 16px', width: 40 }}></th>
            <th style={{ padding: '12px 16px', textAlign: 'left' }}>Company</th>
            <th style={{ padding: '12px 16px' }}>Status</th>
            <th style={{ padding: '12px 16px' }}>Members</th>
            <th style={{ padding: '12px 16px' }}>Messages</th>
            <th style={{ padding: '12px 16px' }}>Created</th>
            <th style={{ padding: '12px 16px' }}></th>
          </tr></thead>
          <tbody>
            {jobs.length === 0 && <tr><td colSpan={7} style={{ padding: 40, textAlign: 'center', color: '#94A3B8' }}>No analyses yet. Click "+ New Analysis" to get started.</td></tr>}
            {jobs.map((job, i) => {
              const c = sc(job.status);
              return (
                <tr key={job.job_id} style={{ background: i % 2 ? '#F8FAFC' : 'white' }}>
                  <td style={{ padding: '10px 16px', textAlign: 'center' }}>{job.status === 'complete' && <input type="checkbox" checked={selected.includes(job.job_id)} onChange={() => toggleSelect(job.job_id)} />}</td>
                  <td style={{ padding: '10px 16px', fontWeight: 600 }}>{job.company_name}</td>
                  <td style={{ padding: '10px 16px', textAlign: 'center' }}><span style={{ padding: '2px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600, background: c.bg, color: c.color }}>{job.status}</span></td>
                  <td style={{ padding: '10px 16px', textAlign: 'center' }}>{job.total_members?.toLocaleString() || '—'}</td>
                  <td style={{ padding: '10px 16px', textAlign: 'center' }}>{job.total_messages?.toLocaleString() || '—'}</td>
                  <td style={{ padding: '10px 16px', textAlign: 'center', fontSize: 13, color: '#64748B' }}>{new Date(job.created_at).toLocaleDateString()}</td>
                  <td style={{ padding: '10px 16px', textAlign: 'center' }}>
                    {job.status === 'complete' ? <Link to={`/jobs/${job.job_id}/results`} style={{ color: '#2E6BF2', fontWeight: 600, fontSize: 13 }}>View</Link>
                    : job.status === 'failed' ? <span style={{ color: '#94A3B8', fontSize: 13 }}>Failed</span>
                    : <Link to={`/jobs/${job.job_id}`} style={{ color: '#2E6BF2', fontWeight: 600, fontSize: 13 }}>Status</Link>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
