export type ChartType =
  | "histogram" | "bar" | "pie" | "line" | "scatter" | "box" | "correlation" | "missing";
export type Aggregation = "count" | "sum" | "mean" | "median" | "min" | "max";
export type Frequency = "day" | "week" | "month";

export const CHART_TYPES: ChartType[] = [
  "histogram", "bar", "pie", "line", "scatter", "box", "correlation", "missing",
];
export const AGGREGATIONS: Aggregation[] = ["count", "sum", "mean", "median", "min", "max"];
export const FREQUENCIES: Frequency[] = ["day", "week", "month"];

export interface ChartRequest {
  type: ChartType;
  x?: string;
  y?: string;
  aggregation: Aggregation;
  bins: number;
  top_n: number;
  frequency: Frequency;
}

export interface BoxStats {
  min: number; q1: number; median: number; mean: number; q3: number; max: number;
  outliers: number[];
}

export interface ChartResult {
  type: ChartType;
  data: { label: string; value: number }[];
  points: { x: number; y: number }[];
  box: BoxStats | null;
  correlation: {
    columns: string[];
    matrix: (number | null)[][];
    strong_pairs: { a: string; b: string; r: number }[];
  } | null;
}

export const DEFAULT_REQUEST: ChartRequest = {
  type: "histogram", aggregation: "count", bins: 10, top_n: 10, frequency: "month",
};