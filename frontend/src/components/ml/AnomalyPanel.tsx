import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAnalysisHistory } from "../../hooks/useAnalysisHistory";
import { extractError } from "../../lib/errors";
import { formatDate } from "../../lib/format";
import type { ColumnInfo } from "../../lib/dataset";
import type { AnomalyResult as Result } from "../../lib/ml";
import { startAnomaly } from "../../services/ml";
import AnomalyResult from "./AnomalyResult";

interface Props { datasetId: string; columns: ColumnInfo[] }

export default function AnomalyPanel({ datasetId, columns }: Props) {
  const { t, i18n } = useTranslation();
  const numeric = useMemo(() => columns.filter((c) => c.kind === "numeric"), [columns]);
  const h = useAnalysisHistory<Result>(datasetId, "anomaly");

  const [selected, setSelected] = useState<string[]>([]);
  const [contamination, setContamination] = useState("5"); // en %
  const [estimators, setEstimators] = useState("100");
  const [starting, setStarting] = useState(false);

  const allSelected = numeric.length > 0 && selected.length === numeric.length;
  const toggle = (n: string) =>
    setSelected((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]));

  const launch = async () => {
    h.setError(""); h.setMessage("");
    if (numeric.length < 2) return h.setError(t("ml.needNumeric"));
    if (selected.length === 1) return h.setError(t("ml.selectAtLeastOne"));
    const pct = Math.min(50, Math.max(0.1, Number(contamination.replace(",", ".")) || 5));
    setStarting(true);
    try {
      const a = await startAnomaly(datasetId, {
        columns: selected,
        contamination: pct / 100,
        n_estimators: Math.min(300, Math.max(50, Number(estimators) || 100)),
      });
      h.upsert(a);
      h.setCurrentId(a.id);
    } catch (e) {
      h.setError(extractError(e, t("ml.error")));
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="ml-layout">
      <div className="ml-form">
        <h3>{t("ml.anomaly")}</h3>

        <div>
          <p className="muted">{t("ml.selectFeatures")}</p>
          <div className="feature-list">
            <label className="feature-check feature-check-inline">
              <input type="checkbox" checked={allSelected}
                onChange={() => setSelected(allSelected ? [] : numeric.map((c) => c.name))} />
              {t("ml.allNumeric")}
            </label>
            {numeric.map((c) => (
              <label key={c.name} className="feature-check">
                <input type="checkbox" checked={selected.includes(c.name)}
                  onChange={() => toggle(c.name)} />
                {c.name}
              </label>
            ))}
          </div>
          {numeric.length < 2 && <p className="muted">{t("ml.needNumeric")}</p>}
        </div>

        <label className="field">
          <span>{t("ml.contamination")} (%)</span>
          <input type="number" min={0.1} max={50} step={0.1} value={contamination}
            onChange={(e) => setContamination(e.target.value)} />
          <small className="muted">{t("ml.contaminationHint")}</small>
        </label>

        <label className="field">
          <span>{t("ml.estimators")}</span>
          <input type="number" min={50} max={300} step={50} value={estimators}
            onChange={(e) => setEstimators(e.target.value)} />
        </label>

        <button type="button" className="btn btn-primary"
          disabled={starting || h.running || numeric.length < 2} onClick={launch}>
          {starting || h.running ? t("ml.running") : t("ml.runAnomaly")}
        </button>

        {h.running && <p className="task-message">{t("ml.taskRunning")}</p>}
        {h.message && <p className="task-message">{h.message}</p>}
        {h.error && (
          <div className="alert alert-error" role="alert">
            <div className="alert-body"><p>{h.error}</p></div>
          </div>
        )}
      </div>

      <aside className="ml-history">
        <h3>{t("ml.history")}</h3>
        {h.loading ? (
          <p className="muted">{t("ml.loadingLatest")}</p>
        ) : h.history.length === 0 ? (
          <p className="muted">{t("ml.noResult")}</p>
        ) : (
          <ul className="analysis-history">
            {h.history.map((a, i) => (
              <li key={a.id} className={a.id === h.currentId ? "active" : ""}>
                <button type="button" className="analysis-link" onClick={() => h.setCurrentId(a.id)}>
                  <span className="analysis-dot analysis-anomaly" />
                  <span>
                    <strong>
                      {t("ml.anomaly")}{a.result ? ` · ${a.result.n_anomalies}` : ""}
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

      {h.current?.status === "done" && h.current.result && (
        <div style={{ gridColumn: "1 / -1" }}>
          <AnomalyResult result={h.current.result} />
        </div>
      )}
    </div>
  );
}