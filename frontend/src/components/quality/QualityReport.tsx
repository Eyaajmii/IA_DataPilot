import { useEffect, useState } from "react";
import { extractError } from "../../lib/errors";
import type { QualityReport as Report } from "../../lib/quality";
import { getQuality } from "../../services/profiling";
import CorrelationMatrix from "./CorrelationMatrix";

const pct = (v: number | null) => (v === null ? "—" : `${v} %`);

export default function QualityReport({ datasetId }: { datasetId: string }) {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getQuality(datasetId).then(setReport).catch((e) => setError(extractError(e)));
  }, [datasetId]);

  if (error) return <div className="auth-error" role="alert">{error}</div>;
  if (!report) return <p>Analyse de la qualité...</p>;

  const { overview: o } = report;
  const scoreClass = o.score >= 80 ? "good" : o.score >= 60 ? "mid" : "bad";

  return (
    <div className="quality">
      <div className="stat-grid">
        <div className={`stat score ${scoreClass}`}>
          <span className="stat-value">{o.score}/100</span>
          <span className="stat-label">Qualité {o.score_label.toLowerCase()}</span>
        </div>
        <div className="stat">
          <span className="stat-value">{o.missing_cells.toLocaleString("fr-FR")}</span>
          <span className="stat-label">Valeurs manquantes ({pct(o.missing_pct)})</span>
        </div>
        <div className="stat">
          <span className="stat-value">{o.duplicate_rows.toLocaleString("fr-FR")}</span>
          <span className="stat-label">Lignes en double ({pct(o.duplicate_pct)})</span>
        </div>
        <div className="stat">
          <span className="stat-value">{o.outlier_cells.toLocaleString("fr-FR")}</span>
          <span className="stat-label">Valeurs atypiques</span>
        </div>
      </div>

      <h2>Points d'attention</h2>
      {report.issues.length === 0 ? (
        <div className="auth-success">Aucun problème détecté.</div>
      ) : (
        <ul className="issues">
          {report.issues.map((i, k) => (
            <li key={k} className={`issue issue-${i.severity}`}>{i.message}</li>
          ))}
        </ul>
      )}

      <h2>Valeurs manquantes par colonne</h2>
      <div className="bars">
        {report.missing.map((m) => (
          <div className="bar-row" key={m.column}>
            <span className="bar-name">{m.column}</span>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${Math.min(100, m.pct ?? 0)}%` }} />
            </div>
            <span className="bar-val">{m.count} ({pct(m.pct)})</span>
          </div>
        ))}
      </div>

      <h2>Doublons</h2>
      {report.duplicates.count === 0 ? (
        <p className="muted">Aucune ligne en double.</p>
      ) : (
        <p>
          {report.duplicates.count} ligne(s) identique(s) à une ligne précédente
          {report.duplicates.example_rows.length > 0 &&
            ` (lignes ${report.duplicates.example_rows.join(", ")}${report.duplicates.count > 10 ? "…" : ""})`}.
        </p>
      )}

      <h2>Valeurs atypiques (méthode IQR)</h2>
      {report.outliers.length === 0 ? (
        <p className="muted">Aucune colonne numérique analysable.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Colonne</th><th>Atypiques</th><th>Bornes normales</th>
                <th>Min</th><th>Max</th><th>Exemples</th>
              </tr>
            </thead>
            <tbody>
              {report.outliers.map((x) => (
                <tr key={x.column}>
                  <td>{x.column}</td>
                  <td>{x.count} ({pct(x.pct)})</td>
                  <td>{x.lower_bound === null ? "—" : `${x.lower_bound} à ${x.upper_bound}`}</td>
                  <td>{x.min}</td>
                  <td>{x.max}</td>
                  <td>{x.examples.join(", ") || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>Corrélations</h2>
      <CorrelationMatrix data={report.correlations} />
      {report.correlations.strong_pairs.length > 0 && (
        <ul className="issues">
          {report.correlations.strong_pairs.map((p) => (
            <li key={p.a + p.b} className="issue issue-info">
              {p.a} ↔ {p.b} : r = {p.r}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}