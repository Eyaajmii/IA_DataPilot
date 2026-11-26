export interface QualityOverview {
  n_rows: number;
  n_cols: number;
  missing_cells: number;
  missing_pct: number | null;
  duplicate_rows: number;
  duplicate_pct: number | null;
  outlier_cells: number;
  score: number;
  score_label: string;
}

export interface MissingItem { column: string; kind: string; count: number; pct: number | null }
export interface DuplicateGroup {
  rows: number[];
  values: Record<string, unknown>;
}

export interface DuplicatesInfo {
  count: number;
  pct: number | null;
  example_rows: number[];
  groups: DuplicateGroup[];
}
export interface OutlierItem {
  column: string; count: number; pct: number | null;
  lower_bound: number | null; upper_bound: number | null;
  min: number | null; max: number | null; examples: (number | null)[];
}
export interface StrongPair { a: string; b: string; r: number }
export interface CorrelationInfo {
  columns: string[];
  matrix: (number | null)[][];
  strong_pairs: StrongPair[];
}
export interface Issue { severity: "high" | "medium" | "low" | "info"; message: string }

export interface QualityReport {
  overview: QualityOverview;
  missing: MissingItem[];
  duplicates: DuplicatesInfo;
  outliers: OutlierItem[];
  correlations: CorrelationInfo;
  issues: Issue[];
}