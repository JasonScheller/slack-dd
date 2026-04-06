import React from 'react';

export default function KPICard({ value, label, delta, color }) {
  return (
    <div style={{
      background: '#F8FAFC', borderRadius: 12, padding: '20px 16px',
      textAlign: 'center', border: '1px solid #E2E8F0',
      borderLeft: color ? `4px solid ${color}` : undefined,
    }}>
      <div style={{ fontSize: 32, fontWeight: 800, color: color || '#1B2A4A' }}>{value}</div>
      <div style={{ fontSize: 12, fontWeight: 600, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 4 }}>{label}</div>
      {delta && <div style={{ fontSize: 13, marginTop: 4, fontWeight: 600, color: delta.color || '#94A3B8' }}>{delta.text}</div>}
    </div>
  );
}
