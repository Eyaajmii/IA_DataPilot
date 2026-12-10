import client from "./client";
import type {
  Analysis, AnomalyRequest, AnomalyResult, ClusteringRequest, ClusteringResult,
} from "../lib/ml";

export const startClustering = (id: string, req: ClusteringRequest) =>
  client.post<Analysis<ClusteringResult>>(`/datasets/${id}/clustering`, req).then((r) => r.data);

export const startAnomaly = (id: string, req: AnomalyRequest) =>
  client.post<Analysis<AnomalyResult>>(`/datasets/${id}/anomalies`, req).then((r) => r.data);

export const getAnalysis = <R = ClusteringResult>(id: string, analysisId: string) =>
  client.get<Analysis<R>>(`/datasets/${id}/analyses/${analysisId}`).then((r) => r.data);

export const listAnalyses = <R = ClusteringResult>(id: string, type = "clustering") =>
  client.get<Analysis<R>[]>(`/datasets/${id}/analyses`, { params: { type } }).then((r) => r.data);