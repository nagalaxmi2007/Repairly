from dataclasses import dataclass
from io import BytesIO

from fastapi import HTTPException, UploadFile, status
from PIL import Image, UnidentifiedImageError

MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MiB

ALLOWED_FORMATS: dict[str, str] = {
    "JPEG": "image/jpeg",
    "PNG": "image/png",
    "WEBP": "image/webp",
}


@dataclass(frozen=True)
class ValidatedImage:
    data: bytes
    mime_type: str


def _detect_magic_format(data: bytes) -> str | None:
    if data.startswith(b"\xff\xd8\xff"):
        return "JPEG"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "PNG"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "WEBP"
    return None


async def validate_uploaded_image(upload: UploadFile) -> ValidatedImage:
    """Validate uploaded image size, magic bytes, and decode it with Pillow."""
    # Read one byte past the limit so oversized files fail fast without buffering more.
    raw = await upload.read(MAX_IMAGE_BYTES + 1)
    await upload.close()

    if not raw:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image file is empty.",
        )

    if len(raw) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image must be 5 MiB or smaller.",
        )

    detected_format = _detect_magic_format(raw)
    if detected_format is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported image format. Only JPEG, PNG, and WebP images are allowed.",
        )

    try:
        with Image.open(BytesIO(raw)) as img:
            img_format = (img.format or "").upper()
            img.verify()
        with Image.open(BytesIO(raw)) as img:
            img.load()
    except (UnidentifiedImageError, OSError, SyntaxError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file could not be decoded as a valid image.",
        ) from exc

    if img_format not in ALLOWED_FORMATS or img_format != detected_format:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported image format. Only JPEG, PNG, and WebP images are allowed.",
        )

    return ValidatedImage(data=raw, mime_type=ALLOWED_FORMATS[img_format])
