import client from "./client";

import type {
  CleaningLog,
  CleaningOperation,
  CleaningResponse,
  CleaningSuggestionsResponse,
} from "../lib/cleaning";

export const applyCleaning = (
  id: string,
  operations: CleaningOperation[],
  dryRun: boolean
) =>
  client
    .post<CleaningResponse>(`/datasets/${id}/clean`, {
      operations,
      dry_run: dryRun,
    })
    .then((r) => r.data);

export const undoCleaning = (id: string) =>
  client.post(`/datasets/${id}/clean/undo`).then(() => undefined);

export const getCleaningLog = (id: string) =>
  client
    .get<CleaningLog[]>(`/datasets/${id}/cleaning-log`)
    .then((r) => r.data);

export const getCleaningSuggestions = (id: string) =>
  client
    .get<CleaningSuggestionsResponse>(
      `/datasets/${id}/cleaning-suggestions`
    )
    .then((r) => r.data);