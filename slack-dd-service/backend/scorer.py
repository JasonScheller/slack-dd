"""Investment scorecard scoring functions."""

import numpy as np


def score_community(members: int) -> int:
    if members >= 15000: return 9
    if members >= 12000: return 7
    if members >= 8000: return 5
    if members >= 4000: return 3
    return 2


def score_engagement(avg_mau: float) -> int:
    if avg_mau >= 400: return 8
    if avg_mau >= 200: return 6
    if avg_mau >= 100: return 4
    if avg_mau >= 50: return 3
    return 2


def score_sentiment(avg_ratio: float) -> int:
    if avg_ratio >= 0.50: return 8
    if avg_ratio >= 0.40: return 6
    if avg_ratio >= 0.30: return 5
    if avg_ratio >= 0.20: return 3
    return 2


def score_upgrade_reliability(upgrade_issues: int, total_msgs: int) -> int:
    if total_msgs == 0:
        return 5
    ratio = upgrade_issues / total_msgs * 100
    if ratio < 0.5: return 8
    if ratio < 1.0: return 6
    if ratio < 2.0: return 4
    return 3


def score_ai_momentum(ai_msgs: int, total_msgs: int) -> int:
    """Score AI momentum based on % of messages that are AI-related."""
    if total_msgs == 0:
        return 3
    pct = ai_msgs / total_msgs * 100
    if pct >= 10: return 8
    if pct >= 5: return 6
    if pct >= 2: return 5
    if pct >= 1: return 4
    return 3


def score_competitive_position(competitor_mentions: int, total_msgs: int) -> int:
    """Lower competitor mentions = more dominant position (people don't need alternatives)."""
    if total_msgs == 0:
        return 5
    pct = competitor_mentions / total_msgs * 100
    if pct < 0.1: return 8
    if pct < 0.5: return 6
    if pct < 1.0: return 5
    return 4


def compute_scorecard(analysis: dict) -> dict:
    """Compute full scorecard from analysis results. Returns scores dict + metadata."""
    total_msgs = analysis.get('total_msgs', 0)
    months = sorted(analysis.get('monthly_users', {}).keys())
    recent_months = months[-6:] if len(months) >= 6 else months

    avg_mau = np.mean([analysis['monthly_users'].get(m, 0) for m in recent_months]) if recent_months else 0

    def safe_ratio(pos, neg):
        return pos / max(neg, 1)

    monthly_ratios = []
    for m in recent_months:
        s = analysis.get('monthly_sent', {}).get(m, {})
        monthly_ratios.append(safe_ratio(s.get('pos', 0), s.get('neg', 1)))
    avg_ratio = np.mean(monthly_ratios) if monthly_ratios else 0

    total_ai = sum(analysis.get('ai_monthly', {}).get(m, {}).get('total', 0) for m in months)
    total_upgrade = sum(analysis.get('upgrade_monthly', {}).get(m, 0) for m in months)
    total_competitor = sum(analysis.get('competitor_counts', {}).values())

    scores = {
        'community_size': score_community(analysis.get('total_members', 0)),
        'engagement': score_engagement(avg_mau),
        'sentiment_health': score_sentiment(avg_ratio),
        'ai_momentum': score_ai_momentum(total_ai, total_msgs),
        'competitive_position': score_competitive_position(total_competitor, total_msgs),
        'upgrade_reliability': score_upgrade_reliability(total_upgrade, total_msgs),
    }

    metadata = {
        'total_members': analysis.get('total_members', 0),
        'avg_mau': round(avg_mau, 1),
        'avg_sentiment_ratio': round(avg_ratio, 3),
        'total_ai_msgs': total_ai,
        'total_upgrade_issues': total_upgrade,
        'total_competitor_mentions': total_competitor,
        'ai_pct': round(total_ai / max(total_msgs, 1) * 100, 2),
        'upgrade_pct': round(total_upgrade / max(total_msgs, 1) * 100, 2),
    }

    return {'scores': scores, 'metadata': metadata}


SCORECARD_CATEGORIES = [
    'community_size', 'engagement', 'sentiment_health',
    'ai_momentum', 'competitive_position', 'upgrade_reliability',
]

SCORECARD_LABELS = {
    'community_size': 'Community Size',
    'engagement': 'Engagement (MAU)',
    'sentiment_health': 'Sentiment Health',
    'ai_momentum': 'AI Momentum',
    'competitive_position': 'Competitive Position',
    'upgrade_reliability': 'Upgrade Reliability',
}
