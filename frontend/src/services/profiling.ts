import client from "./client";
import type { QualityReport } from "../lib/quality";

export const getQuality = (datasetId: string) =>
  client.get<QualityReport>(`/datasets/${datasetId}/quality`).then((r) => r.data);