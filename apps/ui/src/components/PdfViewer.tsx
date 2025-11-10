/* eslint-disable react-hooks/exhaustive-deps */
'use client';

// Measurement canvas and calibration workflows are adapted from elstruck/pdf-takeoff.

import { useEffect, useMemo, useState } from 'react';
import { Ruler, Move, MousePointer2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { usePdfHandler } from '@/hooks/usePdfHandler';
import {
  CanvasPoint,
  MeasurementUnit,
  Polygon,
  Polyline,
  ScaleCalibration,
} from '@/types/api';
import { useProjectStore, selectActivePage } from '@/store/projectStore';

type Tool = 'room' | 'cove';

type CalibrationMap = Record<number, ScaleCalibration>;

const measurementUnitOptions: { value: MeasurementUnit; label: string }[] = [
  { value: 'ft', label: 'Feet' },
  { value: 'm', label: 'Meters' },
  { value: 'in', label: 'Inches' },
];

const TOOL_COLORS: Record<Tool, string> = {
  room: '#2563eb',
  cove: '#f97316',
};

function distanceBetween(a: CanvasPoint, b: CanvasPoint): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

export function PdfViewer() {
  const pdfArrayBuffer = useProjectStore((state) => state.pdfArrayBuffer);
  const pageCount = useProjectStore((state) => state.pageCount);
  const rooms = useProjectStore((state) => state.rooms);
  const coves = useProjectStore((state) => state.coves);
  const setActivePage = useProjectStore((state) => state.setActivePage);
  const upsertRoom = useProjectStore((state) => state.upsertRoom);
  const removeRoom = useProjectStore((state) => state.removeRoom);
  const upsertCove = useProjectStore((state) => state.upsertCove);
  const removeCove = useProjectStore((state) => state.removeCove);
  const activePage = useProjectStore(selectActivePage);

  const [tool, setTool] = useState<Tool>('room');
  const [measurementUnit, setMeasurementUnit] = useState<MeasurementUnit>('ft');
  const [actualLength, setActualLength] = useState<string>('');
  const [isSettingScale, setIsSettingScale] = useState(false);
  const [scaleReference, setScaleReference] = useState<CanvasPoint | null>(null);
  const [calibrations, setCalibrations] = useState<CalibrationMap>({});
  const [currentPath, setCurrentPath] = useState<CanvasPoint[]>([]);
  const [hoverPoint, setHoverPoint] = useState<CanvasPoint | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const {
    pdfCanvasRef,
    annotationCanvasRef,
    loadPdf,
    renderPdfPage,
    drawAnnotations,
    getCanvasPoint,
    pageCount: detectedPageCount,
    setCurrentPage,
  } = usePdfHandler();

  useEffect(() => {
    if (pdfArrayBuffer) {
      void loadPdf(pdfArrayBuffer);
    }
  }, [pdfArrayBuffer, loadPdf]);

  useEffect(() => {
    if (detectedPageCount && detectedPageCount !== pageCount) {
      // sync store page count if needed
      // intentionally left blank: store already tracks pages during upload
    }
  }, [detectedPageCount, pageCount]);

  useEffect(() => {
    void renderPdfPage(activePage);
    setCurrentPage(activePage);
    setCurrentPath([]);
    setHoverPoint(null);
    setMessage(null);
  }, [activePage, renderPdfPage, setCurrentPage]);

  const currentCalibration = calibrations[activePage] ?? null;

  const pageRooms = useMemo(
    () => rooms.filter((room) => room.page === activePage),
    [rooms, activePage],
  );
  const pageCoves = useMemo(
    () => coves.filter((cove) => cove.page === activePage),
    [coves, activePage],
  );

  useEffect(() => {
    const paths = [
      ...pageRooms.map((room) => ({
        points: room.polygon.points,
        stroke: TOOL_COLORS.room,
        closePath: true,
        label: `${room.label} (${room.areaSqft.toFixed(2)} sf)`,
      })),
      ...pageCoves.map((cove) => ({
        points: cove.polyline.points,
        stroke: TOOL_COLORS.cove,
        closePath: false,
        label: `${cove.label} (${cove.linearFeet.toFixed(2)} lf)`,
      })),
    ];

    if (currentPath.length > 0) {
      const previewPoints = hoverPoint ? [...currentPath, hoverPoint] : currentPath;
      paths.push({
        points: previewPoints,
        stroke: '#22d3ee',
        closePath: tool === 'room' && previewPoints.length > 2,
        label:
          tool === 'room'
            ? `Room draft (${previewPoints.length} pts)`
            : `Cove draft (${previewPoints.length} pts)`,
      });
    }

    drawAnnotations(paths);
  }, [pageRooms, pageCoves, tool, currentPath, hoverPoint, drawAnnotations]);

  const handlePointAppend = (point: CanvasPoint) => {
    if (!currentCalibration && !isSettingScale) {
      setMessage('Set scale before capturing measurements.');
      return;
    }
    setMessage(null);
    setCurrentPath((prev) => [...prev, point]);
  };

  const finalizeMeasurement = () => {
    if (!currentCalibration) {
      setMessage('Calibrate the current sheet before saving measurements.');
      return;
    }
    if (tool === 'room' && currentPath.length < 3) {
      setMessage('Room polygons require at least 3 points.');
      return;
    }
    if (tool === 'cove' && currentPath.length < 2) {
      setMessage('Cove polylines require at least 2 points.');
      return;
    }

    const id = crypto.randomUUID();
    if (tool === 'room') {
      const label = `Room ${rooms.length + 1}`;
      const polygon: Polygon = { points: currentPath };
      upsertRoom({
        id,
        label,
        page: activePage,
        polygon,
        calibration: currentCalibration,
      });
    } else {
      const label = `Cove ${coves.length + 1}`;
      const polyline: Polyline = { points: currentPath };
      upsertCove({
        id,
        label,
        page: activePage,
        polyline,
        calibration: currentCalibration,
      });
    }

    setCurrentPath([]);
    setHoverPoint(null);
  };

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const point = getCanvasPoint(event.nativeEvent);
    if (!point) return;

    if (isSettingScale) {
      if (!actualLength) {
        setMessage('Enter the real-world length before calibrating.');
        return;
      }
      if (!scaleReference) {
        setScaleReference(point);
        setMessage('Select the second point for scale calibration.');
        return;
      }

      const pixelDistance = distanceBetween(scaleReference, point);
      const referenceDistance = parseFloat(actualLength);
      if (Number.isNaN(referenceDistance) || referenceDistance <= 0) {
        setMessage('Reference length must be a positive number.');
        return;
      }

      const calibration: ScaleCalibration = {
        pixelDistance,
        referenceDistance,
        referenceUnit: measurementUnit,
      };
      setCalibrations((prev) => ({
        ...prev,
        [activePage]: calibration,
      }));
      setIsSettingScale(false);
      setScaleReference(null);
      setMessage('Scale calibrated. Measurements will be recorded in feet.');
      return;
    }

    handlePointAppend(point);
  };

  const handleMouseMove = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (currentPath.length === 0) return;
    const point = getCanvasPoint(event.nativeEvent);
    if (!point) return;
    setHoverPoint(point);
  };

  const handleMouseLeave = () => {
    setHoverPoint(null);
  };

  const undoLastPoint = () => {
    setCurrentPath((prev) => prev.slice(0, -1));
  };

  const resetCurrentDrawing = () => {
    setCurrentPath([]);
    setHoverPoint(null);
  };

  const calibrationSummary = currentCalibration
    ? `${currentCalibration.referenceDistance} ${currentCalibration.referenceUnit} = ${currentCalibration.pixelDistance.toFixed(
        2,
      )} px`
    : 'Not set';

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-background p-4 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="text-sm font-medium text-muted-foreground">
            Scale: <span className="text-foreground">{calibrationSummary}</span>
          </div>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              placeholder="Known length"
              value={actualLength}
              onChange={(event) => setActualLength(event.target.value)}
              className="w-28"
            />
            <Select
              value={measurementUnit}
              onValueChange={(value) => setMeasurementUnit(value as MeasurementUnit)}
            >
              <SelectTrigger className="w-28">
                <SelectValue placeholder="Units" />
              </SelectTrigger>
              <SelectContent>
                {measurementUnitOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant={isSettingScale ? 'secondary' : 'outline'}
              onClick={() => {
                setIsSettingScale(true);
                setScaleReference(null);
                setMessage('Click two points along the known dimension.');
              }}
            >
              <Ruler className="mr-2 h-4 w-4" />
              Calibrate
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={tool === 'room' ? 'default' : 'outline'}
            onClick={() => {
              setTool('room');
              resetCurrentDrawing();
            }}
          >
            <Move className="mr-2 h-4 w-4" />
            Room
          </Button>
          <Button
            variant={tool === 'cove' ? 'default' : 'outline'}
            onClick={() => {
              setTool('cove');
              resetCurrentDrawing();
            }}
          >
            <MousePointer2 className="mr-2 h-4 w-4" />
            Cove Base
          </Button>
        </div>
        <div className="flex items-center gap-2 sm:ml-auto">
          <Button
            variant="outline"
            disabled={activePage === 1}
            onClick={() => setActivePage(Math.max(1, activePage - 1))}
          >
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {activePage} of {pageCount || detectedPageCount || 1}
          </span>
          <Button
            variant="outline"
            disabled={
              pageCount ? activePage === pageCount : activePage === detectedPageCount
            }
            onClick={() =>
              setActivePage(
                Math.min(
                  pageCount || detectedPageCount || 1,
                  activePage + 1,
                ),
              )
            }
          >
            Next
          </Button>
        </div>
      </div>

      {message && (
        <div className="rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-700">
          {message}
        </div>
      )}

      <div className="relative inline-block max-w-full overflow-auto rounded-lg border bg-white shadow">
        <canvas ref={pdfCanvasRef} className="block" />
        <canvas
          ref={annotationCanvasRef}
          className="absolute inset-0 cursor-crosshair"
          onClick={handleCanvasClick}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        />
      </div>

  <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          onClick={undoLastPoint}
          disabled={currentPath.length === 0}
        >
          Undo point
        </Button>
        <Button
          variant="outline"
          onClick={resetCurrentDrawing}
          disabled={currentPath.length === 0}
        >
          Cancel shape
        </Button>
        <Button
          onClick={finalizeMeasurement}
          disabled={tool === 'room' ? currentPath.length < 3 : currentPath.length < 2}
        >
          {tool === 'room' ? 'Save Room' : 'Save Cove'}
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border bg-background p-4 shadow-sm">
          <h3 className="text-lg font-semibold">Rooms on page {activePage}</h3>
          <div className="mt-3 flex flex-col gap-2">
            {pageRooms.length === 0 && (
              <p className="text-sm text-muted-foreground">No rooms captured yet.</p>
            )}
            {pageRooms.map((room) => (
              <div
                key={room.id}
                className="flex items-center justify-between rounded-md border bg-white px-3 py-2 text-sm"
              >
                <div>
                  <div className="font-medium text-foreground">{room.label}</div>
                  <div className="text-muted-foreground">
                    {room.areaSqft.toFixed(2)} sf · {room.perimeterFt.toFixed(2)} lf
                  </div>
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => removeRoom(room.id)}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border bg-background p-4 shadow-sm">
          <h3 className="text-lg font-semibold">Cove runs on page {activePage}</h3>
          <div className="mt-3 flex flex-col gap-2">
            {pageCoves.length === 0 && (
              <p className="text-sm text-muted-foreground">No cove base polylines yet.</p>
            )}
            {pageCoves.map((cove) => (
              <div
                key={cove.id}
                className="flex items-center justify-between rounded-md border bg-white px-3 py-2 text-sm"
              >
                <div>
                  <div className="font-medium text-foreground">{cove.label}</div>
                  <div className="text-muted-foreground">
                    {cove.linearFeet.toFixed(2)} lf
                  </div>
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => removeCove(cove.id)}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );