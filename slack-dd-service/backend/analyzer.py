"""Analysis engine: processes scraped Slack data into structured metrics."""

import json
import os
import re
from datetime import datetime
from collections import defaultdict, Counter
from typing import Optional

from config import (
    POSITIVE_WORDS, NEGATIVE_WORDS, AI_KEYWORDS, THEME_KEYWORDS,
    CHURN_KEYWORDS, BOT_CHANNEL_PATTERNS, INTRO_CHANNEL_PATTERNS,
    FEATURE_CHANNEL_PATTERNS, DEFAULT_COMPETITORS,
)


def _safe_ratio(pos, neg):
    return pos / max(neg, 1)


def _detect_upgrade_keywords():
    """Generate upgrade keywords dynamically: version patterns + migration terms."""
    kws = ['upgrade', 'upgrading', 'migrat']
    for major in range(4):
        for minor in range(20):
            kws.append(f'v{major}.{minor}')
            kws.append(f'{major}.{minor}.')
    return kws


def analyze_slack(
    slack_dir: str,
    company_name: str,
    competitor_dict: Optional[dict] = None,
    month_filter: Optional[list] = None,
) -> dict:
    """
    Run full analysis on a scraped Slack directory.

    Args:
        slack_dir: Path to scraped data directory
        company_name: Display name for the company
        competitor_dict: {keyword: CompanyName} for competitor detection.
            If None, uses DEFAULT_COMPETITORS minus the company itself.
        month_filter: If set, only include messages from these months (YYYY-MM)

    Returns:
        Comprehensive analysis dict with all metrics and sample messages.
    """
    with open(os.path.join(slack_dir, '_users.json')) as f:
        users = json.load(f)
    with open(os.path.join(slack_dir, '_channels.json')) as f:
        channels_meta = json.load(f)

    def get_user(uid):
        return users.get(uid, uid)

    total_members = max((ch.get('num_members', 0) for ch in channels_meta), default=0)

    # Build competitor dict: exclude the company itself
    if competitor_dict is None:
        competitor_dict = {
            kw: name for kw, name in DEFAULT_COMPETITORS.items()
            if company_name.lower() not in name.lower()
        }

    # Auto-detect skip channels
    skip_channels = set()
    for ch in channels_meta:
        name = ch.get('name', '')
        if any(pat in name for pat in BOT_CHANNEL_PATTERNS):
            skip_channels.add(name)

    upgrade_keywords = _detect_upgrade_keywords()

    # Accumulators
    monthly_sent = defaultdict(lambda: {'pos': 0, 'neg': 0, 'total': 0})
    monthly_users_set = defaultdict(set)
    monthly_msg_count = defaultdict(int)
    monthly_intros = defaultdict(int)
    monthly_joins = defaultdict(set)
    channel_sent = defaultdict(lambda: {'pos': 0, 'neg': 0, 'total': 0})
    ai_monthly = defaultdict(lambda: {'pos': 0, 'neg': 0, 'total': 0})
    upgrade_monthly = defaultdict(int)
    feature_themes = Counter()
    competitor_counts = Counter()
    total_msgs = 0

    ai_messages = []
    praise_messages = []
    complaint_messages = []
    churn_signals = []
    upgrade_issues = []

    for fname in sorted(os.listdir(slack_dir)):
        if fname.startswith('_') or not fname.endswith('.json'):
            continue
        channel = fname.replace('.json', '')
        if channel in skip_channels:
            continue

        with open(os.path.join(slack_dir, fname)) as f:
            data = json.load(f)
        if not isinstance(data, dict) or 'messages' not in data:
            continue

        is_intro = any(pat in channel for pat in INTRO_CHANNEL_PATTERNS)
        is_feat = any(pat in channel for pat in FEATURE_CHANNEL_PATTERNS)

        for msg in data['messages']:
            ts = float(msg.get('ts', 0))
            if ts == 0:
                continue
            dt = datetime.fromtimestamp(ts)
            month = dt.strftime('%Y-%m')

            if month_filter and month not in month_filter:
                continue

            # Track joins separately
            subtype = msg.get('subtype', '')
            if subtype == 'channel_join' or 'has joined the channel' in msg.get('text', ''):
                uid = msg.get('user', '')
                if uid:
                    monthly_joins[month].add(uid)
                continue

            text = msg.get('text', '').lower()
            uid = msg.get('user', '')
            user = get_user(uid)
            total_msgs += 1

            pos = sum(1 for w in POSITIVE_WORDS if w in text)
            neg = sum(1 for w in NEGATIVE_WORDS if w in text)

            monthly_sent[month]['pos'] += pos
            monthly_sent[month]['neg'] += neg
            monthly_sent[month]['total'] += 1
            channel_sent[channel]['pos'] += pos
            channel_sent[channel]['neg'] += neg
            channel_sent[channel]['total'] += 1

            if uid:
                monthly_users_set[month].add(uid)
                monthly_msg_count[month] += 1

            # Introductions (real posts only, not joins)
            if is_intro and len(msg.get('text', '').strip()) > 30:
                monthly_intros[month] += 1

            # AI
            if any(kw in text for kw in AI_KEYWORDS):
                ai_monthly[month]['total'] += 1
                ai_monthly[month]['pos'] += pos
                ai_monthly[month]['neg'] += neg
                ai_messages.append({
                    'date': dt.strftime('%Y-%m-%d'), 'month': month,
                    'channel': channel, 'user': user,
                    'text': msg.get('text', '')[:400], 'pos': pos, 'neg': neg,
                })

            # Feature request themes
            if is_feat:
                for theme, kws in THEME_KEYWORDS.items():
                    if any(kw in text for kw in kws):
                        feature_themes[theme] += 1

            # Upgrade issues
            if any(kw in text for kw in upgrade_keywords):
                if any(kw in text for kw in ['error', 'issue', 'problem', 'fail', 'broken', 'bug', 'crash']):
                    upgrade_monthly[month] += 1
                    upgrade_issues.append({
                        'date': dt.strftime('%Y-%m-%d'), 'channel': channel,
                        'user': user, 'text': msg.get('text', '')[:400],
                    })

            # Competitors
            for kw, name in competitor_dict.items():
                if kw in text:
                    competitor_counts[name] += 1

            # Praise
            if pos >= 2 or any(p in text for p in ['love this', 'game changer', 'life saver', 'super helpful', 'really appreciate']):
                praise_messages.append({
                    'date': dt.strftime('%Y-%m-%d'), 'channel': channel,
                    'user': user, 'text': msg.get('text', '')[:400],
                })

            # Complaints
            if neg >= 2 or any(p in text for p in ['giving up', 'moving to', 'switching to', 'alternative', 'deal breaker']):
                complaint_messages.append({
                    'date': dt.strftime('%Y-%m-%d'), 'channel': channel,
                    'user': user, 'text': msg.get('text', '')[:400],
                })

            # Churn signals
            if any(kw in text for kw in CHURN_KEYWORDS):
                churn_signals.append({
                    'date': dt.strftime('%Y-%m-%d'), 'channel': channel,
                    'user': user, 'text': msg.get('text', '')[:400],
                })

    return {
        'label': company_name,
        'total_members': total_members,
        'total_users': len(users),
        'total_msgs': total_msgs,
        'channels_meta': channels_meta,
        'monthly_sent': {m: dict(v) for m, v in monthly_sent.items()},
        'monthly_users': {m: len(s) for m, s in monthly_users_set.items()},
        'monthly_msgs': dict(monthly_msg_count),
        'monthly_intros': dict(monthly_intros),
        'monthly_joins': {m: len(s) for m, s in monthly_joins.items()},
        'channel_sent': {ch: dict(v) for ch, v in channel_sent.items()},
        'ai_monthly': {m: dict(v) for m, v in ai_monthly.items()},
        'ai_messages': sorted(ai_messages, key=lambda x: x['date'], reverse=True)[:100],
        'upgrade_monthly': dict(upgrade_monthly),
        'upgrade_issues': sorted(upgrade_issues, key=lambda x: x['date'], reverse=True)[:50],
        'feature_themes': dict(feature_themes),
        'competitor_counts': dict(competitor_counts),
        'praise_messages': sorted(praise_messages, key=lambda x: x['date'], reverse=True)[:50],
        'complaint_messages': sorted(complaint_messages, key=lambda x: x['date'], reverse=True)[:50],
        'churn_signals': sorted(churn_signals, key=lambda x: x['date'], reverse=True)[:30],
    }
