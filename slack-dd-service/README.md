# Slack Community DD Analysis Service

An internal tool for running automated due diligence analysis on any company's public Slack community. Paste a Slack workspace URL and credentials, and the service scrapes all public channels, analyzes sentiment, AI traction, community health, competitive landscape, and generates an investment scorecard.

---

## What It Does

- **Scrapes** all public Slack channels (messages, users, channel metadata) from any workspace
- **Analyzes** sentiment trends, monthly engagement (MAU), AI/ML discussion volume, feature request themes, competitor mentions, upgrade/migration issues, churn signals
- **Scores** the community on 6 dimensions: Community Size, Engagement, Sentiment Health, AI Momentum, Competitive Position, Upgrade Reliability
- **Compares** two workspaces head-to-head with auto-detected overlapping time periods
- **Displays** interactive dashboards with charts (sentiment trends, engagement, radar scorecard)

---

## Quick Start

### Prerequisites

- **Python 3.10+** (for the backend)
- **Node.js 18+** and **npm** (for the frontend)
- A Slack account that has joined the target workspace

### 1. Install Backend

```bash
cd backend
pip install -r requirements.txt
```

### 2. Install Frontend

```bash
cd frontend
npm install
```

### 3. Start Both Services

Open two terminal windows:

**Terminal 1 — Backend (API server on port 8000):**
```bash
cd backend
python main.py
```

**Terminal 2 — Frontend (React app on port 3000):**
```bash
cd frontend
npm start
```

### 4. Open the App

Go to **http://localhost:3000** in your browser.

---

## How to Get Slack Credentials

The service needs two credentials from an active Slack browser session: an **xoxc token** and a **d cookie**. These are tied to your personal Slack session and expire when you log out.

### Step-by-Step (Chrome)

1. **Open the target Slack workspace** in Chrome (e.g., `https://datahubspace.slack.com`) and make sure you're logged in.

2. **Open Chrome DevTools**: Press `F12` (or `Cmd+Option+I` on Mac).

3. **Get the `d` cookie:**
   - Click the **Application** tab in DevTools (you may need to click `>>` to find it).
   - In the left sidebar, expand **Cookies** and click the Slack domain (e.g., `https://app.slack.com`).
   - Find the cookie named **`d`** in the table.
   - Double-click the **Value** cell to select it, then copy it (`Cmd+C`).
   - It will start with `xoxd-` followed by a long encoded string.

4. **Get the `xoxc` token:**
   - Click the **Network** tab in DevTools.
   - Reload the Slack page (`Cmd+R`).
   - In the Network tab filter, type `api/` to filter API requests.
   - Click on any request to a Slack API endpoint (e.g., `conversations.list`, `client.boot`, etc.).
   - Click the **Payload** tab (or **Request** tab depending on Chrome version).
   - Look for a field called `token` — its value starts with `xoxc-`.
   - Copy the full token value.

5. **Paste both values** into the "New Analysis" form in the app.

### Important Notes

- These credentials are **temporary** — they expire when your Slack session ends (logging out, clearing cookies, or after some time).
- You must be a **member** of the Slack workspace to scrape it.
- The `xoxc` token + `d` cookie together authenticate as your user — they only have access to public channels you can see.
- **Do not share these credentials** — they grant access to your Slack session.

### Finding the Workspace URL

The app needs the Slack workspace URL in the format `https://WORKSPACE.slack.com`. To find it:
- Look at your browser address bar when viewing the Slack workspace.
- It will be something like `https://app.slack.com/client/T04DQ135W53/...` or `https://datahubspace.slack.com/...`.
- If you see `app.slack.com`, find the actual workspace subdomain by looking at the workspace name in Slack's sidebar, or check the URL you used to join (e.g., a join link like `https://join.slack.com/t/dlthub/...` means the workspace is `dlthub`).

---

## Using the App

### Create an Analysis

1. Click **"+ New Analysis"** from the home page.
2. Fill in:
   - **Company Name**: Display name (e.g., "DataHub", "OpenMetadata")
   - **Slack Workspace URL**: `https://WORKSPACE.slack.com`
   - **xoxc Token**: Paste the token from DevTools
   - **d Cookie**: Paste the cookie from DevTools
   - **Earliest Date**: How far back to scrape (default: Jan 1, 2024)
3. Click **"Start Analysis"**.
4. The scraping typically takes **5–15 minutes** depending on the workspace size. You'll see live progress (channels scraped, messages fetched, current channel).

### View Results

