"""PDF processing helpers using pdf2image and pdfplumber.

The conversion workflow is adapted from floor-plan-segmentation-api's pdf_service while
remaining framework agnostic.
"""

from __future__ import annotations

import io
import tempfile
from pathlib import Path
from typing import Iterable, Sequence

import pdfplumber
from pdf2image import convert_from_bytes
from PIL import Image

from ..config.settings import AppSettings


class PdfRenderResult:
    """Container for rendered PDF pages."""

    def __init__(self, images: Sequence[Image.Image], temp_dir: tempfile.TemporaryDirectory[str]):
        self.images = images
        self._temp_dir = temp_dir

    @property
    def directory(self) -> Path:
        return Path(self._temp_dir.name)

    def image_paths(self) -> list[Path]:
        paths: list[Path] = []
        for index, image in enumerate(self.images, start=1):
            output_path = self.directory / f"page_{index:03d}.png"
            image.save(output_path, "PNG")
            paths.append(output_path)
        return paths

    def close(self) -> None:
        self._temp_dir.cleanup()


def render_pdf(data: bytes, settings: AppSettings) -> PdfRenderResult:
    """Render PDF bytes to images at the configured DPI."""

    temp_dir = tempfile.TemporaryDirectory(prefix="plans-estimate-")
    images = convert_from_bytes(
        data,
        dpi=settings.pdf_render_dpi,
        output_folder=temp_dir.name,
        fmt="png",
    )
    return PdfRenderResult(images=images, temp_dir=temp_dir)


def extract_pdf_metadata(data: bytes) -> dict[str, str | int | float]:
    """Extract high level metadata such as title, author, page count."""

    metadata: dict[str, str | int | float] = {}
    with pdfplumber.open(io.BytesIO(data)) as pdf:
        meta = pdf.metadata or {}
        metadata.update({key: value for key, value in meta.items() if value is not None})
        metadata["pages"] = len(pdf.pages)
    return metadata


def extract_text_regions(data: bytes) -> list[dict[str, float | str]]:
    """Extract text boxes using pdfplumber, inspired by PDF-Extract-Kit's layout utilities."""

    regions: list[dict[str, float | str]] = []
    with pdfplumber.open(io.BytesIO(data)) as pdf:
        for page_index, page in enumerate(pdf.pages, start=1):
            words = page.extract_words(extra_attrs=["fontname", "size"])
            for word in words:
                regions.append(
                    {
                        "page": page_index,
                        "text": word.get("text", ""),
                        "x0": word.get("x0", 0.0),
                        "top": word.get("top", 0.0),
                        "x1": word.get("x1", 0.0),
                        "bottom": word.get("bottom", 0.0),
                        "font": word.get("fontname", ""),
                        "size": word.get("size", 0.0),
                    }
                )
    return regions
