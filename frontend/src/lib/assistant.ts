export type QuestionStatus = "ok" | "unsupported" | "execution_error" | "llm_unavailable";
export type QuestionSource = "llm" | "rules" | "help";
export type Cell = string | number | boolean | null;

export interface AskResult {
  operation: string;
  columns: string[];
  rows: Cell[][];
  truncated: boolean;
}

export interface Question {
  id: string;
  dataset_id: string;
  text: string;
  language: string;
  status: QuestionStatus;
  source: QuestionSource;
  operation: Record<string, unknown> | null;
  result: AskResult | null;
  answer: string | null;
  error: string | null;
  created_at: string;
}

export interface AssistantStatus {
  llm_available: boolean;
  model: string;
}