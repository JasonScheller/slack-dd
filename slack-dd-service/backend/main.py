"""FastAPI application: Slack Community DD Analysis Service."""

import json
import os
import threading
import uuid
from datetime import datetime
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from models import (
    CreateJobRequest, CompareRequest, JobMeta, JobStatus, JobProgress, JobSummary,
)
from scraper import scrape_workspace, validate_credentials
from analyzer import analyze_slack
from scorer import compute_scorecard

app = FastAPI(title="Slack DD Analysis Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_DIR = Path(__file__).parent / "data"
DATA_DIR.mkdir(exist_ok=True)


def _job_dir(job_id: str) -> Path:
    return DATA_DIR / job_id


def _load_meta(job_id: str) -> JobMeta:
    meta_path = _job_dir(job_id) / "meta.json"
    if not meta_path.exists():
        raise HTTPException(status_code=404, detail=f"Job {job_id} not found")
    with open(meta_path) as f:
        return JobMeta(**json.load(f))


def _save_meta(meta: JobMeta):
    meta_path = _job_dir(meta.job_id) / "meta.json"
    with open(meta_path, 'w') as f:
        json.dump(meta.model_dump(), f, indent=2)


def _run_job(job_id: str, req: CreateJobRequest):
    """Background worker: scrape → analyze → save results."""
    meta = _load_meta(job_id)

    try:
        # Phase 1: Scrape
        meta.status = JobStatus.SCRAPING
        _save_meta(meta)

        raw_dir = str(_job_dir(job_id) / "raw")

        # Convert oldest_date to unix timestamp
        oldest_dt = datetime.strptime(req.oldest_date or "2024-01-01", "%Y-%m-%d")
        oldest_ts = str(int(oldest_dt.timestamp()))

        def on_progress(field, value):
            """Update job progress in meta.json."""
            setattr(meta.progress, field, value)
            _save_meta(meta)

        scrape_result = scrape_workspace(
            workspace_url=req.workspace_url,
            token=req.xoxc_token,
            d_cookie=req.d_cookie,
            output_dir=raw_dir,
            oldest=oldest_ts,
            progress_callback=on_progress,
        )

        # Phase 2: Analyze
        meta.status = JobStatus.ANALYZING
        _save_meta(meta)

        analysis = analyze_slack(
            slack_dir=raw_dir,
            company_name=req.company_name,
        )

        scorecard = compute_scorecard(analysis)
        analysis['scorecard'] = scorecard

        # Save results
        results_path = _job_dir(job_id) / "results.json"
        with open(results_path, 'w') as f:
            json.dump(analysis, f)

        # Complete
        meta.status = JobStatus.COMPLETE
        meta.completed_at = datetime.utcnow().isoformat()
        meta.total_members = analysis.get('total_members')
        meta.total_messages = analysis.get('total_msgs')
        _save_meta(meta)

    except Exception as e:
        meta.status = JobStatus.FAILED
        meta.error = str(e)
        meta.completed_at = datetime.utcnow().isoformat()
        _save_meta(meta)


# ── Routes ──────────────────────────────────────────────────────────────────

@app.post("/api/jobs")
def create_job(req: CreateJobRequest):
    """Create a new analysis job. Validates credentials, then starts background scrape."""
    # Validate credentials first
    try:
        validation = validate_credentials(req.workspace_url, req.xoxc_token, req.d_cookie)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Could not connect to Slack: {e}")

    # Create job
    job_id = str(uuid.uuid4())[:8]
    job_dir = _job_dir(job_id)
    job_dir.mkdir(parents=True, exist_ok=True)
    (job_dir / "raw").mkdir(exist_ok=True)

    meta = JobMeta(
        job_id=job_id,
        company_name=req.company_name,
        workspace_url=req.workspace_url,
    )
    _save_meta(meta)

    # Start background worker
    thread = threading.Thread(target=_run_job, args=(job_id, req), daemon=True)
    thread.start()

    return {"job_id": job_id, "status": meta.status}


@app.get("/api/jobs/{job_id}")
def get_job(job_id: str):
    """Get job status and progress."""
    meta = _load_meta(job_id)
    return meta.model_dump()


@app.get("/api/jobs/{job_id}/results")
def get_results(job_id: str):
    """Get full analysis results for a completed job."""
    meta = _load_meta(job_id)
    if meta.status != JobStatus.COMPLETE:
        raise HTTPException(status_code=400, detail=f"Job is {meta.status}, not complete")

    results_path = _job_dir(job_id) / "results.json"
    if not results_path.exists():
        raise HTTPException(status_code=404, detail="Results not found")

    with open(results_path) as f:
        return json.load(f)


@app.get("/api/jobs")
def list_jobs():
    """List all jobs with summary metadata."""
    jobs = []
    if not DATA_DIR.exists():
        return jobs
    for item in sorted(DATA_DIR.iterdir(), reverse=True):
        if not item.is_dir():
            continue
        meta_path = item / "meta.json"
        if meta_path.exists():
            with open(meta_path) as f:
                meta = json.load(f)
            jobs.append(JobSummary(
                job_id=meta['job_id'],
                company_name=meta['company_name'],
                status=meta['status'],
                created_at=meta['created_at'],
                completed_at=meta.get('completed_at'),
                total_members=meta.get('total_members'),
                total_messages=meta.get('total_messages'),
            ).model_dump())
    return jobs


@app.post("/api/compare")
def compare_jobs(req: CompareRequest):
    """Compare two completed analysis jobs."""
    # Load both results
    for jid in [req.job_id_a, req.job_id_b]:
        meta = _load_meta(jid)
        if meta.status != JobStatus.COMPLETE:
            raise HTTPException(status_code=400, detail=f"Job {jid} is {meta.status}, not complete")

    with open(_job_dir(req.job_id_a) / "results.json") as f:
        results_a = json.load(f)
    with open(_job_dir(req.job_id_b) / "results.json") as f:
        results_b = json.load(f)

    # Find overlapping months
    months_a = set(results_a.get('monthly_sent', {}).keys())
    months_b = set(results_b.get('monthly_sent', {}).keys())
    overlap = sorted(months_a & months_b)

    if not overlap:
        raise HTTPException(status_code=400, detail="No overlapping months between the two datasets")

    # Re-analyze with month filter for fair comparison
    raw_a = str(_job_dir(req.job_id_a) / "raw")
    raw_b = str(_job_dir(req.job_id_b) / "raw")

    filtered_a = analyze_slack(raw_a, results_a['label'], month_filter=overlap)
    filtered_b = analyze_slack(raw_b, results_b['label'], month_filter=overlap)

    scorecard_a = compute_scorecard(filtered_a)
    scorecard_b = compute_scorecard(filtered_b)

    def safe_ratio(pos, neg):
        return pos / max(neg, 1)

    # Build comparison
    monthly_comparison = []
    for m in overlap:
        sa = filtered_a['monthly_sent'].get(m, {'pos': 0, 'neg': 0, 'total': 0})
        sb = filtered_b['monthly_sent'].get(m, {'pos': 0, 'neg': 0, 'total': 0})
        monthly_comparison.append({
            'month': m,
            'a_mau': filtered_a['monthly_users'].get(m, 0),
            'b_mau': filtered_b['monthly_users'].get(m, 0),
            'a_msgs': filtered_a['monthly_msgs'].get(m, 0),
            'b_msgs': filtered_b['monthly_msgs'].get(m, 0),
            'a_ratio': round(safe_ratio(sa['pos'], sa['neg']), 3),
            'b_ratio': round(safe_ratio(sb['pos'], sb['neg']), 3),
            'a_ai': filtered_a['ai_monthly'].get(m, {}).get('total', 0),
            'b_ai': filtered_b['ai_monthly'].get(m, {}).get('total', 0),
            'a_intros': filtered_a['monthly_intros'].get(m, 0),
            'b_intros': filtered_b['monthly_intros'].get(m, 0),
            'a_upgrades': filtered_a['upgrade_monthly'].get(m, 0),
            'b_upgrades': filtered_b['upgrade_monthly'].get(m, 0),
        })

    # Feature themes as percentages
    a_ft_total = sum(filtered_a['feature_themes'].values()) or 1
    b_ft_total = sum(filtered_b['feature_themes'].values()) or 1
    all_themes = sorted(set(
        list(filtered_a['feature_themes'].keys()) +
        list(filtered_b['feature_themes'].keys())
    ))
    feature_comparison = [
        {
            'theme': t,
            'a_pct': round(filtered_a['feature_themes'].get(t, 0) / a_ft_total * 100, 1),
            'b_pct': round(filtered_b['feature_themes'].get(t, 0) / b_ft_total * 100, 1),
        }
        for t in all_themes
    ]

    import numpy as np

    return {
        'company_a': filtered_a['label'],
        'company_b': filtered_b['label'],
        'overlap_months': overlap,
        'summary': {
            'a_total_members': filtered_a['total_members'],
            'b_total_members': filtered_b['total_members'],
            'a_avg_mau': round(np.mean([filtered_a['monthly_users'].get(m, 0) for m in overlap]), 1),
            'b_avg_mau': round(np.mean([filtered_b['monthly_users'].get(m, 0) for m in overlap]), 1),
            'a_avg_msgs': round(np.mean([filtered_a['monthly_msgs'].get(m, 0) for m in overlap]), 1),
            'b_avg_msgs': round(np.mean([filtered_b['monthly_msgs'].get(m, 0) for m in overlap]), 1),
            'a_total_ai': sum(filtered_a['ai_monthly'].get(m, {}).get('total', 0) for m in overlap),
            'b_total_ai': sum(filtered_b['ai_monthly'].get(m, {}).get('total', 0) for m in overlap),
            'a_total_upgrades': sum(filtered_a['upgrade_monthly'].get(m, 0) for m in overlap),
            'b_total_upgrades': sum(filtered_b['upgrade_monthly'].get(m, 0) for m in overlap),
        },
        'monthly': monthly_comparison,
        'features': feature_comparison,
        'competitors': {
            'a_mentions': filtered_a['competitor_counts'],
            'b_mentions': filtered_b['competitor_counts'],
        },
        'scorecard_a': scorecard_a,
        'scorecard_b': scorecard_b,
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
