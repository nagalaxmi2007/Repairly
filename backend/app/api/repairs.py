import re

from fastapi import APIRouter, File, Form, HTTPException, UploadFile, status

from app.core.config import get_settings
from app.schemas.repair import RepairResult
from app.services.gemma import assess_repair_with_gemma
from app.services.image_validation import validate_uploaded_image
from app.services.ollama import assess_repair_with_ollama
from app.services.safety import apply_safety_rules

router = APIRouter(prefix="/api/v1", tags=["repairs"])

SESSION_ID_PATTERN = re.compile(r"^[A-Za-z0-9_-]{8,128}$")
LANGUAGE_PATTERN = re.compile(r"^[A-Za-z][A-Za-z0-9\s_-]{0,49}$")


def _validate_session_id(value: str | None) -> str:
    if value is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Field 'session_id' is required.",
        )
    cleaned = value.strip()
    if not SESSION_ID_PATTERN.fullmatch(cleaned):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Field 'session_id' must be 8-128 characters using only letters, numbers, hyphens, or underscores.",
        )
    return cleaned


def _validate_description(value: str | None) -> str:
    if value is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Field 'description' is required.",
        )
    cleaned = value.strip()
    if len(cleaned) < 10 or len(cleaned) > 1000:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Field 'description' must be between 10 and 1000 characters.",
        )
    return cleaned


def _validate_language(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    if not LANGUAGE_PATTERN.fullmatch(cleaned):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Field 'language' must be a valid language name or code (up to 50 characters).",
        )
    return cleaned


@router.post("/repairs", response_model=RepairResult)
async def create_repair_assessment(
    session_id: str | None = Form(default=None),
    description: str | None = Form(default=None),
    language: str | None = Form(default=None),
    image: UploadFile | None = File(default=None),
) -> RepairResult:
    _validate_session_id(session_id)
    clean_description = _validate_description(description)
    clean_language = _validate_language(language)

    validated_image = None
    if image is not None and image.filename:
        validated_image = await validate_uploaded_image(image)
    elif image is not None:
        await image.close()

    settings = get_settings()
    provider = settings.llm_provider.strip().lower()
    if provider == "ollama":
        result = assess_repair_with_ollama(
            settings=settings,
            description=clean_description,
            language=clean_language,
            image=validated_image,
        )
    elif provider == "google":
        result = assess_repair_with_gemma(
            settings=settings,
            description=clean_description,
            language=clean_language,
            image=validated_image,
        )
    else:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Unsupported LLM_PROVIDER '{settings.llm_provider}'. Expected 'google' or 'ollama'.",
        )
    return apply_safety_rules(clean_description, result)
