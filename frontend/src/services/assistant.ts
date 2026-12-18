import client from "./client";
import type { AssistantStatus, Question } from "../lib/assistant";

export const askQuestion = (datasetId: string, question: string) =>
  client.post<Question>(`/datasets/${datasetId}/ask`, { question }).then((r) => r.data);

export const listQuestions = (datasetId: string) =>
  client.get<Question[]>(`/datasets/${datasetId}/questions`).then((r) => r.data);

export const deleteQuestion = (datasetId: string, questionId: string) =>
  client.delete(`/datasets/${datasetId}/questions/${questionId}`).then(() => undefined);

export const getAssistantStatus = () =>
  client.get<AssistantStatus>("/assistant/status").then((r) => r.data);