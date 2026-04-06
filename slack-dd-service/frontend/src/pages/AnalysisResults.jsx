import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getResults, getJob } from '../api';
import KPICard from '../components/KPICard';
import SentimentChart from '../components/SentimentChart';
import EngagementChart from '../components/EngagementChart';
import ScorecardRadar from '../components/ScorecardRadar';
import QuoteCard from '../components/QuoteCard';

function Section({ title, num, children }) {
  return (
    <div style={{ background: 'white', borderRadius: 16, padding: '32px 40px', marginBottom: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.06), 0 4px 12px rgba(0,0,0,0.04)' }}>
      <h2 style={{ fontSize: 22, fontWeight: 700, color: '#1B2A4A', borderBottom: '3px solid #2E6BF2', paddingBottom: 10, marginBottom: 20 }}>
        <span style={{ color: '#2E6BF2', fontWeight: 800 }}>{num}</span> — {title}
      </h2>
      {children}
    </div>
  );
}

export default function AnalysisResults() {
  const { jobId } = useParams();
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getResults(jobId).then(setResults).catch(err => setError(err.message));
  }, [jobId]);

  if (error) return <div style={{ color: '#EF4444', padding: 40, textAlign: 'center' }}>{error}</div>;
  if (!results) return <div style={{ padding: 40, textAlign: 'center', color: '#94A3B8' }}>Loading results...</div>;

  const sc = results.scorecard || {};
  const scores = sc.scores || {};
  const meta = sc.metadata || {};
  const months = Object.keys(results.monthly_sent || {}).sort();
  const totalAI = Object.values(results.ai_monthly || {}).reduce((sum, m) => sum + (m.total || 0), 0);
  const featuresSorted = Object.entries(results.feature_themes || {}).sort((a, b) => b[1] - a[1]);
  const ftTotal = featuresSorted.reduce((s, [, v]) => s + v, 0) || 1;
  const channelsSorted = Object.entries(results.channel_sent || {}).sort((a, b) => b[1].total - a[1].total).slice(0, 10);
  const compSorted = Object.entries(results.competitor_counts || {}).sort((a, b) => b[1] - a[1]);

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto' }}>
      <div style={{ background: 'linear-gradient(135deg, #1B2A4A, #0F172A)', color: 'white', borderRadius: 16, padding: '32px 40px', marginBottom: 24 }}>
        <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 4 }}>{results.label}</h1>
        <p style={{ opacity: 0.7, fontSize: 14 }}>{results.total_users?.toLocaleString()} users | {results.total_msgs?.toLocaleString()} messages | {months.length} months</p>
        <Link to="/" style={{ color: '#93C5FD', fontSize: 13 }}>Back to all jobs</Link>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        <KPICard value={results.total_members?.toLocaleString()} label="Community Members" />
        <KPICard value={results.total_msgs?.toLocaleString()} label="Messages Analyzed" />
        <KPICard value={meta.avg_sentiment_ratio?.toFixed(2)} label="Avg Sentiment Ratio" />
        <KPICard value={totalAI} label="AI-Related Messages" />
      </div>

      <Section title="Sentiment Trend" num="01">
        <SentimentChart monthlySent={results.monthly_sent} />
      </Section>

      <Section title="Community Engagement" num="02">
        <EngagementChart monthlyUsers={results.monthly_users} monthlyMsgs={results.monthly_msgs} />
      </Section>

      <Section title="AI & Agent Discussion" num="03">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          <KPICard value={totalAI} label="AI Messages" color="#6366F1" />
          <KPICard value={`${meta.ai_pct}%`} label="AI % of Total" color="#6366F1" />
        </div>
        {results.ai_messages?.slice(0, 8).map((m, i) => (
          <QuoteCard key={i} text={m.text?.slice(0, 250)} user={m.user} channel={m.channel} date={m.date} />
        ))}
      </Section>

      <Section title="Feature Request Themes" num="04">
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead><tr style={{ background: '#1B2A4A', color: 'white' }}>
            <th style={{ padding: '10px 16px', textAlign: 'left' }}>Theme</th>
            <th style={{ padding: '10px 16px', textAlign: 'left' }}>Count</th>
            <th style={{ padding: '10px 16px', textAlign: 'left' }}>% of Total</th>
          </tr></thead>
          <tbody>
            {featuresSorted.map(([theme, count], i) => (
              <tr key={theme} style={{ background: i % 2 ? '#F8FAFC' : 'white' }}>
                <td style={{ padding: '10px 16px' }}>{theme}</td>
                <td style={{ padding: '10px 16px' }}>{count}</td>
                <td style={{ padding: '10px 16px' }}>{(count / ftTotal * 100).toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Channel Breakdown" num="05">
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead><tr style={{ background: '#1B2A4A', color: 'white' }}>
            <th style={{ padding: '10px 16px', textAlign: 'left' }}>Channel</th>
            <th style={{ padding: '10px 16px' }}>Messages</th>
            <th style={{ padding: '10px 16px' }}>Positive</th>
            <th style={{ padding: '10px 16px' }}>Negative</th>
            <th style={{ padding: '10px 16px' }}>Ratio</th>
          </tr></thead>
          <tbody>
            {channelsSorted.map(([ch, s], i) => (
              <tr key={ch} style={{ background: i % 2 ? '#F8FAFC' : 'white' }}>
                <td style={{ padding: '10px 16px', fontWeight: 600 }}>#{ch}</td>
                <td style={{ padding: '10px 16px', textAlign: 'center' }}>{s.total}</td>
                <td style={{ padding: '10px 16px', textAlign: 'center', color: '#10B981' }}>{s.pos}</td>
                <td style={{ padding: '10px 16px', textAlign: 'center', color: '#EF4444' }}>{s.neg}</td>
                <td style={{ padding: '10px 16px', textAlign: 'center', fontWeight: 600 }}>{(s.pos / Math.max(s.neg, 1)).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Competitor Mentions" num="06">
        {compSorted.length > 0 ? (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead><tr style={{ background: '#1B2A4A', color: 'white' }}>
              <th style={{ padding: '10px 16px', textAlign: 'left' }}>Competitor</th>
              <th style={{ padding: '10px 16px' }}>Mentions</th>
            </tr></thead>
            <tbody>
              {compSorted.map(([name, count], i) => (
                <tr key={name} style={{ background: i % 2 ? '#F8FAFC' : 'white' }}>
                  <td style={{ padding: '10px 16px', fontWeight: 600 }}>{name}</td>
                  <td style={{ padding: '10px 16px', textAlign: 'center' }}>{count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p style={{ color: '#94A3B8' }}>No competitor mentions detected.</p>}
      </Section>

      <Section title="Investment Scorecard" num="07">
        <ScorecardRadar scores={scores} labelA={results.label} />
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, marginTop: 16 }}>
          <thead><tr style={{ background: '#1B2A4A', color: 'white' }}>
            <th style={{ padding: '10px 16px', textAlign: 'left' }}>Dimension</th>
            <th style={{ padding: '10px 16px' }}>Score</th>
            <th style={{ padding: '10px 16px', textAlign: 'left' }}>Evidence</th>
          </tr></thead>
          <tbody>
            {Object.entries(scores).map(([key, score], i) => (
              <tr key={key} style={{ background: i % 2 ? '#F8FAFC' : 'white' }}>
                <td style={{ padding: '10px 16px', fontWeight: 600, textTransform: 'capitalize' }}>{key.replace(/_/g, ' ')}</td>
                <td style={{ padding: '10px 16px', textAlign: 'center' }}>
                  <span style={{ padding: '2px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600, background: score >= 7 ? '#D1FAE5' : score >= 5 ? '#FEF3C7' : '#FEE2E2', color: score >= 7 ? '#065F46' : score >= 5 ? '#92400E' : '#991B1B' }}>{score}/10</span>
                </td>
                <td style={{ padding: '10px 16px', fontSize: 13, color: '#64748B' }}>
                  {key === 'community_size' && `${results.total_members?.toLocaleString()} members`}
                  {key === 'engagement' && `${meta.avg_mau} avg MAU`}
                  {key === 'sentiment_health' && `${meta.avg_sentiment_ratio} avg ratio`}
                  {key === 'ai_momentum' && `${meta.ai_pct}% AI messages`}
                  {key === 'upgrade_reliability' && `${meta.upgrade_pct}% upgrade issues`}
                  {key === 'competitive_position' && `${meta.total_competitor_mentions} competitor mentions`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Notable Praise" num="08">
        {results.praise_messages?.slice(0, 6).map((m, i) => (
          <QuoteCard key={i} text={m.text?.slice(0, 250)} user={m.user} channel={m.channel} date={m.date} />
        ))}
      </Section>

      <Section title="Notable Complaints" num="09">
        {results.complaint_messages?.slice(0, 6).map((m, i) => (
          <QuoteCard key={i} text={m.text?.slice(0, 250)} user={m.user} channel={m.channel} date={m.date} />
        ))}
      </Section>
    </div>
  );
}
