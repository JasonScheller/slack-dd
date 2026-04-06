import React from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Legend } from 'recharts';

const LABELS = {
  community_size: 'Community Size', engagement: 'Engagement', sentiment_health: 'Sentiment',
  ai_momentum: 'AI Momentum', competitive_position: 'Competitive', upgrade_reliability: 'Upgrades',
};

export default function ScorecardRadar({ scores, scoresB, labelA, labelB }) {
  const categories = Object.keys(LABELS);
  const data = categories.map(cat => {
    const d = { category: LABELS[cat] };
    d[labelA || 'Score'] = scores?.[cat] || 0;
    if (scoresB) d[labelB || 'Company B'] = scoresB[cat] || 0;
    return d;
  });

  return (
    <ResponsiveContainer width="100%" height={400}>
      <RadarChart data={data}>
        <PolarGrid stroke="#E2E8F0" />
        <PolarAngleAxis dataKey="category" tick={{ fontSize: 11, fill: '#334155' }} />
        <PolarRadiusAxis angle={30} domain={[0, 10]} tick={{ fontSize: 9, fill: '#94A3B8' }} />
        <Radar name={labelA || 'Score'} dataKey={labelA || 'Score'} stroke="#2E6BF2" fill="#2E6BF2" fillOpacity={0.15} strokeWidth={2} />
        {scoresB && <Radar name={labelB || 'Company B'} dataKey={labelB || 'Company B'} stroke="#7C3AED" fill="#7C3AED" fillOpacity={0.15} strokeWidth={2} />}
        <Legend />
      </RadarChart>
    </ResponsiveContainer>
  );
}
