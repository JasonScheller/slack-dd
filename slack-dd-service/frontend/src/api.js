const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000';

export async function createJob(data) {
  const res = await fetch(`${API_BASE}/api/jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Failed to create job');
  }
  return res.json();
}

export async function getJob(jobId) {
  const res = await fetch(`${API_BASE}/api/jobs/${jobId}`);
  if (!res.ok) throw new Error('Job not found');
  return res.json();
}

export async function getResults(jobId) {
  const res = await fetch(`${API_BASE}/api/jobs/${jobId}/results`);
  if (!res.ok) throw new Error('Results not available');
  return res.json();
}

export async function listJobs() {
  const res = await fetch(`${API_BASE}/api/jobs`);
  if (!res.ok) throw new Error('Failed to list jobs');
  return res.json();
}

export async function compareJobs(jobIdA, jobIdB) {
  const res = await fetch(`${API_BASE}/api/compare`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ job_id_a: jobIdA, job_id_b: jobIdB }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Compare failed');
  }
  return res.json();
}
