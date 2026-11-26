import client from "./client";
import type { DashboardSummary, HistoryPage } from "../lib/dash";

export type HistoryFilter =
  | "all"
  | "dataset"
  | "analysis"
  | "question"
  | "cleaning"
  | "activity";

export const getDashboard = () =>
  client
    .get<DashboardSummary>("/history/dashboard")
    .then((response) => response.data);

export const getHistory = (
  type: HistoryFilter = "all",
  limit = 50,
  offset = 0
) =>
  client
    .get<HistoryPage>("/history", { params: { type, limit, offset } })
    .then((response) => response.data);

export const deleteHistoryItem = (
  type: "question" | "analysis" | "activity" | "cleaning",
  id: string
) => client.delete(`/history/${type}/${id}`).then(() => undefined);
