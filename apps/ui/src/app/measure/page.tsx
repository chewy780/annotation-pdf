'use client';

import { useTransition, useState } from 'react';
import Link from 'next/link';
import { GaugeCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PdfViewer } from '@/components/PdfViewer';
import { analyzeBlueprint } from '@/lib/api';
import {
  useProjectStore,
  selectMeasurementPayload,
  selectAnalyzeResult,
  selectRooms,
  selectCoves,
} from '@/store/projectStore';

export default function MeasurePage() {
  const payload = useProjectStore(selectMeasurementPayload);
  const rooms = useProjectStore(selectRooms);
  const coves = useProjectStore(selectCoves);
  const analyzeResult = useProjectStore(selectAnalyzeResult);
  const setAnalyzeResult = useProjectStore((state) => state.setAnalyzeResult);

  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const runAnalyzer = () => {
    if (payload.roomPolygons.length === 0 && payload.covePolylines.length === 0) {
      setError('Add at least one room polygon or cove polyline before running analysis.');
      return;
    }

    setError(null);
    startTransition(async () => {
      try {
        const data = await analyzeBlueprint({
          mode: 'geometry',
          payload,
          includeOcr: true,
          includeLayout: true,
        });
        setAnalyzeResult(data);
      } catch (analyzeError) {
        console.error(analyzeError);
        setError('Analyzer request failed. Ensure the analyzer service is running on port 8000.');
      }
    });
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-10 px-6 py-12">
      <section className="rounded-2xl border bg-background p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-foreground">Measure sheets</h1>
            <p className="text-sm text-muted-foreground">
              Measurement tools originate from pdf-takeoff and save coordinates in feet after
              calibration. Use the analyzer to confirm square footage and linear footage.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={runAnalyzer} disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Syncing…
                </>
              ) : (
                <>
                  <GaugeCircle className="mr-2 h-4 w-4" />
                  Sync with analyzer
                </>
              )}
            </Button>
            <Button variant="default" asChild>
              <Link href="/estimate">Next: Estimate</Link>
            </Button>
          </div>
        </div>
        {error && (
          <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}
        <div className="mt-6">
          <PdfViewer />
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-foreground">Captured rooms</h2>
          <p className="text-sm text-muted-foreground">
            Stored in feet after calibration and prepared for analyzer payload submission.
          </p>
          <ul className="mt-4 space-y-3 text-sm">
            {rooms.length === 0 && <li className="text-muted-foreground">No rooms yet.</li>}
            {rooms.map((room) => (
              <li key={room.id} className="rounded-md border bg-background px-3 py-2">
                <div className="font-medium text-foreground">{room.label}</div>
                <div className="text-muted-foreground">
                  {room.areaSqft.toFixed(2)} sf · {room.perimeterFt.toFixed(2)} lf
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-foreground">Captured cove base</h2>
          <p className="text-sm text-muted-foreground">
            Polyline runs used for LF takeoffs and cove pricing.
          </p>
          <ul className="mt-4 space-y-3 text-sm">
            {coves.length === 0 && <li className="text-muted-foreground">No cove runs yet.</li>}
            {coves.map((cove) => (
              <li key={cove.id} className="rounded-md border bg-background px-3 py-2">
                <div className="font-medium text-foreground">{cove.label}</div>
                <div className="text-muted-foreground">{cove.linearFeet.toFixed(2)} lf</div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {analyzeResult && (
        <section className="rounded-2xl border bg-background p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-foreground">Analyzer totals</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border bg-white p-4 text-sm">
              <div className="text-muted-foreground">Square feet</div>
              <div className="text-2xl font-semibold text-foreground">
                {analyzeResult.totals.squareFeet.toFixed(2)}
              </div>
            </div>
            <div className="rounded-lg border bg-white p-4 text-sm">
              <div className="text-muted-foreground">Perimeter feet</div>
              <div className="text-2xl font-semibold text-foreground">
                {analyzeResult.totals.perimeterFeet.toFixed(2)}
              </div>
            </div>
            <div className="rounded-lg border bg-white p-4 text-sm">
              <div className="text-muted-foreground">Cove LF</div>
              <div className="text-2xl font-semibold text-foreground">
                {analyzeResult.totals.coveLinearFeet.toFixed(2)}
              </div>
            </div>
          </div>
          {analyzeResult.ocr && (
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-foreground">OCR findings</h3>
              <pre className="mt-2 max-h-56 overflow-auto rounded-md bg-black/80 p-3 text-xs text-white">
                {JSON.stringify(analyzeResult.ocr, null, 2)}
              </pre>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
