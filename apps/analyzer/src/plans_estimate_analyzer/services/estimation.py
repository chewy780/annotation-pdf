"""Estimation logic for epoxy flooring systems."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable

from ..models.estimate import (
    CoveEstimate,
    EstimateLineItem,
    EstimateSummary,
    PricingConfig,
    RoomEstimate,
)
from ..models.geometry import CoveMeasurement, RoomMeasurement


@dataclass
class EstimateTotals:
    material_cost: float = 0.0
    labor_cost: float = 0.0
    subtotal: float = 0.0
    total_waste_sqft: float = 0.0


def _round_currency(value: float) -> float:
    return round(value, 2)


def estimate_room(
    measurement: RoomMeasurement, pricing: PricingConfig, label: str | None = None
) -> RoomEstimate:
    """Create line items for a room using default epoxy workflow."""

    area_with_waste = measurement.square_feet * (1 + pricing.waste_pct)
    material_rate = pricing.materials_rate()
    material_cost = _round_currency(area_with_waste * material_rate)
    labor_hours = measurement.square_feet * pricing.labor_sfh
    labor_cost = _round_currency(labor_hours * pricing.labor_rate)
    subtotal = _round_currency(material_cost + labor_cost)

    line_items = [
        EstimateLineItem(
            name="Epoxy System",
            quantity=area_with_waste,
            unit="SF",
            material_cost=material_cost,
            labor_hours=round(labor_hours, 2),
            labor_cost=labor_cost,
            total_cost=subtotal,
        )
    ]

    return RoomEstimate(
        room_id=measurement.id,
        label=label or measurement.polygon.name or f"Room {measurement.id}",
        measurement=measurement,
        line_items=line_items,
        subtotal=subtotal,
    )


def estimate_cove(
    measurement: CoveMeasurement, pricing: PricingConfig, label: str | None = None
) -> CoveEstimate:
    """Create line item for cove base run."""

    material_cost = _round_currency(measurement.linear_feet * pricing.cove_lf)
    labor_hours = measurement.linear_feet * pricing.labor_sfh
    labor_cost = _round_currency(labor_hours * pricing.labor_rate)
    subtotal = _round_currency(material_cost + labor_cost)

    line_items = [
        EstimateLineItem(
            name="Cove Base",
            quantity=measurement.linear_feet,
            unit="LF",
            material_cost=material_cost,
            labor_hours=round(labor_hours, 2),
            labor_cost=labor_cost,
            total_cost=subtotal,
        )
    ]

    return CoveEstimate(
        cove_id=measurement.id,
        label=label or measurement.polyline.name or f"Cove {measurement.id}",
        measurement=measurement,
        line_items=line_items,
        subtotal=subtotal,
    )


def summarise_estimate(
    rooms: Iterable[RoomEstimate],
    coves: Iterable[CoveEstimate],
    pricing: PricingConfig,
) -> EstimateSummary:
    """Aggregate totals over rooms and coves."""

    room_list = list(rooms)
    cove_list = list(coves)

    material_total = sum(
        item.material_cost for room in room_list for item in room.line_items
    ) + sum(item.material_cost for cove in cove_list for item in cove.line_items)

    labor_total = sum(
        item.labor_cost for room in room_list for item in room.line_items
    ) + sum(item.labor_cost for cove in cove_list for item in cove.line_items)

    subtotal = sum(room.subtotal for room in room_list) + sum(cove.subtotal for cove in cove_list)

    totals = {
        "materialCost": _round_currency(material_total),
        "laborCost": _round_currency(labor_total),
        "subtotal": _round_currency(subtotal),
    }

    return EstimateSummary(
        pricing=pricing,
        rooms=room_list,
        coves=cove_list,
        totals=totals,
    )
