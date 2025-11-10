"""Estimation endpoint."""

from __future__ import annotations

from http import HTTPStatus
from typing import Any

from flask import Blueprint, jsonify, request
from pydantic import ValidationError

from ...config.settings import AppSettings
from ...models.estimate import EstimateRequest, PricingConfig
from ...services.estimation import estimate_cove, estimate_room, summarise_estimate
from ...services.geometry import compute_measurements_from_payload


def create_estimate_blueprint(settings: AppSettings) -> Blueprint:
    """Create blueprint for estimation endpoints."""

    blueprint = Blueprint("estimate", __name__)

    @blueprint.post("/estimate")
    def estimate_route():
        payload_obj: dict[str, Any] | None = request.get_json(silent=True)
        if payload_obj is None:
            return jsonify({"error": "JSON body required"}), HTTPStatus.BAD_REQUEST

        try:
            estimate_request = EstimateRequest.model_validate(payload_obj)
        except ValidationError as exc:
            return jsonify({"error": "Invalid request", "details": exc.errors()}), HTTPStatus.BAD_REQUEST

        pricing = estimate_request.pricing or PricingConfig.model_validate(
            settings.default_pricing
        )

        rooms_measurements, coves_measurements = compute_measurements_from_payload(
            estimate_request.payload
        )

        room_estimates = [estimate_room(room, pricing) for room in rooms_measurements]
        cove_estimates = [estimate_cove(cove, pricing) for cove in coves_measurements]

        summary = summarise_estimate(room_estimates, cove_estimates, pricing)

        return jsonify({"data": summary.model_dump(mode="json")}), HTTPStatus.OK

    return blueprint
