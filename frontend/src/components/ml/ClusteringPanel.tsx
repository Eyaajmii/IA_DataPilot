import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { extractError } from "../../lib/errors";
import { formatDate } from "../../lib/format";
import type { ColumnInfo } from "../../lib/dataset";
import type { Analysis } from "../../lib/ml";
import { getAnalysis, listAnalyses, startClustering } from "../../services/ml";
import ClusteringResult from "./ClusteringResult";

interface Props {
  datasetId: string;
  columns: ColumnInfo[];
}

export default function ClusteringPanel({ datasetId, columns }: Props) {
  const { t, i18n } = useTranslation();
  const numeric = useMemo(
  () =>
    columns.filter(
      (c) =>
        c.kind === "numeric" &&
        c.name.toLowerCase() !== "telephone"
    ),
  [columns]
 );

  const [selected, setSelected] = useState<string[]>([]);
  const [k, setK] = useState(""); // vide = automatique
  const [history, setHistory] = useState<Analysis[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const current = history.find((a) => a.id === currentId) ?? null;
  const running = current?.status === "running";
  const allSelected = numeric.length > 0 && selected.length === numeric.length;

  const upsert = (a: Analysis) =>
    setHistory((list) =>
      list.some((x) => x.id === a.id) ? list.map((x) => (x.id === a.id ? a : x)) : [a, ...list]
    );

  // Historique : la dernière analyse est affichée par défaut
  useEffect(() => {
    setLoadingHistory(true);
    listAnalyses(datasetId)
      .then((list) => {
        setHistory(list);
        setCurrentId(list[0]?.id ?? null);
      })
      .catch(() => undefined)
      .finally(() => setLoadingHistory(false));
  }, [datasetId]);

  // Interrogation du statut tant que le calcul tourne
  useEffect(() => {
    if (!running || !currentId) return;
    const timer = window.setInterval(async () => {
      try {
        const a = await getAnalysis(datasetId, currentId);
        upsert(a);
        if (a.status === "done") setMessage(t("ml.finished"));
        if (a.status === "error") setError(a.error ?? t("ml.taskFailed"));
      } catch (e) {
        setError(extractError(e, t("ml.taskFailed")));
        window.clearInterval(timer);
      }
    }, 1500);
    return () => window.clearInterval(timer);
  }, [running, currentId, datasetId, t]);

  const toggle = (name: string) =>
    setSelected((s) => (s.includes(name) ? s.filter((n) => n !== name) : [...s, name]));

  const launch = async () => {
    setError("");
    setMessage("");
    if (numeric.length < 2) return setError(t("ml.needNumeric"));
    if (selected.length === 1) return setError(t("ml.selectAtLeastOne"));
    const kValue = k.trim() === "" ? null : Math.min(12, Math.max(2, Number(k) || 3));

    setStarting(true);
    try {
      const a = await startClustering(datasetId, {
        columns: selected, // vide = toutes les colonnes numériques
        k: kValue,
        k_max: 8,
      });
      upsert(a);
      setCurrentId(a.id);
    } catch (e) {
      setError(extractError(e, t("ml.error")));
    } finally {
      setStarting(false);
    }
  };

  return (
    <>
      <h2>{t("ml.title")}</h2>
      <p className="muted">{t("ml.subtitle")}</p>

      <div className="ml-layout">
        <div className="ml-form">
          <h3>{t("ml.clustering")}</h3>

          <div>
            <p className="muted">{t("ml.selectFeatures")}</p>
            <div className="feature-list">
              <label className="feature-check feature-check-inline">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={() => setSelected(allSelected ? [] : numeric.map((c) => c.name))}
                />
                {t("ml.allNumeric")}
              </label>
              {numeric.map((c) => (
                <label key={c.name} className="feature-check">
                  <input
                    type="checkbox"
                    checked={selected.includes(c.name)}
                    onChange={() => toggle(c.name)}
                  />
                  {c.name}
                </label>
              ))}
            </div>
            {numeric.length < 2 && <p className="muted">{t("ml.needNumeric")}</p>}
          </div>

          <label className="field">
            <span>{t("ml.nClusters")}</span>
            <input
              type="number"
              min={2}
              max={12}
              value={k}
              placeholder={t("ml.auto")}
              onChange={(e) => setK(e.target.value)}
            />
            <small className="field-hint">{t("ml.nClustersHint")}</small>
          </label>

          <button
            type="button"
            className="btn btn-primary"
            disabled={starting || running || numeric.length < 2}
            onClick={launch}
          >
            {starting || running ? t("ml.running") : t("ml.runClustering")}
          </button>

          {running && <p className="task-message">{t("ml.taskRunning")}</p>}
          {message && <p className="task-message">{message}</p>}
          {error && (
            <div className="alert alert-error" role="alert">
              <div className="alert-body"><p>{error}</p></div>
            </div>
          )}
        </div>

        <aside className="ml-history">
          <h3>{t("ml.history")}</h3>
          {loadingHistory ? (
            <p className="muted">{t("ml.loadingLatest")}</p>
          ) : history.length === 0 ? (
            <p className="muted">{t("ml.noResult")}</p>
          ) : (
            <ul className="analysis-history">
              {history.map((a, i) => (
                <li key={a.id} className={a.id === currentId ? "active" : ""}>
                  <button type="button" className="analysis-link"
                    title={t("ml.viewResult")} onClick={() => setCurrentId(a.id)}>
                    <span className="analysis-dot" />
                    <span>
                      <strong>
                        {t("ml.clustering")}
                        {a.result ? ` · ${a.result.k}` : ""}
                        {i === 0 ? ` (${t("ml.latest")})` : ""}
                      </strong>
                      <small>{formatDate(a.created_at, i18n.language)}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      {current?.status === "done" && current.result && (
        <div style={{ marginTop: 22 }}>
          <ClusteringResult result={current.result} />
        </div>
      )}
      {current?.status === "error" && !error && (
        <div className="alert alert-error" role="alert" style={{ marginTop: 16 }}>
          <div className="alert-body"><p>{current.error ?? t("ml.taskFailed")}</p></div>
        </div>
      )}
    </>
  );
}