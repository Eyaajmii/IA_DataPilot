import client from "./client";
import type { Dataset, DatasetPreview } from "../lib/dataset";

export const uploadDataset = (file: File, onProgress?: (percent: number) => void) => {
  const form = new FormData();
  form.append("file", file);
  // Ne pas fixer Content-Type : le navigateur ajoute le boundary multipart
  return client
    .post<Dataset>("/datasets", form, {
      onUploadProgress: (e) => {
        if (e.total && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
      },
    })
    .then((r) => r.data);
};

export const listDatasets = () =>
  client.get<Dataset[]>("/datasets").then((r) => r.data);

export const getDataset = (id: string) =>
  client.get<Dataset>(`/datasets/${id}`).then((r) => r.data);

export const previewDataset = (id: string, limit = 20) =>
  client
    .get<DatasetPreview>(`/datasets/${id}/preview`, { params: { limit } })
    .then((r) => r.data);

export const deleteDataset = (id: string) =>
  client.delete(`/datasets/${id}`).then(() => undefined);