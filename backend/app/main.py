from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.repairs import router as repairs_router
from app.core.config import get_settings
from app.schemas.repair import HealthResponse


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title="Repairly Backend",
        version="0.1.0",
        description="FastAPI service for household repair assessments powered by Google Gemma.",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
        messages = [err.get("msg", "Invalid request field.") for err in exc.errors()]
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={"detail": "; ".join(messages) or "Invalid request."},
        )

    @app.get("/api/health", response_model=HealthResponse, tags=["health"])
    def health_check() -> HealthResponse:
        return HealthResponse(status="ok")

    app.include_router(repairs_router)
    return app


app = create_app()
