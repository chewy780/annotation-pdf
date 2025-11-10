"""Analysis endpoints."""

from __future__ import annotations

import io
from http import HTTPStatus
from typing import Any

import requests
from flask import Blueprint, jsonify, request
from pydantic import ValidationError

from ...config.settings import AppSettings
from ...models.geometry import AnalyzeMode, AnalyzeRequest, AnalyzeResponse
from ...services.geometry import (
    compute_measurements_from_payload,
    summarise_measurements,
)
from ...services.pdf_processing import (
    extract_pdf_metadata,
    extract_text_regions,
    render_pdf,
)
from ...services.ocr import extract_ocr_from_pdf_images


def create_analyze_blueprint(settings: AppSettings) -> Blueprint:
    """Create blueprint for measurement analysis."""

    blueprint = Blueprint("analyze", __name__)

    @blueprint.post("/analyze")
    def analyze_route():
        """Analyze measurements or PDF data."""

        pdf_bytes: bytes | None = None

        if request.files:
            uploaded = request.files.get("file")
            if uploaded:
                pdf_bytes = uploaded.read()

        payload_obj: dict[str, Any] | None = request.get_json(silent=True)
        if payload_obj is None:
            payload_obj = {}

        try:
            analyze_request = AnalyzeRequest.model_validate(payload_obj)
        except ValidationError as exc:
            return jsonify({"error": "Invalid request", "details": exc.errors()}), HTTPStatus.BAD_REQUEST

        if analyze_request.mode != AnalyzeMode.GEOMETRY and pdf_bytes is None:
            if analyze_request.pdf_url:
                response = requests.get(analyze_request.pdf_url, timeout=30)
                response.raise_for_status()
                pdf_bytes = response.content
            else:
                return (
                    jsonify({"error": "PDF bytes or pdfUrl required for pdf/auto mode"}),
                    HTTPStatus.BAD_REQUEST,
                )

        rooms, coves = compute_measurements_from_payload(analyze_request.payload)
        totals = summarise_measurements(rooms, coves)

        ocr_result = None
        layout_regions = None
        metadata: dict[str, Any] | None = None
        render_result = None

        if pdf_bytes is not None and analyze_request.mode in {AnalyzeMode.PDF, AnalyzeMode.AUTO}:
            metadata = extract_pdf_metadata(pdf_bytes)
            render_result = render_pdf(pdf_bytes, settings)
            try:
                images = render_result.images
                if analyze_request.include_ocr:
                    ocr_result = extract_ocr_from_pdf_images(images)
                if analyze_request.include_layout:
                    layout_regions = extract_text_regions(pdf_bytes)
            finally:
                if render_result:
                    render_result.close()

        response_model = AnalyzeResponse(
            rooms=rooms,
            coves=coves,
            totals=totals,
            ocr=ocr_result,
            layout_regions=layout_regions,
        )

        return jsonify(
            {
                "data": response_model.model_dump(mode="json"),
                "pdfMetadata": metadata,
            }
        ), HTTPStatus.OK

    return blueprint
