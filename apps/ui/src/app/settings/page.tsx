'use client';

import { ChangeEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useProjectStore, selectPricing } from '@/store/projectStore';
import { getDefaultPricing } from '@/lib/api';

export default function SettingsPage() {
  const pricing = useProjectStore(selectPricing);
  const setPricing = useProjectStore((state) => state.setPricing);
  const buildingConnectedKey = useProjectStore((state) => state.buildingConnectedKey);
  const setBuildingConnectedKey = useProjectStore((state) => state.setBuildingConnectedKey);

  const [localKey, setLocalKey] = useState(buildingConnectedKey ?? '');

  const handlePricingChange =
    (field: keyof typeof pricing) => (event: ChangeEvent<HTMLInputElement>) => {
      let value = Number(event.target.value);
      if (Number.isNaN(value)) {
        return;
      }
      if (field === 'waste_pct') {
        value = value / 100;
      }
      setPricing({ [field]: value });
    };

  const resetPricing = () => {
    setPricing(getDefaultPricing());
  };

  const saveBuildingConnectedKey = () => {
    setBuildingConnectedKey(localKey.trim() || undefined);
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col gap-8 px-6 py-12">
      <section className="rounded-2xl border bg-background p-6 shadow-sm">
        <h1 className="text-3xl font-semibold text-foreground">Configuration</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This page adapts pdf-takeoff&apos;s theming with additional controls for rate management and BuildingConnected hand-off.
        </p>
      </section>

      <section className="rounded-2xl border bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-foreground">Pricing</h2>
          <Button variant="outline" onClick={resetPricing}>
            Reset to defaults
          </Button>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium text-muted-foreground" htmlFor="primer">
              Primer ($/SF)
            </label>
            <Input
              id="primer"
              type="number"
              step="0.01"
              value={pricing.primer_sfg}
              onChange={handlePricingChange('primer_sfg')}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground" htmlFor="broadcast">
              Broadcast ($/SF)
            </label>
            <Input
              id="broadcast"
              type="number"
              step="0.01"
              value={pricing.broadcast_sfg}
              onChange={handlePricingChange('broadcast_sfg')}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground" htmlFor="topcoat">
              Topcoat ($/SF)
            </label>
            <Input
              id="topcoat"
              type="number"
              step="0.01"
              value={pricing.topcoat_sfg}
              onChange={handlePricingChange('topcoat_sfg')}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground" htmlFor="cove">
              Cove base ($/LF)
            </label>
            <Input
              id="cove"
              type="number"
              step="0.01"
              value={pricing.cove_lf}
              onChange={handlePricingChange('cove_lf')}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground" htmlFor="laborSfh">
              Labor (hrs/SF)
            </label>
            <Input
              id="laborSfh"
              type="number"
              step="0.01"
              value={pricing.labor_sfh}
              onChange={handlePricingChange('labor_sfh')}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground" htmlFor="laborRate">
              Labor rate ($/hr)
            </label>
            <Input
              id="laborRate"
              type="number"
              step="1"
              value={pricing.labor_rate}
              onChange={handlePricingChange('labor_rate')}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground" htmlFor="waste">
              Waste (%)
            </label>
            <Input
              id="waste"
              type="number"
              step="0.1"
              value={pricing.waste_pct * 100}
              onChange={handlePricingChange('waste_pct')}
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-foreground">BuildingConnected integration</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Store an API key used by the analyzer&apos;s /bc/attach endpoint to push generated estimates back to BuildingConnected projects.
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Input
            type="password"
            placeholder="BuildingConnected API key"
            value={localKey}
            onChange={(event) => setLocalKey(event.target.value)}
            className="sm:flex-1"
          />
          <Button variant="outline" onClick={saveBuildingConnectedKey}>
            Save key
          </Button>
        </div>
        {buildingConnectedKey && (
          <p className="mt-2 text-xs text-muted-foreground">
            Key cached locally. Analyzer will include it when calling /bc/attach.
          </p>
        )}
      </section>
    </main>
  );
}
