"""Plans Estimate Analyzer package.

This module bootstraps the Flask application factory used by the analyzer service.
Core logic draws from the floor-plan-segmentation-api project and integrates OCR utilities
from engineering-drawing-extractor as well as PDF parsing helpers from PDF-Extract-Kit.
"""

from .app import create_app

__all__ = ["create_app"]
