import React from 'react';

export default function QuoteCard({ text, user, channel, date }) {
  return (
    <div style={{
      background: '#F8FAFC', borderLeft: '3px solid #94A3B8', padding: '12px 16px',
      margin: '8px 0', borderRadius: '0 8px 8px 0', fontStyle: 'italic', fontSize: 13.5,
    }}>
      {text}
      <div style={{ fontStyle: 'normal', fontWeight: 600, color: '#94A3B8', fontSize: 12, marginTop: 6 }}>
        — {user}, #{channel}, {date}
      </div>
    </div>
  );
}
