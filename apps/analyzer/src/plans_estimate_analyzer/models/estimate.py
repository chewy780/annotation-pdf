"""Estimation models for epoxy flooring and cove base."""

from __future__ import annotations

from typing import Dict

from pydantic import BaseModel, Field

from .geometry import MeasurementPayload, CoveMeasurement, RoomMeasurement


class PricingConfig(BaseModel):
    """Editable pricing configuration exposed to the UI."""

    primer_sfg: float = Field(ge=0, default=1.00)
    broadcast_sfg: float = Field(ge=0, default=1.25)
    topcoat_sfg: float = Field(ge=0, default=1.10)
    cove_lf: float = Field(ge=0, default=3.50)
    labor_sfh: float = Field(ge=0, default=0.06)
    labor_rate: float = Field(ge=0, default=65.0)
    waste_pct: float = Field(ge=0, default=0.08)

    def materials_rate(self) -> float:
        return self.primer_sfg + self.broadcast_sfg + self.topcoat_sfg


class EstimateLineItem(BaseModel):
    """Single line item summary."""

    name: str
    quantity: float
    unit: str
    material_cost: float
    labor_hours: float
    labor_cost: float
    total_cost: float


class RoomEstimate(BaseModel):
    """Estimate per room."""

    room_id: str
    label: str
    measurement: RoomMeasurement
    line_items: list[EstimateLineItem]
    subtotal: float


class CoveEstimate(BaseModel):
    """Estimate per cove run."""

    cove_id: str
    label: str
    measurement: CoveMeasurement
    line_items: list[EstimateLineItem]
    subtotal: float


class EstimateSummary(BaseModel):
    """Aggregated estimate response."""

    pricing: PricingConfig
    rooms: list[RoomEstimate]
    coves: list[CoveEstimate]
    totals: Dict[str, float]


class EstimateRequest(BaseModel):
    """Request payload for /api/estimate."""

    payload: MeasurementPayload
    pricing: PricingConfig | None = None