Once complete, you'll see a dashboard with:
- **KPI cards**: Total members, messages, sentiment ratio, AI messages
- **Sentiment trend chart**: Monthly positive/negative signals with ratio overlay
- **Engagement chart**: Monthly active users and message volume
- **AI section**: AI-related message volume, sample AI discussions
- **Feature requests**: Categorized by theme (AI/ML, Integrations, UI/UX, etc.) as % of total
- **Channel breakdown**: Per-channel sentiment and volume
- **Competitor mentions**: How often other companies are discussed
- **Investment scorecard**: Radar chart with 6 scored dimensions
- **Sample quotes**: Notable praise and complaints from the community

### Compare Two Workspaces

1. Run analyses on two different Slack workspaces.
2. On the home page, check the boxes next to two completed jobs.
3. Click **"Compare"**.
4. The comparison automatically detects the overlapping time period and re-runs the analysis for a fair head-to-head. You'll see side-by-side charts for MAU, messages, sentiment, and an overlaid scorecard radar.

---

## Project Structure

```
slack-dd-service/
├── backend/
│   ├── main.py            # FastAPI app — API routes, job management, background workers
│   ├── scraper.py         # Slack API scraper (conversations.list, users.list, conversations.history)
│   ├── analyzer.py        # Analysis engine (sentiment, AI, features, competitors, upgrades)
│   ├── scorer.py          # Investment scorecard scoring functions
│   ├── config.py          # Keyword lists, thresholds, color palette
│   ├── models.py          # Pydantic request/response models
│   ├── requirements.txt   # Python dependencies
│   └── data/              # Auto-created — stores job data as JSON files
│       └── {job_id}/
│           ├── meta.json      # Job status, progress, timestamps
│           ├── raw/           # Scraped Slack data (per-channel JSON files)
│           └── results.json   # Analysis output
└── frontend/
    ├── package.json
    ├── public/index.html
    └── src/
        ├── App.js         # React Router setup
        ├── api.js         # API client (fetch wrappers)
        ├── pages/
        │   ├── JobList.jsx          # Home page — list all analyses, select for comparison
        │   ├── NewAnalysis.jsx      # Form to start a new analysis
        │   ├── JobStatus.jsx        # Live progress view (polls every 3s)
        │   ├── AnalysisResults.jsx  # Full results dashboard
        │   └── CompareView.jsx      # Head-to-head comparison
        └── components/
            ├── KPICard.jsx          # Metric card
            ├── QuoteCard.jsx        # Sample message display
            ├── SentimentChart.jsx   # Sentiment bars + ratio line
            ├── EngagementChart.jsx  # Messages area + users line
            └── ScorecardRadar.jsx   # Radar chart (supports dual overlay)
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/jobs` | Create a new analysis job (validates credentials, starts background scrape) |
| `GET` | `/api/jobs` | List all jobs with summary metadata |
| `GET` | `/api/jobs/{id}` | Get job status and progress |
| `GET` | `/api/jobs/{id}/results` | Get full analysis results (JSON) |
| `POST` | `/api/compare` | Compare two completed jobs head-to-head |

---

## Scorecard Methodology

Each dimension is scored 1–10 based on quantitative thresholds:

| Dimension | Scoring Criteria |
|-----------|-----------------|
| **Community Size** | Total Slack members: >=15K → 9, >=12K → 7, >=8K → 5, >=4K → 3 |
| **Engagement (MAU)** | Avg monthly active users (last 6 months): >=400 → 8, >=200 → 6, >=100 → 4 |
| **Sentiment Health** | Avg positive/negative ratio: >=0.50 → 8, >=0.40 → 6, >=0.30 → 5 |
| **AI Momentum** | AI messages as % of total: >=10% → 8, >=5% → 6, >=2% → 5 |
| **Competitive Position** | Competitor mentions as % of total: <0.1% → 8, <0.5% → 6, <1% → 5 |
| **Upgrade Reliability** | Upgrade issues as % of total messages: <0.5% → 8, <1% → 6, <2% → 4 |

---

## Troubleshooting

**"Invalid credentials" error:**
- Make sure both the xoxc token and d cookie are freshly copied from an active Slack session.
- If you recently logged out of Slack or cleared cookies, you need new credentials.

**"Could not connect to workspace" error:**
- Make sure the workspace URL is correct. Use the format `https://WORKSPACE.slack.com`.
- If you have a join link like `https://join.slack.com/t/dlthub/...`, the workspace URL is `https://dlthub.slack.com`.

**Scraping is slow:**
- This is expected. Slack rate-limits API calls to ~50/minute. A workspace with 50+ channels and thousands of messages takes 5–15 minutes.
- Progress updates every 3 seconds in the UI.

**Frontend won't start (`npm start` fails):**
- Delete `node_modules` and `package-lock.json`, then run `npm install` again.
- Make sure you're using Node.js 18+.

**Backend won't start:**
- Make sure you installed dependencies: `pip install -r requirements.txt`
- The backend requires Python 3.10+.
