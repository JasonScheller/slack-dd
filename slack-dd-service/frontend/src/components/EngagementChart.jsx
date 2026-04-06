import React from 'react';
import { ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function EngagementChart({ monthlyUsers, monthlyMsgs, title }) {
  const months = [...new Set([...Object.keys(monthlyUsers || {}), ...Object.keys(monthlyMsgs || {})])].sort();
  const data = months.map(m => ({ month: m, users: monthlyUsers?.[m] || 0, messages: monthlyMsgs?.[m] || 0 }));

  return (
    <div>
      {title && <h3 style={{ color: '#1B2A4A', marginBottom: 12 }}>{title}</h3>}
      <ResponsiveContainer width="100%" height={350}>
        <ComposedChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94A3B8' }} />
          <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#2E6BF2' }} />
          <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#F59E0B' }} />
          <Tooltip />
          <Legend />
          <Area yAxisId="left" dataKey="messages" fill="#2E6BF2" fillOpacity={0.1} stroke="#2E6BF2" strokeWidth={2} name="Messages" />
          <Line yAxisId="right" dataKey="users" stroke="#F59E0B" strokeWidth={2.5} dot={{ r: 4 }} name="Active Users" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
