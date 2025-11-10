import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import {
  AnalyzeResponse,
  EstimateSummary,
  MeasurementPayload,
  Polygon,
  Polyline,
  PricingConfig,
  ScaleCalibration,
} from '@/types/api';
import { getDefaultPricing } from '@/lib/api';
import {
  convertPointsToFeet,
  polygonAreaFeet,
  polygonPerimeterFeet,
  polylineLengthFeet,
} from '@/lib/geometry';

export type RoomDraft = {
  id: string;
  label: string;
  page: number;
  polygon: Polygon;
  feetPoints: Polygon['points'];
  areaSqft: number;
  perimeterFt: number;
  calibration: ScaleCalibration;
};

export type CoveDraft = {
  id: string;
  label: string;
  page: number;
  polyline: Polyline;
  feetPoints: Polyline['points'];
  linearFeet: number;
  calibration: ScaleCalibration;
};

type ProjectState = {
  pdfName?: string;
  pdfDataUrl?: string;
  pdfArrayBuffer?: ArrayBuffer;
  pageCount: number;
  activePage: number;
  payload: MeasurementPayload;
  rooms: RoomDraft[];
  coves: CoveDraft[];
  analyzeResult?: AnalyzeResponse['data'];
  estimate?: EstimateSummary;
  pricing: PricingConfig;
  buildingConnectedKey?: string;
  setPdf: (params: { name: string; dataUrl: string; arrayBuffer: ArrayBuffer; pages: number }) => void;
  setActivePage: (page: number) => void;
  upsertRoom: (room: {
    id: string;
    label?: string;
    page: number;
    polygon: Polygon;
    calibration: ScaleCalibration;
  }) => void;
  removeRoom: (id: string) => void;
  upsertCove: (cove: {
    id: string;
    label?: string;
    page: number;
    polyline: Polyline;
    calibration: ScaleCalibration;
  }) => void;
  removeCove: (id: string) => void;
  setPayload: (payload: MeasurementPayload) => void;
  setAnalyzeResult: (data: AnalyzeResponse['data'] | undefined) => void;
  setEstimate: (estimate: EstimateSummary | undefined) => void;
  setPricing: (pricing: Partial<PricingConfig>) => void;
  setBuildingConnectedKey: (key: string | undefined) => void;
  reset: () => void;
};

const initialState: Pick<
  ProjectState,
  | 'pdfName'
  | 'pdfDataUrl'
  | 'pageCount'
  | 'activePage'
  | 'payload'
  | 'rooms'
  | 'coves'
  | 'analyzeResult'
  | 'estimate'
  | 'pricing'
  | 'buildingConnectedKey'
> = {
  pdfName: undefined,
  pdfDataUrl: undefined,
  pdfArrayBuffer: undefined,
  pageCount: 0,
  activePage: 1,
  payload: {
    roomPolygons: [],
    covePolylines: [],
  },
  rooms: [],
  coves: [],
  analyzeResult: undefined,
  estimate: undefined,
  pricing: getDefaultPricing(),
  buildingConnectedKey: undefined,
};

