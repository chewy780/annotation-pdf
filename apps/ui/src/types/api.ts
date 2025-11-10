export type MeasurementUnit = 'ft' | 'm' | 'in';

export type CanvasPoint = {
  x: number;
  y: number;
};

export type Polygon = {
  points: CanvasPoint[];
  layer?: string;
  name?: string;
  elevation?: number;
};

export type Polyline = {
  points: CanvasPoint[];
  layer?: string;
  name?: string;
};

export type ScaleCalibration = {
  pixelDistance: number;
  referenceDistance: number;
  referenceUnit: MeasurementUnit;
};

export type RoomPolygonInput = {
  id: string;
  polygon: Polygon;
  calibration: ScaleCalibration;
};

export type CovePolylineInput = {
  id: string;
  polyline: Polyline;
  calibration: ScaleCalibration;
};

export type MeasurementPayload = {
  roomPolygons: RoomPolygonInput[];
  covePolylines: CovePolylineInput[];
  sheetName?: string;
  sheetIndex?: number;
  pdfAssetId?: string;
  metadata?: Record<string, string | number | null>;
};

export type AnalyzeMode = 'geometry' | 'pdf' | 'auto';

export type AnalyzeRequest = {
  mode: AnalyzeMode;
  payload: MeasurementPayload;
  pdfUrl?: string;
  pdfFilename?: string;
  includeOcr?: boolean;
  includeLayout?: boolean;
};

export type RoomMeasurement = {
  id: string;
  polygon: Polygon;
  square_feet: number;
  perimeter_feet: number;
  calibration: ScaleCalibration;
};

export type CoveMeasurement = {
  id: string;
  polyline: Polyline;
  linear_feet: number;
  calibration: ScaleCalibration;
};

export type AnalyzeResponse = {
  data: {
    rooms: RoomMeasurement[];
    coves: CoveMeasurement[];
    totals: {
      squareFeet: number;
      perimeterFeet: number;
      coveLinearFeet: number;
    };
    ocr?: Record<string, string>;
    layoutRegions?: Array<Record<string, string | number>>;
  };
  pdfMetadata?: Record<string, string | number>;
};

export type PricingConfig = {
  primer_sfg: number;
  broadcast_sfg: number;
  topcoat_sfg: number;
  cove_lf: number;
  labor_sfh: number;
  labor_rate: number;
  waste_pct: number;
};

export type EstimateRequest = {
  payload: MeasurementPayload;
  pricing?: PricingConfig;
};

export type EstimateLineItem = {
  name: string;
  quantity: number;
  unit: string;
  material_cost: number;
  labor_hours: number;
  labor_cost: number;
  total_cost: number;
};

export type RoomEstimate = {
  room_id: string;
  label: string;
  measurement: RoomMeasurement;
  line_items: EstimateLineItem[];
  subtotal: number;
};

export type CoveEstimate = {
  cove_id: string;
  label: string;
  measurement: CoveMeasurement;
  line_items: EstimateLineItem[];
  subtotal: number;
};

export type EstimateSummary = {
  pricing: PricingConfig;
  rooms: RoomEstimate[];
  coves: CoveEstimate[];
  totals: {
    materialCost: number;
    laborCost: number;
    subtotal: number;
  };
};
