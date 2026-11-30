class AIServiceError(Exception):
    """Base class for errors safe to return to an authenticated client."""

    code = "AI_UNAVAILABLE"
    status_code = 503

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


class MissingAPIKey(AIServiceError):
    code = "AI_MISSING_API_KEY"


class ProviderUnavailable(AIServiceError):
    code = "AI_PROVIDER_UNAVAILABLE"


class ProviderRateLimited(AIServiceError):
    code = "AI_PROVIDER_RATE_LIMITED"
    status_code = 429


class QuotaExhausted(AIServiceError):
    code = "AI_QUOTA_EXHAUSTED"
    status_code = 429


class ProviderTimeout(AIServiceError):
    code = "AI_PROVIDER_TIMEOUT"
    status_code = 504


class InvalidAIResponse(AIServiceError):
    code = "AI_INVALID_RESPONSE"
    status_code = 502


class UnsupportedModel(AIServiceError):
    code = "AI_UNSUPPORTED_MODEL"
    status_code = 503


class BudgetRestricted(AIServiceError):
    code = "AI_BUDGET_RESTRICTED"
