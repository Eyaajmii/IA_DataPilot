import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { extractError } from "../lib/errors";
import type { Analysis } from "../lib/ml";
import { getAnalysis, listAnalyses } from "../services/ml";

export function useAnalysisHistory<R>(datasetId: string, type: string) {
  const { t } = useTranslation();
  const [history, setHistory] = useState<Analysis<R>[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const upsert = useCallback((a: Analysis<R>) => {
    setHistory((list) =>
      list.some((x) => x.id === a.id) ? list.map((x) => (x.id === a.id ? a : x)) : [a, ...list]
    );
  }, []);

  useEffect(() => {
    setLoading(true);
    listAnalyses<R>(datasetId, type)
      .then((list) => {
        setHistory(list);
        setCurrentId(list[0]?.id ?? null);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [datasetId, type]);

  const current = history.find((a) => a.id === currentId) ?? null;
  const running = current?.status === "running";

  useEffect(() => {
    if (!running || !currentId) return;
    const timer = window.setInterval(async () => {
      try {
        const a = await getAnalysis<R>(datasetId, currentId);
        upsert(a);
        if (a.status === "done") setMessage(t("ml.finished"));
        if (a.status === "error") setError(a.error ?? t("ml.taskFailed"));
      } catch (e) {
        setError(extractError(e, t("ml.taskFailed")));
        window.clearInterval(timer);
      }
    }, 1500);
    return () => window.clearInterval(timer);
  }, [running, currentId, datasetId, upsert, t]);

  return {
    history, current, currentId, setCurrentId, loading, running,
    upsert, error, setError, message, setMessage,
  };
}