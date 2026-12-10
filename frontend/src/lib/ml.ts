export type AnalysisStatus = "running" | "done" | "error";
export const CLUSTER_COLORS = [
  "#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6",
  "#14b8a6", "#f97316", "#64748b", "#ec4899", "#84cc16", "#06b6d4",
];
export interface ClusterProfile {
  cluster: number;
  size: number;
  pct: number | null;
  means: Record<string, number | null>;
  z?: Record<string, number | null>;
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
  pca?: {
    explained: (number | null)[];
    points: { x: number | null; y: number | null; cluster: number }[];
  };
}

export interface AnomalyRow {
  row: number;
  score: number | null;
  is_anomaly: boolean;
  values: Record<string, number | null>;
  drivers: { column: string; z: number | null }[];
}

export interface AnomalyResult {
  columns: string[];
  n_rows: number;
  n_anomalies: number;
  pct: number | null;
  contamination: number;
  n_estimators: number;
  threshold: number | null;
  histogram: { label: string; normal: number; anomaly: number }[];
  top: AnomalyRow[];
}

export interface Analysis<R = ClusteringResult> {
  id: string;
  dataset_id: string;
  type: string;
  status: AnalysisStatus;
  params: Record<string, unknown>;
  result: R | null;
  error: string | null;
  created_at: string;
}

export interface ClusteringRequest {
  columns: string[];
  k: number | null;
  k_max: number;
}

export interface AnomalyRequest {
  columns: string[];
  contamination: number;
  n_estimators: number;
}