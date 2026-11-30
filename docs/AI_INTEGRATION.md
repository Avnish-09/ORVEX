# AI integration status

Updated 2026-11-30.

## Current implementation

- FastAPI owns Gemini, OpenRouter and Groq calls; the browser never receives provider keys.
- Provider-independent orchestrator validates strict Pydantic JSON, uses bounded prompts/output, timeout and one bounded retry on timeout/server errors, free-model allowlists, response cache and daily limits.
- Endpoints include `POST /api/v1/ai/career-explanation`, `POST /api/v1/ai/resume-bullet`, `GET /api/v1/ai/status`, and authenticated live catalogs at `GET /api/v1/ai/models/{provider}`.
- Both AI workflows accept `provider=auto|gemini|openrouter|groq`. A manual selection is strict and never falls through to another vendor. Auto routing/fallback considers only configured free/zero-price providers.
- Explicit consent is required. Consent copy discloses that Gemini Free Tier content may be used by Google to improve products. Only the role, saved career goal, and a small list of skill labels grouped by evidence category are sent; no raw student description or record identifier is sent.
- Logs include request id, provider/model, token counts and latency only. Provider response bodies and prompts are not logged.
- Groq is registered with the OpenAI-compatible endpoint and live model catalog. The user confirmed the account is Free ($0); local `GROQ_ENABLED=true` and `GROQ_ZERO_COST_CONFIRMED=true` are now set. ORVEX restricts Groq generation to `openai/gpt-oss-20b` and verifies it against the active model catalog before sending a completion.
- Daily per-user and global request limits use shared atomic Supabase RPC counters. Usage events store provider/model/token/latency/cache metadata only; no prompt or response text is stored.
- The assistant is single-response, consent-gated guidance. It does not retain a conversation or claim skill verification. Resume wording accepts only a selected completed project and target role, and the student decides whether to add the returned text.
- Zero-dollar budget and paid-model prohibition are enforced in settings/orchestration.

## Genuine provider checks

One generic, non-personal health request succeeded for Gemini `gemini-3.1-flash-lite` and OpenRouter free router `openrouter/free` (which served `baidu/ernie-5.5-flash-preview:free`). The checks used no student context. OpenRouter's first constrained response lacked the required schema; output allowance was increased and the follow-up succeeded. The one-shot check script prints only the selected model and status. No further provider request should be made without a product need because the provider accounts enforce free-tier limits.

### Current zero-cost model and limit review (2026-11-30)

- **Gemini:** `gemini-3.1-flash-lite` is currently listed as a stable model and its Standard Free Tier input/output prices are free. It supports structured output. The code now allows only this Gemini model for the ₹0 route. Google says RPM, TPM and RPD vary by model and project and must be checked in the active AI Studio account; no exact account limit is asserted here. Requests do not use paid-only grounding or paid service tiers. References: [model and capabilities](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite), [pricing](https://ai.google.dev/gemini-api/docs/pricing), [rate-limit guidance](https://ai.google.dev/gemini-api/docs/rate-limits).
- **OpenRouter:** `openrouter/free` remains the selected free router; the live response from an earlier generic check identified `baidu/ernie-5.5-flash-preview:free`. Its model catalog exposes per-model zero prices and current support, but a successful live catalog call is not a guarantee of future model availability. OpenRouter documents 20 RPM and 50 requests/day for free models on an account without purchased credits. The ₹0 policy prohibits buying credits, which would raise the daily limit. Reference: [free models and limits](https://openrouter.ai/collections/free-models/).
- **Groq:** The user confirms the account is on Free ($0). ORVEX selects only `openai/gpt-oss-20b`. The model page lists paid-tier rates of $0.075/M input and $0.30/M output; these are not a charge under the confirmed Free tier while within its quota. Groq's published Free limits for this model are 30 RPM, 1,000 RPD, 8,000 TPM and 200,000 TPD; the organization Limits page is authoritative. Reference: [model pricing/capabilities](https://console.groq.com/docs/model/openai/gpt-oss-20b), [limits](https://console.groq.com/docs/rate-limits).
- Historical note: an earlier credential-backed Groq `/models` check timed out under outbound network restrictions. This was superseded by the live adapter check below, which successfully discovered the configured model and received a parseable completion, but the response failed ORVEX's product schema validation. The earlier generic Gemini/OpenRouter health checks remain historical rather than current guarantees.

Google's current model list marks Gemini 2.5 Flash deprecated and documents a change effective 2026-12-01. ORVEX has therefore removed the deprecated Gemini 2.5 identifiers from the free allowlist; the 0-cost path fails closed for them.

## Limitations

The async provider adapters have unit coverage of orchestration using isolated fakes; genuine REST checks did not exercise a signed-in user's end-to-end FastAPI request. The bounded response cache remains process-local and is not shared across workers/restarts. The persistent quota RPC and authenticated workflows still require full end-to-end concurrency/RLS verification. No user AI response writes verified evidence or predicts offers.

## Groq live adapter check — 2026-11-30

The backend loaded the existing key as a Pydantic `SecretStr` from local configuration. One non-personal test request traversed ORVEX's `AIOrchestrator` and `GroqProvider` with explicit provider selection. Live catalog lookup succeeded and listed `openai/gpt-oss-20b`; the completion endpoint returned a structurally parseable result. ORVEX rejected the completion because its content did not validate against `CareerExplanation`. This confirms authentication, model selection, and adapter transport parsing, but the live response did not complete the product schema. No fallback was used. One in-memory quota slot was claimed; durable Supabase quota/usage recording remains untested without an authenticated session. Focused tests: 17 passed; Ruff passed. The key was not printed, logged, returned, or present in frontend source.

After making the JSON contract more explicit, one additional live validation attempt was started using the same zero-cost model and generic non-personal context. The local execution did not return a provider result within its time window; success, failure, quota use, and durable accounting for that attempt are unknown. It is not counted as a successful retest.
