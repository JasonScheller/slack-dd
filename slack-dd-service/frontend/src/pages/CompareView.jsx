import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { compareJobs } from '../api';
import KPICard from '../components/KPICard';
import ScorecardRadar from '../components/ScorecardRadar';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const C_A = '#2E6BF2', C_B = '#7C3AED';

function Section({ title, num, children }) {
  return (
    <div style={{ background: 'white', borderRadius: 16, padding: '32px 40px', marginBottom: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.06), 0 4px 12px rgba(0,0,0,0.04)' }}>
      <h2 style={{ fontSize: 22, fontWeight: 700, color: '#1B2A4A', borderBottom: '3px solid', borderImage: `linear-gradient(to right, ${C_A}, ${C_B}) 1`, paddingBottom: 10, marginBottom: 20 }}>
        <span style={{ fontWeight: 800 }}>{num}</span> — {title}
      </h2>
      {children}
    </div>
  );
}

function AdvTag({ aVal, bVal, higher = true, lA, lB }) {
  const tie = aVal === bVal;
  const aWins = higher ? aVal > bVal : aVal < bVal;
  if (tie) return <span style={{ padding: '2px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600, background: '#FEF3C7', color: '#92400E' }}>Tie</span>;
  return <span style={{ padding: '2px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600, background: aWins ? '#DBEAFE' : '#EDE9FE', color: aWins ? C_A : C_B }}>{aWins ? lA : lB}</span>;
}

export default function CompareView() {
  const { idA, idB } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => { compareJobs(idA, idB).then(setData).catch(err => setError(err.message)); }, [idA, idB]);

  if (error) return <div style={{ color: '#EF4444', padding: 40, textAlign: 'center' }}>{error}</div>;
  if (!data) return <div style={{ padding: 40, textAlign: 'center', color: '#94A3B8' }}>Computing comparison...</div>;

  const { company_a: a, company_b: b, summary: s, monthly, scorecard_a: scA, scorecard_b: scB } = data;

  const rows = [
    ['Total Members', s.a_total_members, s.b_total_members, true],
    ['Avg MAU', s.a_avg_mau, s.b_avg_mau, true],
    ['Avg Monthly Messages', s.a_avg_msgs, s.b_avg_msgs, true],
    ['AI-Related Messages', s.a_total_ai, s.b_total_ai, true],
    ['Upgrade Issues', s.a_total_upgrades, s.b_total_upgrades, false],
  ];

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto' }}>
      <div style={{ background: `linear-gradient(135deg, ${C_A}, ${C_B})`, color: 'white', borderRadius: 16, padding: '32px 40px', marginBottom: 24 }}>
        <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 4 }}>{a} vs {b}</h1>
        <p style={{ opacity: 0.7, fontSize: 14 }}>Comparison period: {data.overlap_months?.join(', ')} | <Link to="/" style={{ color: '#C7D2FE' }}>Back</Link></p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        <KPICard value={s.a_total_members?.toLocaleString()} label={`${a} Members`} color={C_A} />
        <KPICard value={s.b_total_members?.toLocaleString()} label={`${b} Members`} color={C_B} />
        <KPICard value={s.a_avg_mau} label={`${a} Avg MAU`} color={C_A} />
        <KPICard value={s.b_avg_mau} label={`${b} Avg MAU`} color={C_B} />
      </div>

      <Section title="Executive Comparison" num="01">
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead><tr style={{ background: '#1B2A4A', color: 'white' }}>
            <th style={{ padding: '10px 16px', textAlign: 'left' }}>Metric</th>
            <th style={{ padding: '10px 16px', background: C_A }}>{a}</th>
            <th style={{ padding: '10px 16px', background: C_B }}>{b}</th>
            <th style={{ padding: '10px 16px' }}>Advantage</th>
          </tr></thead>
          <tbody>
            {rows.map(([label, aV, bV, higher], i) => (
              <tr key={label} style={{ background: i % 2 ? '#F8FAFC' : 'white' }}>
                <td style={{ padding: '10px 16px', fontWeight: 600 }}>{label}</td>
                <td style={{ padding: '10px 16px', textAlign: 'center' }}>{typeof aV === 'number' ? aV.toLocaleString() : aV}</td>
                <td style={{ padding: '10px 16px', textAlign: 'center' }}>{typeof bV === 'number' ? bV.toLocaleString() : bV}</td>
                <td style={{ padding: '10px 16px', textAlign: 'center' }}><AdvTag aVal={aV} bVal={bV} higher={higher} lA={a} lB={b} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Monthly Activity" num="02">
        {[{ key: 'mau', label: 'Monthly Active Users' }, { key: 'msgs', label: 'Monthly Messages' }, { key: 'ratio', label: 'Sentiment Ratio' }].map(({ key, label }) => (
          <div key={key} style={{ marginBottom: 32 }}>
            <h3 style={{ color: '#1B2A4A', marginBottom: 12 }}>{label}</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey={`a_${key}`} fill={C_A} name={a} opacity={0.85} />
                <Bar dataKey={`b_${key}`} fill={C_B} name={b} opacity={0.85} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ))}
      </Section>

      <Section title="Investment Scorecard" num="03">
        <ScorecardRadar scores={scA?.scores} scoresB={scB?.scores} labelA={a} labelB={b} />
      </Section>
    </div>
  );
}
