import json
import logging
import re
import time

from fastapi import HTTPException, status
from google import genai
from google.genai import errors as genai_errors
from google.genai import types
from pydantic import ValidationError

from app.core.config import Settings
from app.schemas.repair import RepairResult
from app.services.image_validation import ValidatedImage

logger = logging.getLogger(__name__)

PRIMARY_GEMMA_MODEL = "gemma-4-26b-a4b-it"
FALLBACK_GEMMA_MODEL = "gemma-4-31b-it"
RETRY_DELAYS_SECONDS: tuple[int, ...] = (2, 4, 8)

SYSTEM_INSTRUCTION = (
    "You are Repairly, a careful household repair assistant. "
    "Analyze the user's repair description and optional photo, then respond ONLY with a single JSON object "
    "matching these exact keys and types:\n"
    "{\n"
    '  "likely_issue": string (concise diagnosis),\n'
    '  "confidence": number between 0 and 1,\n'
    '  "tools": array of short tool/material strings,\n'
    '  "steps": array of clear, numbered-free action strings,\n'
    '  "safety_warnings": array of concrete safety precaution strings,\n'
    '  "seek_professional": boolean (true if unsafe or complex for DIY)\n'
    "}\n"
    "Do not include markdown code fences or extra commentary outside the JSON object."
)


def _extract_json_object(raw_text: str) -> dict:
    text = raw_text.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.IGNORECASE)
        text = re.sub(r"\s*```$", "", text)
        text = text.strip()

    try:
        parsed = json.loads(text)
    except json.JSONDecodeError:
        start = text.find("{")
        end = text.rfind("}")
        if start == -1 or end == -1 or end <= start:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Gemma returned an unreadable response format.",
            )
        try:
            parsed = json.loads(text[start : end + 1])
        except json.JSONDecodeError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Gemma returned invalid JSON.",
            ) from exc

    if not isinstance(parsed, dict):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Gemma returned an unexpected response structure.",
        )

    return parsed


def _sanitize_message(message: str, api_key: str) -> str:
    sanitized = message
    if api_key:
        sanitized = sanitized.replace(api_key, "[REDACTED]")
    sanitized = re.sub(r"(key=)[^&\s\"']+", r"\1[REDACTED]", sanitized, flags=re.IGNORECASE)
    sanitized = re.sub(r"AIza[0-9A-Za-z_-]{20,}", "[REDACTED]", sanitized)
    return sanitized


def _extract_api_error_info(exc: genai_errors.APIError, api_key: str) -> tuple[int | None, str | None, str]:
    code = getattr(exc, "code", None)
    upstream_status = getattr(exc, "status", None)
    raw_message = getattr(exc, "message", None) or str(exc)
    return code, upstream_status, _sanitize_message(str(raw_message), api_key)


def _generate_with_retries(
    *,
    client: genai.Client,
    model: str,
    contents: list[types.Part],
    api_key: str,
) -> types.GenerateContentResponse:
    max_attempts = len(RETRY_DELAYS_SECONDS) + 1
    for attempt in range(1, max_attempts + 1):
        try:
            return client.models.generate_content(
                model=model,
                contents=contents,
                config=types.GenerateContentConfig(
                    temperature=0.2,
                    response_mime_type="application/json",
                ),
            )
        except genai_errors.APIError as exc:
            code, upstream_status, message = _extract_api_error_info(exc, api_key)
            logger.warning(
                "Google GenAI API error (model=%s, attempt=%d/%d, code=%s, status=%s): %s",
                model,
                attempt,
                max_attempts,
                code,
                upstream_status,
                message,
            )
            if code == 503 and attempt < max_attempts:
                delay = RETRY_DELAYS_SECONDS[attempt - 1]
                logger.info(
                    "Retrying model=%s in %ds after upstream 503 (next attempt %d/%d).",
                    model,
                    delay,
                    attempt + 1,
                    max_attempts,
                )
                time.sleep(delay)
                continue
            raise


def assess_repair_with_gemma(
    *,
    settings: Settings,
    description: str,
    language: str | None,
    image: ValidatedImage | None,
) -> RepairResult:
    api_key = settings.gemini_api_key.strip()
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="GEMINI_API_KEY is not configured.",
        )

    language_instruction = (
        f"Respond in language: {language}."
        if language
        else "Match the language of the user's description."
    )

    user_prompt = (
        f"{SYSTEM_INSTRUCTION}\n\n"
        f"{language_instruction}\n\n"
        f"Repair description:\n{description}"
    )

    contents: list[types.Part] = [types.Part.from_text(text=user_prompt)]
    if image is not None:
        contents.append(types.Part.from_bytes(data=image.data, mime_type=image.mime_type))

    models_to_try = [settings.gemma_model]
    if settings.gemma_model == PRIMARY_GEMMA_MODEL and FALLBACK_GEMMA_MODEL not in models_to_try:
        models_to_try.append(FALLBACK_GEMMA_MODEL)

    client = genai.Client(api_key=api_key)
    response: types.GenerateContentResponse | None = None
    last_api_error: genai_errors.APIError | None = None

    for idx, model in enumerate(models_to_try):
        try:
            response = _generate_with_retries(
                client=client,
                model=model,
                contents=contents,
                api_key=api_key,
            )
            break
        except genai_errors.APIError as exc:
            last_api_error = exc
            if idx + 1 < len(models_to_try):
                logger.info(
                    "Model %s failed; falling back to %s.",
                    model,
                    models_to_try[idx + 1],
                )
        except Exception as exc:
            safe_exc = _sanitize_message(str(exc), api_key)
            logger.error("Unexpected error calling Google GenAI (model=%s): %s", model, safe_exc)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Unexpected error communicating with Google GenAI.",
            ) from exc

    if response is None:
        assert last_api_error is not None
        code, upstream_status, message = _extract_api_error_info(last_api_error, api_key)
        logger.error(
            "All Gemma models failed (last_model=%s, code=%s, status=%s): %s",
            models_to_try[-1],
            code,
            upstream_status,
            message,
        )
        if code == 503:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="The Gemma service is temporarily unavailable. Please try again shortly.",
            ) from last_api_error
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to get a repair assessment from Google GenAI.",
        ) from last_api_error

    raw_text = (getattr(response, "text", None) or "").strip()
    if not raw_text:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Gemma returned an empty response.",
        )

    payload = _extract_json_object(raw_text)
    try:
        return RepairResult.model_validate(payload)
    except ValidationError as exc:
        logger.warning("Gemma payload failed schema validation: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Gemma response did not match the expected repair assessment schema.",
        ) from exc
