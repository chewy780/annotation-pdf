"""Integration endpoints."""

from __future__ import annotations

from http import HTTPStatus
from typing import Any

from flask import Blueprint, jsonify, request
from pydantic import BaseModel, ValidationError

from ...config.settings import AppSettings
from ...integrations.building_connected import BuildingConnectedClient


class BuildingConnectedRequest(BaseModel):
    project_id: str
    payload: dict[str, Any]
    api_key: str | None = None


def create_integrations_blueprint(settings: AppSettings) -> Blueprint:
    blueprint = Blueprint("integrations", __name__)
    client = BuildingConnectedClient(settings)

    @blueprint.post("/bc/attach")
    def attach_to_building_connected():
        body = request.get_json(silent=True)
        if body is None:
            return jsonify({"error": "JSON body required"}), HTTPStatus.BAD_REQUEST

        try:
            bc_request = BuildingConnectedRequest.model_validate(body)
        except ValidationError as exc:
            return jsonify({"error": "Invalid request", "details": exc.errors()}), HTTPStatus.BAD_REQUEST

        if not client.is_configured(bc_request.api_key):
            return jsonify({"error": "BuildingConnected API key not set"}), HTTPStatus.BAD_REQUEST

        response = client.upload_estimate(
            bc_request.project_id, bc_request.payload, api_key=bc_request.api_key
        )
        return jsonify({"data": response}), HTTPStatus.OK

    return blueprint
