import base64
import logging

import httpx
from fastapi import HTTPException, status
from pydantic import ValidationError

from app.core.config import Settings
from app.schemas.repair import RepairResult
from app.services.gemma import SYSTEM_INSTRUCTION, _extract_json_object
from app.services.image_validation import ValidatedImage

logger = logging.getLogger(__name__)

OLLAMA_TIMEOUT_SECONDS = 180.0


def assess_repair_with_ollama(
    *,
    settings: Settings,
    description: str,
    language: str | None,
    image: ValidatedImage | None,
) -> RepairResult:
    model = settings.ollama_model.strip()
    if not model:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="OLLAMA_MODEL is not configured.",
        )

    language_instruction = (
        f"Respond in language: {language}."
        if language
        else "Match the language of the user's description."
    )

    user_message: dict[str, object] = {
        "role": "user",
        "content": f"Repair description:\n{description}",
    }
    if image is not None:
        user_message["images"] = [base64.b64encode(image.data).decode("ascii")]

    payload = {
        "model": model,
        "stream": False,
        "format": "json",
        "messages": [
            {
                "role": "system",
                "content": f"{SYSTEM_INSTRUCTION}\n\n{language_instruction}",
            },
            user_message,
        ],
        "options": {
            "temperature": 0.2,
        },
    }

    try:
        with httpx.Client(timeout=OLLAMA_TIMEOUT_SECONDS) as client:
            response = client.post(settings.ollama_url, json=payload)
    except httpx.TimeoutException as exc:
        logger.warning("Ollama request timed out (model=%s, url=%s): %s", model, settings.ollama_url, exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The Ollama service timed out. Please try again.",
        ) from exc
    except httpx.RequestError as exc:
        logger.warning("Could not reach Ollama (model=%s, url=%s): %s", model, settings.ollama_url, exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not reach Ollama at http://localhost:11434. Make sure Ollama is running.",
        ) from exc

    if response.status_code >= 400:
        body_snippet = response.text.strip()[:300]
        logger.warning(
            "Ollama API error (model=%s, status=%s): %s",
            model,
            response.status_code,
            body_snippet,
        )
        status_code = (
            status.HTTP_503_SERVICE_UNAVAILABLE
            if response.status_code == 503
            else status.HTTP_502_BAD_GATEWAY
        )
        raise HTTPException(
            status_code=status_code,
            detail=f"Ollama returned an error ({response.status_code}).",
        )

    try:
        data = response.json()
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Ollama returned invalid JSON.",
        ) from exc

    message = data.get("message") if isinstance(data, dict) else None
    raw_text = (message.get("content") if isinstance(message, dict) else "") or ""
    raw_text = str(raw_text).strip()
    if not raw_text:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Ollama returned an empty response.",
        )

    parsed = _extract_json_object(raw_text)
    try:
        return RepairResult.model_validate(parsed)
    except ValidationError as exc:
        logger.warning("Ollama payload failed schema validation: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Ollama response did not match the expected repair assessment schema.",
        ) from exc
