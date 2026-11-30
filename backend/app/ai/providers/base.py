from dataclasses import dataclass
from typing import Any, Protocol


@dataclass(frozen=True)
class ProviderResult:
    text: str
    provider: str
    model: str
    input_tokens: int | None
    output_tokens: int | None
    latency_ms: int


class ProviderAdapter(Protocol):
    name: str

    async def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        max_tokens: int,
        response_schema: dict[str, Any] | None = None,
    ) -> ProviderResult: ...
