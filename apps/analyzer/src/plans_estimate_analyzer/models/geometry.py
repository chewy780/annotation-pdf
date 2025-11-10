"""Geometry data models derived from pdf-takeoff measurement schema.

The point definitions mirror the objects emitted by the Next.js canvas overlay.
"""

from __future__ import annotations

from enum import Enum
from typing import Literal

from pydantic import BaseModel, Field


class MeasurementUnit(str, Enum):
    """Supported measurement units."""

    FEET = "ft"
    METERS = "m"
    INCHES = "in"


class Point(BaseModel):
    """2D cartesian coordinate in canvas space (pixels)."""

    x: float
    y: float


class ScaledPoint(Point):
    """Coordinate expressed in the calibrated unit system (feet by default)."""

    unit: MeasurementUnit = MeasurementUnit.FEET


class Polygon(BaseModel):
    """Closed polygon region representing a room takeoff."""

    points: list[Point] = Field(min_length=3)
    layer: str | None = None
    name: str | None = None
    elevation: float | None = None


class Polyline(BaseModel):
    """Polyline representing cove base or linear features."""

    points: list[Point] = Field(min_length=2)
    layer: str | None = None
    name: str | None = None


class ScaleCalibration(BaseModel):
    """Scale calibration linking pixel distance to real distance."""

    pixel_distance: float = Field(gt=0)
    reference_distance: float = Field(gt=0)
    reference_unit: MeasurementUnit = MeasurementUnit.FEET

    def to_feet_multiplier(self) -> float:
        """Return multiplier that converts pixels to feet."""

        unit_scale = {
            MeasurementUnit.FEET: 1.0,
            MeasurementUnit.METERS: 3.28084,
            MeasurementUnit.INCHES: 1 / 12,
        }
        return (self.reference_distance * unit_scale[self.reference_unit]) / self.pixel_distance


class RoomPolygonInput(BaseModel):
    """Raw input polygon before measurement is computed."""

    id: str
    polygon: Polygon
    calibration: ScaleCalibration


class CovePolylineInput(BaseModel):
    """Raw input polyline before measurement is computed."""

    id: str
    polyline: Polyline
    calibration: ScaleCalibration


class RoomMeasurement(BaseModel):
    """Computed area/perimeter for a single room polygon."""

    id: str
    polygon: Polygon
    square_feet: float
    perimeter_feet: float
    calibration: ScaleCalibration


class CoveMeasurement(BaseModel):
    """Computed length for a cove base polyline."""

    id: str
    polyline: Polyline
    linear_feet: float
    calibration: ScaleCalibration


class MeasurementPayload(BaseModel):
    """Payload for analysis operations coming from the UI."""

    room_polygons: list[RoomPolygonInput] = Field(default_factory=list, alias="roomPolygons")
    cove_polylines: list[CovePolylineInput] = Field(default_factory=list, alias="covePolylines")
    sheet_name: str | None = None
    sheet_index: int | None = None
    pdf_asset_id: str | None = None
    metadata: dict[str, str | float | int | None] = Field(default_factory=dict)


class AnalyzeMode(str, Enum):
    """Available analysis modes."""

    GEOMETRY = "geometry"
    PDF = "pdf"
    AUTO = "auto"


class AnalyzeRequest(BaseModel):
    """Request contract for /api/analyze."""

    mode: AnalyzeMode = AnalyzeMode.GEOMETRY
    payload: MeasurementPayload
    pdf_url: str | None = None
    pdf_filename: str | None = None
    include_ocr: bool = False
    include_layout: bool = False


class AnalyzeResponse(BaseModel):
    """Response contract summarising room takeoffs."""

    rooms: list[RoomMeasurement]
    coves: list[CoveMeasurement]
    totals: dict[str, float]
    ocr: dict[str, str] | None = None
    layout_regions: list[dict[str, float | str]] | None = None
