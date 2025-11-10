import axios from 'axios';
import {
  AnalyzeRequest,
  AnalyzeResponse,
  EstimateRequest,
  EstimateSummary,
  PricingConfig,
} from '@/types/api';

const baseURL =
  process.env.NEXT_PUBLIC_ANALYZER_URL?.replace(/\/$/, '') ?? 'http://localhost:8000/api';

const client = axios.create({
  baseURL,
});

export async function analyzeBlueprint(request: AnalyzeRequest): Promise<AnalyzeResponse['data']> {
  const response = await client.post<AnalyzeResponse>(`/analyze`, request);
  return response.data.data;
}

export async function estimateProject(request: EstimateRequest): Promise<EstimateSummary> {
  const response = await client.post<{ data: EstimateSummary }>(`/estimate`, request);
  return response.data.data;
}

export async function exportEstimateCsv(request: EstimateRequest): Promise<Blob> {
  const response = await client.post(`/export/csv`, request, {
    responseType: 'blob',
  });
  return response.data;
}

export async function exportEstimatePdf(request: EstimateRequest): Promise<Blob> {
  const response = await client.post(`/export/pdf`, request, {
    responseType: 'blob',
  });
  return response.data;
}

export async function attachToBuildingConnected(
  projectId: string,
  payload: Record<string, unknown>,
  apiKey?: string,
): Promise<void> {
  await client.post(`/bc/attach`, {
    project_id: projectId,
    payload,
    api_key: apiKey,
  });
}

export function getDefaultPricing(): PricingConfig {
  return {
    primer_sfg: 1.0,
    broadcast_sfg: 1.25,
    topcoat_sfg: 1.1,
    cove_lf: 3.5,
    labor_sfh: 0.06,
    labor_rate: 65,
    waste_pct: 0.08,
  };
}
