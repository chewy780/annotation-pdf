"""YOLOplan integration stub.

Provides hook points to integrate the DynMEP/YOLOplan detectors in the future.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List


class YoloPlanStub:
    """Deferred loader for YOLOplan models."""

    def __init__(self, weights_path: str | None = None):
        self.weights_path = weights_path
        self._model_loaded = False

    def available(self) -> bool:
        """Return True if weights path exists on disk."""

        return bool(self.weights_path and Path(self.weights_path).exists())

    def load(self) -> None:
        """Stub load method. Placeholder for wiring YOLOplan."""

        if not self.available():
            raise FileNotFoundError("YOLOplan weights not found")
        self._model_loaded = True

    def detect_rooms(self, image_path: Path) -> List[Dict[str, Any]]:
        """Placeholder detection; returns empty list until models are wired."""

        if not self._model_loaded:
            return []
        # Integration point: call YOLOplan inference script once configured.
        return []
