"""BuildingConnected integration stub.

This mirrors the external API integration style used across floor-plan-segmentation-api.
"""

from __future__ import annotations

import json
from typing import Any

import requests

from ..config.settings import AppSettings


class BuildingConnectedClient:
    """Minimal client with pluggable API key."""

    def __init__(self, settings: AppSettings):
        self._settings = settings
        self._base_url = "https://api.buildingconnected.com/v2"

    def is_configured(self, api_key: str | None = None) -> bool:
        return bool(api_key or self._settings.building_connected_api_key)

    def upload_estimate(
        self, project_id: str, estimate_payload: dict[str, Any], api_key: str | None = None
    ) -> dict[str, Any]:
        """Upload estimate payload to BuildingConnected.

        The implementation intentionally mirrors the HTTP pattern seen in the reference project.
        """

        token = api_key or self._settings.building_connected_api_key
        if not token:
            raise RuntimeError("BuildingConnected API key missing")

        headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        }
        response = requests.post(
            f"{self._base_url}/projects/{project_id}/attachments",
            headers=headers,
            data=json.dumps(estimate_payload),
            timeout=30,
        )
        response.raise_for_status()
        return response.json()
