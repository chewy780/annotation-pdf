"""Application settings and pricing defaults.

This module adapts the configuration style used in floor-plan-segmentation-api (Config class)
but leverages Pydantic for type-safe settings management.
"""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Dict

from pydantic import Field
from pydantic_settings import BaseSettings


DEFAULT_PRICING: Dict[str, float] = {
    "primer_sfg": 1.00,
    "broadcast_sfg": 1.25,
    "topcoat_sfg": 1.10,
    "cove_lf": 3.50,
    "labor_sfh": 0.06,
    "labor_rate": 65.0,
    "waste_pct": 0.08,
}


class AppSettings(BaseSettings):
    """Environment driven settings.

    Inspired by `floor-plan-segmentation-api/app/config/config.py` but modernized.
    """

    environment: str = Field(default="development", alias="ENVIRONMENT")
    debug: bool = Field(default=True, alias="DEBUG")
    storage_dir: Path = Field(default=Path("/tmp/plans-estimate"), alias="STORAGE_DIR")
    pdf_render_dpi: int = Field(default=300, alias="PDF_RENDER_DPI")
    building_connected_api_key: str | None = Field(
        default=None, alias="BUILDING_CONNECTED_API_KEY"
    )
    default_pricing: Dict[str, float] = Field(default_factory=lambda: DEFAULT_PRICING.copy())

    model_config = {
        "case_sensitive": False,
        "env_file": (".env",),
        "env_file_encoding": "utf-8",
        "populate_by_name": True,
    }

    @property
    def analyzer_data_dir(self) -> Path:
        self.storage_dir.mkdir(parents=True, exist_ok=True)
        return self.storage_dir


@lru_cache
def get_settings() -> AppSettings:
    """Cached settings accessor."""

    return AppSettings()
