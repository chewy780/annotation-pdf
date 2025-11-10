"""OCR utilities inspired by engineering-drawing-extractor."""

from __future__ import annotations

import io
from typing import Sequence

import numpy as np
from PIL import Image
import pytesseract

try:
    import easyocr  # type: ignore
except ImportError:  # pragma: no cover
    easyocr = None


def decode_text_from_image(image: Image.Image) -> str:
    """Run Tesseract OCR on a PIL image."""

    grayscale = image.convert("L")
    text = pytesseract.image_to_string(grayscale)
    return text.strip()


def decode_text_with_easyocr(image: Image.Image, languages: Sequence[str] | None = None) -> str:
    """Use EasyOCR if installed; fallback to Tesseract."""

    if easyocr is None:
        return decode_text_from_image(image)

    reader = easyocr.Reader(list(languages or ["en"]))
    result = reader.readtext(np.array(image), detail=0)
    return "\n".join(result).strip()


def extract_ocr_from_pdf_images(images: Sequence[Image.Image]) -> dict[str, str]:
    """Extract OCR text from each rendered PDF page."""

    output: dict[str, str] = {}
    for index, image in enumerate(images, start=1):
        text = decode_text_with_easyocr(image)
        output[f"page_{index}"] = text
    return output
