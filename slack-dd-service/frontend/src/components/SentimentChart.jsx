import React from 'react';
import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';

export default function SentimentChart({ monthlySent, title }) {
  const months = Object.keys(monthlySent).sort();
  const data = months.map(m => {
    const s = monthlySent[m];
    return { month: m, positive: s.pos, negative: s.neg, ratio: s.neg > 0 ? +(s.pos / s.neg).toFixed(3) : s.pos > 0 ? 2.0 : 0 };
  });

  return (
    <div>
      {title && <h3 style={{ color: '#1B2A4A', marginBottom: 12 }}>{title}</h3>}
      <ResponsiveContainer width="100%" height={350}>
        <ComposedChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94A3B8' }} />
          <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#94A3B8' }} />
          <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#2E6BF2' }} />
          <Tooltip />
          <Legend />
          <Bar yAxisId="left" dataKey="positive" fill="#10B981" opacity={0.8} name="Positive" />
          <Bar yAxisId="left" dataKey="negative" fill="#EF4444" opacity={0.8} name="Negative" />
          <Line yAxisId="right" dataKey="ratio" stroke="#2E6BF2" strokeWidth={2.5} dot={{ r: 4 }} name="Ratio" />
          <ReferenceLine yAxisId="right" y={0.4} stroke="#94A3B8" strokeDasharray="4 4" label="Healthy" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
