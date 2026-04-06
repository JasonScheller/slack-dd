"""Shared configuration: keyword lists, thresholds, color palette."""

POSITIVE_WORDS = [
    'love', 'great', 'awesome', 'amazing', 'excellent', 'fantastic',
    'wonderful', 'perfect', 'thanks', 'thank you', 'helpful', 'appreciate',
    'impressive', 'excited', 'brilliant', 'solved', 'works', 'working',
    'fixed', 'resolved', 'happy', 'best', 'kudos', 'superb', 'well done',
    'nice', 'good job', 'incredible',
]

NEGATIVE_WORDS = [
    'bug', 'broken', 'issue', 'error', 'fail', 'failed', 'failure', 'crash',
    'problem', 'frustrated', 'frustrating', 'annoying', 'terrible', 'horrible',
    'worst', 'hate', 'sucks', 'disappointed', 'disappointing', 'regression',
    'blocker', 'blocking', 'stuck', 'unusable', 'slow', 'unresponsive',
    'down', 'outage', 'not working', 'doesnt work', "doesn't work",
    'cant', "can't",
]

AI_KEYWORDS = [
    'ai', 'artificial intelligence', 'machine learning', 'ml', 'llm', 'gpt',
    'openai', 'copilot', 'chatgpt', 'claude', 'automation',
    'auto-classification', 'auto classification', 'ai-powered', 'ai powered',
    'intelligent', 'smart suggestion', 'ai feature', 'ai tool',
    'mcp server', 'mcp-server', 'agent', 'semantic search',
]

THEME_KEYWORDS = {
    'AI / ML': ['ai', 'ml', 'classification', 'auto', 'intelligent', 'agent', 'llm'],
    'Integrations': ['integration', 'connector', 'source', 'sink'],
    'UI / UX': ['ui', 'ux', 'interface', 'frontend', 'dashboard'],
    'API / SDK': ['api', 'sdk', 'rest', 'graphql'],
    'Documentation': ['doc', 'documentation', 'guide'],
    'Search': ['search', 'discovery', 'find'],
    'Lineage': ['lineage', 'upstream', 'downstream'],
    'Governance': ['governance', 'compliance', 'policy', 'glossary'],
    'Permissions': ['permission', 'rbac', 'access control', 'role'],
    'Performance': ['performance', 'slow', 'speed', 'scale'],
}

DEFAULT_COMPETITORS = {
    'datahub': 'DataHub', 'data hub': 'DataHub',
    'openmetadata': 'OpenMetadata', 'open metadata': 'OpenMetadata',
    'atlan': 'Atlan', 'collibra': 'Collibra', 'alation': 'Alation',
    'amundsen': 'Amundsen', 'select star': 'Select Star',
    'metaphor': 'Metaphor', 'castor': 'Castor', 'secoda': 'Secoda',
    'marquez': 'Marquez',
}

CHURN_KEYWORDS = [
    'switching to', 'moving to', 'migrating away', 'alternative to',
    'replaced', 'instead of', 'gave up', 'giving up',
]

# Channels to auto-skip (bot/notification channels common across workspaces)
BOT_CHANNEL_PATTERNS = [
    'github-activities', 'demo-slack-notifications', 'sandbox-slack-notifications',
    'slack-app-demo', 'om-change-events',
]

# Introduction channel name patterns
INTRO_CHANNEL_PATTERNS = ['introductions', 'introduce-yourself']
FEATURE_CHANNEL_PATTERNS = ['feature-requests', 'feature_requests']

# Chart colors
COLORS = {
    'primary': '#1B2A4A',
    'accent': '#2E6BF2',
    'positive': '#10B981',
    'negative': '#EF4444',
    'warn': '#F59E0B',
    'light_bg': '#F8FAFC',
    'grid': '#E2E8F0',
    'text': '#334155',
    'muted': '#94A3B8',
    'ai1': '#6366F1',
    'ai2': '#8B5CF6',
    'company_a': '#2E6BF2',
    'company_b': '#7C3AED',
}
