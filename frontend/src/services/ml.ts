import client from "./client";
import type { Analysis, ClusteringRequest } from "../lib/ml";

export const startClustering = (id: string, req: ClusteringRequest) =>
  client.post<Analysis>(`/datasets/${id}/clustering`, req).then((r) => r.data);

export const getAnalysis = (id: string, analysisId: string) =>
  client.get<Analysis>(`/datasets/${id}/analyses/${analysisId}`).then((r) => r.data);

export const listAnalyses = (id: string, type = "clustering") =>
  client.get<Analysis[]>(`/datasets/${id}/analyses`, { params: { type } }).then((r) => r.data);