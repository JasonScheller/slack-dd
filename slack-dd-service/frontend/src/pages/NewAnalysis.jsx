import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createJob } from '../api';

export default function NewAnalysis() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ company_name: '', workspace_url: '', xoxc_token: '', d_cookie: '', oldest_date: '2024-01-01' });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null); setLoading(true);
    try {
      const result = await createJob(form);
      navigate(`/jobs/${result.job_id}`);
    } catch (err) { setError(err.message); setLoading(false); }
  };

  const field = (key, label, type = 'text', placeholder = '') => (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: 'block', fontWeight: 600, fontSize: 14, marginBottom: 4, color: '#334155' }}>{label}</label>
      {type === 'textarea' ? (
        <textarea value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} placeholder={placeholder} rows={3}
          style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 14, fontFamily: 'monospace', resize: 'vertical', boxSizing: 'border-box' }} />
      ) : (
        <input type={type} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} placeholder={placeholder}
          style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 14, boxSizing: 'border-box' }} />
      )}
    </div>
  );

  return (
    <div style={{ maxWidth: 700, margin: '0 auto' }}>
      <h1 style={{ color: '#1B2A4A', marginBottom: 8 }}>New Slack Analysis</h1>
      <p style={{ color: '#64748B', marginBottom: 24 }}>Paste your Slack credentials to start a community DD analysis.</p>
      <form onSubmit={handleSubmit}>
        <div style={{ background: 'white', borderRadius: 16, padding: 32, boxShadow: '0 1px 3px rgba(0,0,0,0.06), 0 4px 12px rgba(0,0,0,0.04)', marginBottom: 24 }}>
          {field('company_name', 'Company Name', 'text', 'e.g. DataHub')}
          {field('workspace_url', 'Slack Workspace URL', 'text', 'e.g. https://datahubspace.slack.com')}
          {field('xoxc_token', 'xoxc Token', 'textarea', 'xoxc-...')}
          {field('d_cookie', 'd Cookie', 'textarea', 'xoxd-...')}
          {field('oldest_date', 'Earliest Date', 'date')}
        </div>
        <div style={{ background: '#EFF6FF', borderRadius: 12, padding: '16px 20px', border: '1px solid #BFDBFE', marginBottom: 24, fontSize: 14, color: '#1E40AF' }}>
          <strong>How to get credentials:</strong>
          <ol style={{ margin: '8px 0 0 20px', lineHeight: 1.8 }}>
            <li>Open the Slack workspace in Chrome and log in</li>
            <li>Press F12 to open DevTools</li>
            <li>Go to <strong>Application</strong> tab &rarr; <strong>Cookies</strong> &rarr; slack.com domain</li>
            <li>Copy the <strong>d</strong> cookie value (starts with <code>xoxd-</code>)</li>
            <li>Go to <strong>Network</strong> tab, reload, find any <code>api/</code> request</li>
            <li>In the request payload, copy the <strong>token</strong> value (starts with <code>xoxc-</code>)</li>
          </ol>
        </div>
        {error && <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8, padding: '12px 16px', marginBottom: 16, color: '#991B1B', fontSize: 14 }}>{error}</div>}
        <button type="submit" disabled={loading} style={{ width: '100%', padding: '14px 24px', borderRadius: 12, background: loading ? '#94A3B8' : '#2E6BF2', color: 'white', fontSize: 16, fontWeight: 700, border: 'none', cursor: loading ? 'wait' : 'pointer' }}>
          {loading ? 'Validating credentials...' : 'Start Analysis'}
        </button>
      </form>
    </div>
  );
}
