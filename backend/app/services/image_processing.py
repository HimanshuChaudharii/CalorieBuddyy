import hashlib
import io
import time
import uuid
from pathlib import Path
import httpx
from PIL import Image, UnidentifiedImageError
from fastapi import HTTPException, status
from app.config import settings

MAX_IMAGE_BYTES = 10 * 1024 * 1024
ALLOWED_FORMATS = {"JPEG", "JPG", "PNG", "WEBP"}


def validate_and_compress_image(image_bytes: bytes) -> tuple[bytes, str, int, int]:
    """
    Validate uploaded image bytes, resize overly large images (>1600px) to speed up AI processing,
    and return (optimized_bytes, ext, width, height).
    """
    if not image_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded image file is empty. Please choose a valid meal photo.",
        )
    if len(image_bytes) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image size exceeds the 10 MB limit. Please upload a smaller photo.",
        )

    try:
        with Image.open(io.BytesIO(image_bytes)) as img:
            img.verify()
        with Image.open(io.BytesIO(image_bytes)) as img:
            fmt = (img.format or "JPEG").upper()
            if fmt not in ALLOWED_FORMATS:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Unsupported image format '{fmt}'. Please upload a JPG, PNG, or WEBP photo.",
                )

            width, height = img.size
            max_dim = 1024
            if max(width, height) > max_dim:
                img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
                width, height = img.size

            out_buf = io.BytesIO()
            if fmt in {"JPEG", "JPG"}:
                if img.mode in ("RGBA", "P"):
                    img = img.convert("RGB")
                img.save(out_buf, format="JPEG", quality=88, optimize=True)
                ext = "jpg"
            elif fmt == "WEBP":
                img.save(out_buf, format="WEBP", quality=88)
                ext = "webp"
            else:
                img.save(out_buf, format="PNG", optimize=True)
                ext = "png"

            return out_buf.getvalue(), ext, width, height
    except HTTPException:
        raise
    except (UnidentifiedImageError, Exception):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or corrupted image file. Please upload a clear JPG, PNG, or WEBP photo.",
        )


def store_processed_image(image_bytes: bytes, ext: str) -> str:
    """Persist processed image locally or in Cloudinary if configured."""
    if (
        settings.IMAGE_STORAGE_MODE == "cloudinary"
        and settings.CLOUDINARY_CLOUD_NAME
        and settings.CLOUDINARY_API_KEY
        and settings.CLOUDINARY_API_SECRET
    ):
        timestamp = int(time.time())
        sig_str = f"timestamp={timestamp}{settings.CLOUDINARY_API_SECRET}"
        signature = hashlib.sha1(sig_str.encode("utf-8")).hexdigest()
        upload_url = f"https://api.cloudinary.com/v1_1/{settings.CLOUDINARY_CLOUD_NAME}/image/upload"
        resp = httpx.post(
            upload_url,
            data={
                "api_key": settings.CLOUDINARY_API_KEY,
                "timestamp": timestamp,
                "signature": signature,
            },
            files={"file": (f"meal.{ext}", image_bytes)},
            timeout=20.0,
        )
        if resp.status_code == 200:
            return resp.json().get("secure_url", "")

    filename = f"{uuid.uuid4().hex}.{ext}"
    dest: Path = settings.UPLOAD_DIR / filename
    dest.write_bytes(image_bytes)
    return f"/uploads/{filename}"
