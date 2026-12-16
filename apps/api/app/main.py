import uuid

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.router import api_v1_router
from app.api.v1.health import router as health_router
from app.core.config import get_settings
from app.integrations.movies import MovieProviderError
from app.schemas.movies import ApiErrorResponse


def create_app() -> FastAPI:
    """Create and configure the VISTACINÉ FastAPI application."""
    settings = get_settings()

    application = FastAPI(
        title=f"{settings.app_name} API",
        version=settings.api_version,
        docs_url="/docs" if settings.app_env != "production" else None,
        redoc_url="/redoc" if settings.app_env != "production" else None,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.exception_handler(MovieProviderError)
    async def handle_provider_error(
        _request: Request,
        exc: MovieProviderError,
    ) -> JSONResponse:
        payload = ApiErrorResponse(
            code=exc.code,
            message=exc.message,
            request_id=str(uuid.uuid4()),
        )
        return JSONResponse(
            status_code=exc.status_code,
            content=payload.model_dump(exclude_none=True),
        )

    @application.exception_handler(RequestValidationError)
    async def handle_validation_error(
        _request: Request,
        exc: RequestValidationError,
    ) -> JSONResponse:
        first_err = exc.errors()[0] if exc.errors() else None
        detail = (
            first_err.get("msg", "Invalid request parameters.")
            if first_err
            else "Invalid request."
        )
        payload = ApiErrorResponse(
            code="VALIDATION_ERROR",
            message=str(detail),
            request_id=str(uuid.uuid4()),
        )
        return JSONResponse(
            status_code=422,
            content=payload.model_dump(exclude_none=True),
        )

    # Root health check and versioned API router.
    application.include_router(health_router)
    application.include_router(api_v1_router, prefix=settings.api_prefix)

    return application


app = create_app()
