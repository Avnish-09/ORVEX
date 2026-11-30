import pytest
from pydantic import ValidationError

from app.schemas.probability import ProbabilityKind, ProbabilityResult


def test_insufficient_data_rejects_numeric_curves():
    with pytest.raises(ValidationError):
        ProbabilityResult(kind=ProbabilityKind.insufficient, missing=["outcomes"], curves=[{"strategy": "A", "points": [{"week": 0, "probability": 0.2}, {"week": 12, "probability": 0.7}]}])


def test_calibrated_state_requires_model_validation_and_two_curves():
    with pytest.raises(ValidationError):
        ProbabilityResult(kind=ProbabilityKind.calibrated, curves=[])


def test_scenario_state_requires_sourced_assumptions():
    with pytest.raises(ValidationError):
        ProbabilityResult(kind=ProbabilityKind.scenario, curves=[])
