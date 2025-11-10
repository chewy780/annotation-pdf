import { CanvasPoint, MeasurementUnit, Polygon, Polyline, ScaleCalibration } from '@/types/api';

const UNIT_TO_FEET: Record<MeasurementUnit, number> = {
  ft: 1,
  m: 3.28084,
  in: 1 / 12,
};

export function pixelsToFeet(calibration: ScaleCalibration, pixels: number): number {
  const unitScale = UNIT_TO_FEET[calibration.referenceUnit];
  const measurementUnits = calibration.referenceDistance / calibration.pixelDistance * pixels;
  return measurementUnits * unitScale;
}

export function convertPointToFeet(point: CanvasPoint, calibration: ScaleCalibration): CanvasPoint {
  return {
    x: pixelsToFeet(calibration, point.x),
    y: pixelsToFeet(calibration, point.y),
  };
}

export function convertPointsToFeet(
  points: CanvasPoint[],
  calibration: ScaleCalibration,
): CanvasPoint[] {
  return points.map((point) => convertPointToFeet(point, calibration));
}

export function polylineLengthFeet(polyline: Polyline, calibration: ScaleCalibration): number {
  let length = 0;
  for (let i = 0; i < polyline.points.length - 1; i += 1) {
    const p1 = polyline.points[i];
    const p2 = polyline.points[i + 1];
    const dx = pixelsToFeet(calibration, p2.x - p1.x);
    const dy = pixelsToFeet(calibration, p2.y - p1.y);
    length += Math.sqrt(dx * dx + dy * dy);
  }
  return Number(length.toFixed(2));
}

export function polygonAreaFeet(polygon: Polygon, calibration: ScaleCalibration): number {
  if (polygon.points.length < 3) {
    return 0;
  }
  let area = 0;
  for (let i = 0; i < polygon.points.length; i += 1) {
    const j = (i + 1) % polygon.points.length;
    const p1 = polygon.points[i];
    const p2 = polygon.points[j];
    area += p1.x * p2.y - p2.x * p1.y;
  }
  const pixelArea = Math.abs(area) / 2;
  const unitConversion = UNIT_TO_FEET[calibration.referenceUnit];
  const unitArea = (calibration.referenceDistance / calibration.pixelDistance) ** 2;
  const squareFeet = pixelArea * unitArea * unitConversion * unitConversion;
  return Number(squareFeet.toFixed(2));
}

export function polygonPerimeterFeet(polygon: Polygon, calibration: ScaleCalibration): number {
  if (polygon.points.length < 2) {
    return 0;
  }
  let perimeter = 0;
  for (let i = 0; i < polygon.points.length; i += 1) {
    const j = (i + 1) % polygon.points.length;
    const p1 = polygon.points[i];
    const p2 = polygon.points[j];
    const dx = pixelsToFeet(calibration, p2.x - p1.x);
    const dy = pixelsToFeet(calibration, p2.y - p1.y);
    perimeter += Math.sqrt(dx * dx + dy * dy);
  }
  return Number(perimeter.toFixed(2));
}
