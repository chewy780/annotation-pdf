'use client';

import { useTransition, useState } from 'react';
import Link from 'next/link';
import { Download, ClipboardList, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  estimateProject,
  exportEstimateCsv,
  exportEstimatePdf,
  attachToBuildingConnected,
} from '@/lib/api';
import {
  useProjectStore,
  selectMeasurementPayload,
  selectPricing,
  selectEstimate,
  selectAnalyzeResult,
} from '@/store/projectStore';

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function EstimatePage() {
  const payload = useProjectStore(selectMeasurementPayload);
  const pricing = useProjectStore(selectPricing);
  const estimate = useProjectStore(selectEstimate);
  const analyzeResult = useProjectStore(selectAnalyzeResult);
  const buildingConnectedKey = useProjectStore((state) => state.buildingConnectedKey);
  const setEstimate = useProjectStore((state) => state.setEstimate);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isEstimating, startEstimating] = useTransition();
  const [isExporting, startExport] = useTransition();
  const [isAttaching, startAttach] = useTransition();
  const [projectId, setProjectId] = useState('');

  const runEstimate = () => {
    if (payload.roomPolygons.length === 0 && payload.covePolylines.length === 0) {
      setError('Add measurements before generating an estimate.');
      return;
    }
    setError(null);
    startEstimating(async () => {
      try {
        const summary = await estimateProject({
          payload,
          pricing,
        });
        setEstimate(summary);
        setSuccess('Estimate ready.');
      } catch (estimateError) {
        console.error(estimateError);
        setError('Estimate request failed. Confirm the analyzer service is available.');
      }
    });
  };

  const exportCsv = () => {
    if (!estimate) {
      setError('Generate an estimate first.');
      return;
    }
    startExport(async () => {
      const blob = await exportEstimateCsv({ payload, pricing });
      downloadBlob(blob, 'epoxy-estimate.csv');
    });
  };

  const exportPdf = () => {
    if (!estimate) {
      setError('Generate an estimate first.');
      return;
    }
    startExport(async () => {
      const blob = await exportEstimatePdf({ payload, pricing });
      downloadBlob(blob, 'epoxy-estimate.pdf');
    });
  };

  const attachEstimate = () => {
    if (!estimate) {
      setError('Generate an estimate first.');
      return;
    }
    if (!projectId) {
      setError('Provide a BuildingConnected project ID.');
      return;
    }
    if (!buildingConnectedKey) {
      setError('Set a BuildingConnected API key in Settings.');
      return;
    }
    setError(null);
    setSuccess(null);
    startAttach(async () => {
      try {
        await attachToBuildingConnected(projectId, { estimate }, buildingConnectedKey);
        setSuccess('Estimate attached to BuildingConnected.');
      } catch (attachError) {
        console.error(attachError);
        setError('Attachment failed. Verify API key and project ID.');
      }
    });
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-10 px-6 py-12">
      <section className="rounded-2xl border bg-background p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-foreground">Estimate epoxy system</h1>
            <p className="text-sm text-muted-foreground">
              Pricing defaults align with the specification provided in the project brief. Adjust
              rates in Settings before exporting final deliverables.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link href="/settings">Adjust pricing</Link>
            </Button>
            <Button onClick={runEstimate} disabled={isEstimating}>
              {isEstimating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Calculating…
                </>
              ) : (
                <>
                  <ClipboardList className="mr-2 h-4 w-4" />
                  Generate estimate
                </>
              )}
            </Button>
          </div>
        </div>
        {error && (
          <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}
        {success && (
          <div className="mt-4 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
            {success}
          </div>
        )}
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-foreground">Pricing</h2>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li>Primer: ${pricing.primer_sfg.toFixed(2)} / SF</li>
            <li>Broadcast: ${pricing.broadcast_sfg.toFixed(2)} / SF</li>
            <li>Topcoat: ${pricing.topcoat_sfg.toFixed(2)} / SF</li>
            <li>Cove base: ${pricing.cove_lf.toFixed(2)} / LF</li>
            <li>
              Labor: {pricing.labor_sfh.toFixed(2)} hrs / SF @ ${pricing.labor_rate.toFixed(2)} per
              hour
            </li>
            <li>Waste factor: {(pricing.waste_pct * 100).toFixed(1)}%</li>
          </ul>
        </div>
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-foreground">Analyzer reference</h2>
          {analyzeResult ? (
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              <li>Total square feet: {analyzeResult.totals.squareFeet.toFixed(2)}</li>
              <li>Total perimeter feet: {analyzeResult.totals.perimeterFeet.toFixed(2)}</li>
              <li>Total cove LF: {analyzeResult.totals.coveLinearFeet.toFixed(2)}</li>
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              Run the analyzer on the Measure page to preview takeoff totals.
            </p>
          )}
        </div>
      </section>

      {estimate && (
        <section className="rounded-2xl border bg-background p-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Estimate summary</h2>
              <p className="text-sm text-muted-foreground">
                Material cost ${estimate.totals.materialCost.toFixed(2)} · Labor cost $
                {estimate.totals.laborCost.toFixed(2)} · Subtotal ${estimate.totals.subtotal.toFixed(2)}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={exportCsv} disabled={isExporting}>
                <Download className="mr-2 h-4 w-4" />
                CSV
              </Button>
              <Button variant="default" onClick={exportPdf} disabled={isExporting}>
                <Download className="mr-2 h-4 w-4" />
                PDF
              </Button>
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              type="text"
              placeholder="BuildingConnected project ID"
              value={projectId}
              onChange={(event) => setProjectId(event.target.value)}
              className="sm:max-w-sm"
            />
            <Button variant="outline" onClick={attachEstimate} disabled={isAttaching}>
              {isAttaching ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Attaching…
                </>
              ) : (
                'Attach to BuildingConnected'
              )}
            </Button>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase">Rooms</h3>
              <div className="mt-3 space-y-3 text-sm">
                {estimate.rooms.map((room) => (
                  <div key={room.room_id} className="rounded-lg border bg-white p-4 shadow-sm">
                    <div className="font-medium text-foreground">{room.label}</div>
                    <div className="text-xs text-muted-foreground">
                      {room.measurement.square_feet.toFixed(2)} sf ·{' '}
                      {room.measurement.perimeter_feet.toFixed(2)} lf
                    </div>
                    <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                      {room.line_items.map((item) => (
                        <li key={item.name}>
                          {item.name}: {item.quantity.toFixed(2)} {item.unit} — $
                          {item.total_cost.toFixed(2)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase">Cove base</h3>
              <div className="mt-3 space-y-3 text-sm">
                {estimate.coves.map((cove) => (
                  <div key={cove.cove_id} className="rounded-lg border bg-white p-4 shadow-sm">
                    <div className="font-medium text-foreground">{cove.label}</div>
                    <div className="text-xs text-muted-foreground">
                      {cove.measurement.linear_feet.toFixed(2)} lf
                    </div>
                    <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                      {cove.line_items.map((item) => (
                        <li key={item.name}>
                          {item.name}: {item.quantity.toFixed(2)} {item.unit} — $
                          {item.total_cost.toFixed(2)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
