"""Blueprint registration utilities.

This module adapts the blueprint pattern from floor-plan-segmentation-api by collecting route
modules in a central location.
"""

from __future__ import annotations

from flask import Flask

from ..config.settings import AppSettings
from .routes.analyze import create_analyze_blueprint
from .routes.estimate import create_estimate_blueprint
from .routes.export import create_export_blueprint
from .routes.health import create_health_blueprint
from .routes.integrations import create_integrations_blueprint


def register_blueprints(app: Flask, settings: AppSettings) -> None:
    """Attach all API blueprints under the `/api` namespace."""

    app.register_blueprint(create_health_blueprint(settings), url_prefix="/api")
    app.register_blueprint(create_analyze_blueprint(settings), url_prefix="/api")
    app.register_blueprint(create_estimate_blueprint(settings), url_prefix="/api")
    app.register_blueprint(create_export_blueprint(settings), url_prefix="/api")
    app.register_blueprint(create_integrations_blueprint(settings), url_prefix="/api")
