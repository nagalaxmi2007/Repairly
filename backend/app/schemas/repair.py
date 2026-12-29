from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str = "ok"


class RepairResult(BaseModel):
    likely_issue: str = Field(..., min_length=1)
    confidence: float = Field(..., ge=0.0, le=1.0)
    tools: list[str] = Field(default_factory=list)
    steps: list[str] = Field(default_factory=list)
    safety_warnings: list[str] = Field(default_factory=list)
    seek_professional: bool = False
