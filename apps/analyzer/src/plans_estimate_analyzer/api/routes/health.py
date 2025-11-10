"""Health endpoints."""

from __future__ import annotations

from datetime import datetime, timezone

from flask import Blueprint, jsonify

from ...config.settings import AppSettings


def create_health_blueprint(settings: AppSettings) -> Blueprint:
    """Create blueprint with service metadata."""

    blueprint = Blueprint("health", __name__)

    @blueprint.get("/health")
    def healthcheck() -> tuple[dict[str, object], int]:
        return (
            jsonify(
                {
                    "status": "ok",
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                    "environment": settings.environment,
                    "pdfRenderDpi": settings.pdf_render_dpi,
                }
            ),
            200,
        )

    return blueprint
