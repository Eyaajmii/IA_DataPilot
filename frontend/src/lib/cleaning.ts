export type OperationType =
  | "impute"
  | "drop_missing_rows"
  | "drop_column"
  | "drop_duplicates"
  | "outliers"
  | "trim_whitespace"
  | "drop_empty_columns"
  | "drop_constant_columns";

export type Strategy = "mean" | "median" | "mode" | "constant";
export type OutlierAction = "remove" | "clip" | "to_null";

export interface CleaningOperation {
  operation: OperationType;
  columns?: string[];
  strategy?: Strategy;
  value?: string;
  action?: OutlierAction;
}

export interface OperationResult {
  operation: string;
  column: string | null;
  rows_affected: number;
  rows_before: number;
  rows_after: number;
}

export interface CleaningResponse {
  applied: boolean;
  results: OperationResult[];
  n_rows: number;
  n_cols: number;
}

export interface CleaningLog {
  id: string;
  operation: string;
  column: string | null;
  params: Record<string, unknown>;
  rows_affected: number;
  rows_before: number;
  rows_after: number;
  created_at: string;
}

export interface CleaningSuggestion {
  operation: OperationType;
  title: string;
  description: string;
  rows_affected: number;
  columns?: string[];
  strategy?: Strategy;
  action?: OutlierAction;
}

export interface CleaningSuggestionsResponse {
  suggestions: CleaningSuggestion[];
}

export const OPERATION_LABELS: Record<string, string> = {
  impute: "Imputation des valeurs manquantes",
  drop_missing_rows: "Suppression des lignes incomplètes",
  drop_column: "Suppression de colonnes",
  drop_duplicates: "Suppression des doublons",
  outliers: "Traitement des valeurs atypiques",
  trim_whitespace: "Suppression des espaces inutiles",
  drop_empty_columns: "Suppression des colonnes vides",
  drop_constant_columns: "Suppression des colonnes constantes",
};