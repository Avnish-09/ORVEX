from datetime import date
from enum import StrEnum

from pydantic import BaseModel, Field, model_validator


class ProbabilityKind(StrEnum):
    calibrated = "calibrated"
    scenario = "scenario"
    insufficient = "insufficient"


class CurvePoint(BaseModel):
    week: int = Field(ge=0, le=52)
    probability: float = Field(ge=0, le=1)


class StrategyCurve(BaseModel):
    strategy: str
    points: list[CurvePoint] = Field(min_length=2)


class Assumption(BaseModel):
    source: str = Field(min_length=1)
    captured_at: date


class ProbabilityResult(BaseModel):
    kind: ProbabilityKind
    curves: list[StrategyCurve] = Field(default_factory=list)
    model_version: str | None = None
    validated_at: date | None = None
    confidence: str | None = None
    assumptions: list[Assumption] = Field(default_factory=list)
    missing: list[str] = Field(default_factory=list)

    @model_validator(mode="after")
    def provenance_matches_state(self):
        if self.kind == ProbabilityKind.insufficient:
            if self.curves:
                raise ValueError("Insufficient-data state cannot contain probability curves.")
            if not self.missing:
                raise ValueError("Insufficient-data state must explain what is missing.")
        elif self.kind == ProbabilityKind.calibrated:
            if len(self.curves) != 2 or not all((self.model_version, self.validated_at, self.confidence)):
                raise ValueError("Calibrated predictions require two curves and validation metadata.")
        elif self.kind == ProbabilityKind.scenario and (len(self.curves) != 2 or not self.assumptions):
            raise ValueError("Scenario estimates require two curves and sourced assumptions.")
        if self.kind != ProbabilityKind.insufficient:
            if len({curve.strategy for curve in self.curves}) != 2:
                raise ValueError("The two strategy curves must have distinct labels.")
            for curve in self.curves:
                if any(b.week <= a.week for a, b in zip(curve.points, curve.points[1:])):
                    raise ValueError("Curve weeks must be strictly increasing.")
                if any(b.probability < a.probability for a, b in zip(curve.points, curve.points[1:])):
                    raise ValueError("Offer probability must be cumulative and cannot decrease over time.")
        return self
