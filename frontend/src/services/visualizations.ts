import client from "./client";
import type { ChartRequest, ChartResult } from "../lib/charts";

export const buildChart = (datasetId: string, req: ChartRequest) =>
  client.post<ChartResult>(`/datasets/${datasetId}/charts/build`, req).then((r) => r.data);