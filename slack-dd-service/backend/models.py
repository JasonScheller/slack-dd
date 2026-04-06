"""Pydantic models for API requests, responses, and job state."""

from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum


class JobStatus(str, Enum):
    VALIDATING = "validating"
    SCRAPING = "scraping"
    ANALYZING = "analyzing"
    COMPLETE = "complete"
    FAILED = "failed"


class CreateJobRequest(BaseModel):
    company_name: str = Field(..., min_length=1, max_length=200)
    workspace_url: str = Field(..., min_length=5)
    xoxc_token: str = Field(..., min_length=10)
    d_cookie: str = Field(..., min_length=10)
    oldest_date: Optional[str] = Field(
        default="2024-01-01",
        description="Earliest date to scrape (YYYY-MM-DD)",
    )


class JobProgress(BaseModel):
    channels_total: int = 0
    channels_scraped: int = 0
    users_fetched: int = 0
    messages_fetched: int = 0
    current_channel: Optional[str] = None


class JobMeta(BaseModel):
    job_id: str
    company_name: str
    workspace_url: str
    status: JobStatus = JobStatus.VALIDATING
    progress: JobProgress = Field(default_factory=JobProgress)
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    completed_at: Optional[str] = None
    error: Optional[str] = None
    total_members: Optional[int] = None
    total_messages: Optional[int] = None


class JobSummary(BaseModel):
    job_id: str
    company_name: str
    status: JobStatus
    created_at: str
    completed_at: Optional[str] = None
    total_members: Optional[int] = None
    total_messages: Optional[int] = None


class CompareRequest(BaseModel):
    job_id_a: str
    job_id_b: str
