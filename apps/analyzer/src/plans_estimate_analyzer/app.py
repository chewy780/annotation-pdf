"""Flask application factory for the analyzer service.

Closely follows the structure of `floor-plan-segmentation-api/app.py` while trimming unused
routes and adding new estimation-centric endpoints.
"""

from __future__ import annotations

from flask import Flask
from flask_cors import CORS
from loguru import logger

from .api.router import register_blueprints
from .config.settings import AppSettings, get_settings


def create_app(settings: AppSettings | None = None) -> Flask:
    """Create and configure the Flask application."""

    app_settings = settings or get_settings()
    app = Flask(__name__)
    app.config["JSON_SORT_KEYS"] = False
    app.config["ENVIRONMENT"] = app_settings.environment
    app.config["DEBUG"] = app_settings.debug

    CORS(app, resources={r"/api/*": {"origins": "*"}})

    register_blueprints(app, app_settings)

    logger.info(
        "Analyzer service initialised",
        environment=app_settings.environment,
        storage=str(app_settings.analyzer_data_dir),
    )

    return app
