export type AnalysisStatus = "running" | "done" | "error";

export interface ClusterProfile {
  cluster: number;
  size: number;
  pct: number | null;
  means: Record<string, number | null>;
  distinctive: { column: string; z: number | null }[];
}

export interface ClusteringResult {
  columns: string[];
  n_rows: number;
  k: number;
  auto_k: boolean;
  silhouette: number | null;
  quality: "strong" | "reasonable" | "weak" | "poor" | "n/a";
  scores: { k: number; silhouette: number | null }[];
  global_means: Record<string, number | null>;
  clusters: ClusterProfile[];
  sampled_for_selection: boolean;
}

export interface Analysis {
  id: string;
  dataset_id: string;
  type: string;
  status: AnalysisStatus;
  params: Record<string, unknown>;
  result: ClusteringResult | null;
  error: string | null;
  created_at: string;
}

export interface ClusteringRequest {
  columns: string[];
  k: number | null;
  k_max: number;
}