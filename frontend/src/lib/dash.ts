export type Language = "fr" | "en" | "ar";

export interface HistoryItem {
  id: string;
  item_type: "dataset" | "analysis" | "question" | "cleaning" | "activity";
  title: string;
  subtitle: string;
  dataset_id: string | null;
  dataset_name: string | null;
  created_at: string;
  details: Record<string, unknown>;
}
export interface HistoryPage {
  items: HistoryItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface DashboardSummary {
  datasets: number;
  rows: number;
  storage_bytes: number;
  questions: number;
  analyses: number;
  cleanings: number;
  recent_datasets: {
    id: string;
    name: string;
    rows: number;
    columns: number;
    file_type: string;
    created_at: string;
  }[];
  recent_activity: HistoryItem[];
  quality_average: number | null;
}