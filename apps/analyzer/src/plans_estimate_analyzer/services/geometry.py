"""Geometry computation utilities.

The polygon conversion logic references floor-plan-segmentation-api's `segment_service`
representation while remaining lightweight.
"""

from __future__ import annotations

from typing import Sequence
from shapely.geometry import LineString, Polygon as ShapelyPolygon

from ..models.geometry import (
    CoveMeasurement,
    CovePolylineInput,
    MeasurementPayload,
    Point,
    Polygon,
    Polyline,
    RoomMeasurement,
    RoomPolygonInput,
    ScaleCalibration,
)


def _scale_point(point: Point, calibration: ScaleCalibration) -> tuple[float, float]:
    multiplier = calibration.to_feet_multiplier()
    return point.x * multiplier, point.y * multiplier


def _scale_points(points: Sequence[Point], calibration: ScaleCalibration) -> list[tuple[float, float]]:
    return [_scale_point(point, calibration) for point in points]


def compute_polygon_measurement(room: RoomPolygonInput) -> RoomMeasurement:
    """Compute area and perimeter for a polygon using shapely."""

    polygon = room.polygon
    calibration = room.calibration
    scaled_points = _scale_points(polygon.points, calibration)
    if len(scaled_points) < 3:
        raise ValueError("Polygon requires at least three points")

    shapely_polygon = ShapelyPolygon(scaled_points)
    if not shapely_polygon.is_valid:
        shapely_polygon = shapely_polygon.buffer(0)

    area_sqft = float(shapely_polygon.area)
    perimeter_feet = float(shapely_polygon.length)

    return RoomMeasurement(
        id=room.id,
        polygon=polygon,
        square_feet=area_sqft,
        perimeter_feet=perimeter_feet,
        calibration=calibration,
    )


def compute_polyline_measurement(cove: CovePolylineInput) -> CoveMeasurement:
    """Compute total length for a polyline."""

    polyline = cove.polyline
    calibration = cove.calibration
    scaled_points = _scale_points(polyline.points, calibration)
    line = LineString(scaled_points)
    return CoveMeasurement(
        id=cove.id,
        polyline=polyline,
        linear_feet=float(line.length),
        calibration=calibration,
    )


def summarise_measurements(
    rooms: Sequence[RoomMeasurement], coves: Sequence[CoveMeasurement]
) -> dict[str, float]:
    """Aggregate totals across rooms and coves."""

    total_sqft = sum(room.square_feet for room in rooms)
    total_perimeter_ft = sum(room.perimeter_feet for room in rooms)
    total_cove_lf = sum(cove.linear_feet for cove in coves)
    return {
        "squareFeet": total_sqft,
        "perimeterFeet": total_perimeter_ft,
        "coveLinearFeet": total_cove_lf,
    }


def compute_measurements_from_payload(
    payload: MeasurementPayload,
) -> tuple[list[RoomMeasurement], list[CoveMeasurement]]:
    """Compute measurements for all supplied polygons and polylines."""

    rooms = [compute_polygon_measurement(room) for room in payload.room_polygons]
    coves = [compute_polyline_measurement(cove) for cove in payload.cove_polylines]
    return rooms, coves
