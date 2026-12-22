"""TranSlateX API: a thin, validated proxy in front of the translation provider."""

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.schemas import HealthResponse, Language, TranslationRequest, TranslationResponse
from app.services.translator import LANGUAGES, TranslationServiceError, translate

logger = logging.getLogger(__name__)
settings = get_settings()

app = FastAPI(
    title="TranSlateX API",
    description="Translation API for TranSlateX, powered by MyMemory or Google Cloud Translation.",
    version="2.0.0",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.exception_handler(TranslationServiceError)
async def translation_error_handler(
    _request: Request, exc: TranslationServiceError
) -> JSONResponse:
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})


def _validation_message(exc: RequestValidationError) -> str:
    """Turn Pydantic's error list into one sentence the UI can show as-is."""
    errors = exc.errors()
    if not errors:
        return "The request was invalid."
    error = errors[0]
    location = [str(part) for part in error.get("loc", ())]
    if error.get("type") == "json_invalid":
        return "The request body is not valid JSON."
    if location and location[-1] == "text" and error.get("type") in ("string_too_short", "missing"):
        return "Please enter some text to translate."
    message = str(error.get("msg", "The request was invalid."))
    message = message.removeprefix("Value error, ")
    if error.get("type") == "missing" and location:
        return f"Missing required field: {location[-1]}."
    return message


@app.exception_handler(RequestValidationError)
async def validation_error_handler(
    _request: Request, exc: RequestValidationError
) -> JSONResponse:
    return JSONResponse(status_code=422, content={"detail": _validation_message(exc)})


@app.exception_handler(Exception)
async def unexpected_error_handler(_request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unexpected server error", exc_info=exc)
    return JSONResponse(
        status_code=500,
        content={"detail": "Something went wrong on the server. Please try again."},
    )


@app.get("/api/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    return HealthResponse(
        status="ok", provider=settings.provider, max_text_length=settings.max_text_length
    )


@app.get("/api/languages", response_model=list[Language])
async def languages() -> list[Language]:
    return [Language(**language) for language in LANGUAGES]


@app.post("/api/translate", response_model=TranslationResponse)
async def translate_text(payload: TranslationRequest) -> TranslationResponse:
    if len(payload.text) > settings.max_text_length:
        raise TranslationServiceError(
            f"Text must be {settings.max_text_length:,} characters or fewer.", 413
        )
    return await translate(payload, settings)