export const useProjectStore = create<ProjectState>()(
  devtools((set, get) => ({
    ...initialState,
    setPdf: ({ name, dataUrl, arrayBuffer, pages }) =>
      set(() => ({
        pdfName: name,
        pdfDataUrl: dataUrl,
        pdfArrayBuffer: arrayBuffer,
        pageCount: pages,
        activePage: 1,
        payload: {
          roomPolygons: [],
          covePolylines: [],
        },
        rooms: [],
        coves: [],
        analyzeResult: undefined,
        estimate: undefined,
      })),
    setActivePage: (page) => set({ activePage: page }),
    upsertRoom: ({ id, label, page, polygon, calibration }) =>
      set((state) => {
        const areaSqft = polygonAreaFeet(polygon, calibration);
        const perimeterFt = polygonPerimeterFeet(polygon, calibration);
        const feetPoints = convertPointsToFeet(polygon.points, calibration);

        const roomDraft: RoomDraft = {
          id,
          label: label ?? `Room ${id}`,
          page,
          polygon,
          feetPoints,
          areaSqft,
          perimeterFt,
          calibration,
        };

        const existingIndex = state.rooms.findIndex((room) => room.id === id);
        const rooms =
          existingIndex >= 0
            ? state.rooms.map((room, idx) => (idx === existingIndex ? roomDraft : room))
            : [...state.rooms, roomDraft];

        const payloadRooms = [
          ...state.payload.roomPolygons.filter((room) => room.id !== id),
          {
            id,
            polygon: { ...polygon, name: roomDraft.label },
            calibration,
          },
        ];

        return {
          rooms,
          payload: {
            ...state.payload,
            roomPolygons: payloadRooms,
          },
          analyzeResult: undefined,
          estimate: undefined,
        };
      }),
    removeRoom: (id) =>
      set((state) => ({
        rooms: state.rooms.filter((room) => room.id !== id),
        payload: {
          ...state.payload,
          roomPolygons: state.payload.roomPolygons.filter((room) => room.id !== id),
        },
        analyzeResult: undefined,
        estimate: undefined,
      })),
    upsertCove: ({ id, label, page, polyline, calibration }) =>
      set((state) => {
        const linearFeet = polylineLengthFeet(polyline, calibration);
        const feetPoints = convertPointsToFeet(polyline.points, calibration);

        const coveDraft: CoveDraft = {
          id,
          label: label ?? `Cove ${id}`,
          page,
          polyline,
          feetPoints,
          linearFeet,
          calibration,
        };

        const existingIndex = state.coves.findIndex((cove) => cove.id === id);
        const coves =
          existingIndex >= 0
            ? state.coves.map((cove, idx) => (idx === existingIndex ? coveDraft : cove))
            : [...state.coves, coveDraft];

        const payloadCoves = [
          ...state.payload.covePolylines.filter((cove) => cove.id !== id),
          {
            id,
            polyline: { ...polyline, name: coveDraft.label },
            calibration,
          },
        ];

        return {
          coves,
          payload: {
            ...state.payload,
            covePolylines: payloadCoves,
          },
          analyzeResult: undefined,
          estimate: undefined,
        };
      }),
    removeCove: (id) =>
      set((state) => ({
        coves: state.coves.filter((cove) => cove.id !== id),
        payload: {
          ...state.payload,
          covePolylines: state.payload.covePolylines.filter((cove) => cove.id !== id),
        },
        analyzeResult: undefined,
        estimate: undefined,
      })),
    setPayload: (payload) =>
      set((state) => ({
        payload,
        rooms: state.rooms.filter((room) => payload.roomPolygons.some((r) => r.id === room.id)),
        coves: state.coves.filter((cove) => payload.covePolylines.some((c) => c.id === cove.id)),
        analyzeResult: undefined,
        estimate: undefined,
      })),
    setAnalyzeResult: (data) =>
      set(() => ({
        analyzeResult: data,
      })),
    setEstimate: (estimate) =>
      set(() => ({
        estimate,
      })),
    setPricing: (pricing) =>
      set((state) => ({
        pricing: {
          ...state.pricing,
          ...pricing,
        },
      })),
    setBuildingConnectedKey: (key) =>
      set(() => ({
        buildingConnectedKey: key,
      })),
    reset: () =>
      set((state) => ({
        ...initialState,
        pricing: state.pricing,
        buildingConnectedKey: state.buildingConnectedKey,
      })),
  })),
);

export const selectMeasurementPayload = (state: ProjectState) => state.payload;
export const selectRooms = (state: ProjectState) => state.rooms;
export const selectCoves = (state: ProjectState) => state.coves;
export const selectPricing = (state: ProjectState) => state.pricing;
export const selectAnalyzeResult = (state: ProjectState) => state.analyzeResult;
export const selectEstimate = (state: ProjectState) => state.estimate;
export const selectActivePage = (state: ProjectState) => state.activePage;
