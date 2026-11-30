from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

ShortSkill = Annotated[str, Field(min_length=1, max_length=60)]
ShortContext = Annotated[str, Field(min_length=1, max_length=180)]


class CareerExplanationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    consent_to_ai: Literal[True]
    target_role: str = Field(min_length=2, max_length=100)
    provider: Literal["auto", "gemini", "openrouter", "groq"] = "auto"


class ResumeBulletRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    consent_to_ai: Literal[True]
    project_id: UUID
    target_role: str = Field(min_length=2, max_length=100)
    provider: Literal["auto", "gemini", "openrouter", "groq"] = "auto"


class ProjectMentorRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    consent_to_ai: Literal[True]
    recommendation_id: str = Field(min_length=3, max_length=60, pattern=r"^[a-z0-9-]+$")
    provider: Literal["auto", "gemini", "openrouter", "groq"] = "auto"


class CareerTwinAIContext(BaseModel):
    model_config = ConfigDict(extra="forbid")

    career_goal: str | None = Field(default=None, max_length=100)
    career_interests: list[ShortSkill] = Field(default_factory=list, max_length=8)
    learning_preferences: ShortContext | None = None
    available_weekly_hours: int | None = Field(default=None, ge=1, le=80)
    self_reported_skills: list[ShortSkill] = Field(default_factory=list, max_length=8)
    assessment_verified_skills: list[ShortSkill] = Field(default_factory=list, max_length=8)
    evidence_backed_skills: list[ShortSkill] = Field(default_factory=list, max_length=8)
    assessments: list[ShortContext] = Field(default_factory=list, max_length=4)
    learning: list[ShortContext] = Field(default_factory=list, max_length=4)
    projects: list[ShortContext] = Field(default_factory=list, max_length=4)
    resumes: list[ShortContext] = Field(default_factory=list, max_length=3)
    applications: list[ShortContext] = Field(default_factory=list, max_length=4)
    career_catalog_context: list[ShortContext] = Field(default_factory=list, max_length=3)


class CareerExplanation(BaseModel):
    model_config = ConfigDict(extra="forbid")

    relevance: str = Field(min_length=10, max_length=700)
    existing_strengths: list[str] = Field(max_length=5)
    skill_gaps_to_explore: list[str] = Field(max_length=5)
    first_steps: list[str] = Field(min_length=1, max_length=4)
    caveats: list[str] = Field(max_length=3)


class ResumeBulletImprovement(BaseModel):
    model_config = ConfigDict(extra="forbid")

    bullet: str = Field(min_length=12, max_length=260)
    requires_more_detail: bool
    reason: str = Field(min_length=8, max_length=180)


class ProjectMentorGuidance(BaseModel):
    model_config = ConfigDict(extra="forbid")

    implementation_outline: list[str] = Field(min_length=2, max_length=8)
    scope_adjustments: list[str] = Field(max_length=5)
    learning_tasks: list[str] = Field(max_length=8)
    portfolio_checklist: list[str] = Field(min_length=2, max_length=6)
    uncertainties: list[str] = Field(max_length=4)


class AIUsageMetadata(BaseModel):
    provider: Literal["gemini", "openrouter", "groq"]
    model: str
    input_tokens: int | None = Field(default=None, ge=0)
    output_tokens: int | None = Field(default=None, ge=0)
    latency_ms: int = Field(ge=0)
    cached: bool = False


class ProjectMentorResponse(BaseModel):
    recommendation_id: str = Field(min_length=3, max_length=60)
    guidance: ProjectMentorGuidance
    usage: AIUsageMetadata
    disclaimer: str = "AI planning guidance does not verify skills or guarantee career outcomes."


class CareerExplanationResponse(BaseModel):
    explanation: CareerExplanation
    usage: AIUsageMetadata
    context_used: list[str] = Field(default_factory=list, max_length=8)
    disclaimer: str = "AI guidance is exploratory. It does not verify skills or guarantee outcomes."
