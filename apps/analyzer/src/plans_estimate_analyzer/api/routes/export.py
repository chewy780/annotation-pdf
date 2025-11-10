"""Export endpoints."""

from __future__ import annotations

from http import HTTPStatus
from typing import Any, Callable

from flask import Blueprint, Response, jsonify, request
from pydantic import ValidationError

from ...config.settings import AppSettings
from ...models.estimate import EstimateRequest, PricingConfig
from ...services.estimation import estimate_cove, estimate_room, summarise_estimate
from ...services.exporters import export_estimate_to_csv, export_estimate_to_pdf
from ...services.geometry import compute_measurements_from_payload


def create_export_blueprint(settings: AppSettings) -> Blueprint:
    blueprint = Blueprint("export", __name__)

    def build_summary(payload_obj: dict[str, Any]):
        estimate_request = EstimateRequest.model_validate(payload_obj)
        pricing = estimate_request.pricing or PricingConfig.model_validate(
            settings.default_pricing
        )
        rooms_measurements, coves_measurements = compute_measurements_from_payload(
            estimate_request.payload
        )
        room_estimates = [estimate_room(room, pricing) for room in rooms_measurements]
        cove_estimates = [estimate_cove(cove, pricing) for cove in coves_measurements]
        return summarise_estimate(room_estimates, cove_estimates, pricing)

    @blueprint.post("/export/csv")
    def export_csv():
        payload_obj: dict[str, Any] | None = request.get_json(silent=True)
        if payload_obj is None:
            return jsonify({"error": "JSON body required"}), HTTPStatus.BAD_REQUEST

        try:
            summary = build_summary(payload_obj)
        except ValidationError as exc:
            return jsonify({"error": "Invalid request", "details": exc.errors()}), HTTPStatus.BAD_REQUEST

        csv_bytes = export_estimate_to_csv(summary)
        response = Response(csv_bytes, mimetype="text/csv")
        response.headers["Content-Disposition"] = "attachment; filename=estimate.csv"
        return response

    @blueprint.post("/export/pdf")
    def export_pdf():
        payload_obj: dict[str, Any] | None = request.get_json(silent=True)
        if payload_obj is None:
            return jsonify({"error": "JSON body required"}), HTTPStatus.BAD_REQUEST

        try:
            summary = build_summary(payload_obj)
        except ValidationError as exc:
            return jsonify({"error": "Invalid request", "details": exc.errors()}), HTTPStatus.BAD_REQUEST

        pdf_bytes = export_estimate_to_pdf(summary)
        response = Response(pdf_bytes, mimetype="application/pdf")
        response.headers["Content-Disposition"] = "attachment; filename=estimate.pdf"
        return response

    return blueprint
