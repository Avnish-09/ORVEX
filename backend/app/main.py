from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.ai_routes import router as ai_router
from app.api.intelligence_routes import router as intelligence_router
from app.api.project_routes import router as project_router
from app.api.routes import router
from app.core.config import get_settings

settings = get_settings()
is_production = settings.environment.casefold() == "production"
app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    docs_url=None if is_production else "/api/docs",
    openapi_url=None if is_production else "/api/openapi.json",
    redoc_url=None,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)


def apply_security_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; "
        "form-action 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
        "img-src 'self' data: blob:; font-src 'self' data:; "
        "connect-src 'self' https://*.supabase.co wss://*.supabase.co"
    )
    if is_production:
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return response


@app.middleware("http")
async def add_security_headers(request, call_next):
    return apply_security_headers(await call_next(request))


app.include_router(router)
app.include_router(ai_router)
app.include_router(intelligence_router)
app.include_router(project_router)


@app.get("/health", tags=["system"])
def health() -> dict[str, str]:
    return {"status": "ok", "service": "orvex-api"}
