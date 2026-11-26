export type ColumnKind = "numeric" | "categorical" | "temporal" | "identifier" | "text";
export const MAX_ROWS = 500_000;
export const MAX_COLUMNS = 100;
export const MAX_FILE_SIZE_MB = 20;
export const ACCEPTED_EXTENSIONS = [".csv", ".xlsx", ".xls"];

export interface ColumnInfo {
  name: string;
  dtype: string;
  kind: ColumnKind;
  unique: number;
  missing: number;
}

export interface Dataset {
  id: string;
  name: string;
  original_filename: string;
  file_type: string;
  size_bytes: number;
  n_rows: number;
  n_cols: number;
  column_types: ColumnInfo[];
  created_at: string;
}

export interface DatasetPreview {
  columns: string[];
  rows: (string | number | boolean | null)[][];
  total_rows: number;
}
export function fileExtension(name: string): string {
  const index = name.lastIndexOf(".");
  return index >= 0 ? name.slice(index).toLowerCase() : "";
}

export function baseName(filename: string): string {
  return filename.replace(/\.[^.]+$/, "") || filename;
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / 1024 / 1024).toFixed(1)} Mo`;
}
export const KIND_LABELS: Record<ColumnKind, string> = {
  numeric: "Numérique",
  categorical: "Catégorielle",
  temporal: "Temporelle",
  identifier: "Identifiant",
  text: "Texte libre",
};
