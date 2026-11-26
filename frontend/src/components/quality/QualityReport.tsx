
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { extractError } from "../../lib/errors";
import type { QualityReport as Report } from "../../lib/quality";
import { getQuality } from "../../services/profiling";
import CorrelationMatrix from "./CorrelationMatrix";

const GRADES = [
  "excellent",
  "good",
  "average",
  "weak",
  "critical",
] as const;

function scoreTone(score: number) {
  if (score >= 80) return "success";
  if (score >= 60) return "primary";
  if (score >= 40) return "warning";
  return "danger";
}

function getGrade(score: number) {
  if (score >= 90) return "excellent";
  if (score >= 80) return "good";
  if (score >= 60) return "average";
  if (score >= 40) return "weak";
  return "critical";
}

function SeverityBadge({ severity }: { severity: string }) {
  const { t } = useTranslation();

  return (
    <span className={`severity severity-${severity}`}>
      {t(`quality.${severity}`)}
    </span>
  );
}

export default function QualityReport({
  datasetId,
}: {
  datasetId: string;
}) {
  const { t } = useTranslation();
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      setReport(await getQuality(datasetId));
    } catch (err) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  }, [datasetId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <p>{t("common.loading")}</p>;

  if (error) {
    return (
      <div className="auth-error" role="alert">
        <p>{error}</p>
        <button type="button" onClick={() => void load()}>
          Réessayer
        </button>
      </div>
    );
  }

  if (!report) return null;

  const { overview: o } = report;
  const tone = scoreTone(o.score);
  const grade = getGrade(o.score);
  const gradeKey = `quality.${GRADES.includes(grade) ? grade : "average"}`;

  return (
    <div className="tab-stack">
      {/* Score principal */}
      <section className={`quality-hero quality-${tone}`}>
        <div className="quality-score">
          <span className="quality-score-label">
            {t("quality.score")}
          </span>
          <strong>{Math.round(o.score)}</strong>
          <span className="quality-score-max">/ 100</span>
        </div>

        <div className="quality-hero-body">
          <span className={`grade-pill grade-${grade}`}>
            {t(gradeKey)}
          </span>

          <h2>{t("quality.title")}</h2>
          <p>{t("quality.subtitle")}</p>

          <div className="quality-hero-metrics">
            <span>
              <strong>{o.missing_cells.toLocaleString("fr-FR")}</strong>{" "}
              {t("quality.missingValues")}
            </span>
            <span>
              <strong>{o.duplicate_rows.toLocaleString("fr-FR")}</strong>{" "}
              {t("quality.duplicates")}
            </span>
            <span>
              <strong>{o.outlier_cells.toLocaleString("fr-FR")}</strong>{" "}
              {t("quality.outliers")}
            </span>
          </div>
        </div>
      </section>

      {/* Statistiques */}
      <section className="mini-stats">
        <div className="mini-stat">
          <span>{t("quality.missingValues")}</span>
          <strong>
            {o.missing_cells.toLocaleString("fr-FR")}
            <small>{o.missing_pct ?? 0}%</small>
          </strong>
        </div>

        <div className="mini-stat">
          <span>{t("quality.duplicates")}</span>
          <strong>
            {o.duplicate_rows.toLocaleString("fr-FR")}
            <small>{o.duplicate_pct ?? 0}%</small>
          </strong>
        </div>

        <div className="mini-stat">
          <span>{t("quality.outliers")}</span>
          <strong>
            {o.outlier_cells.toLocaleString("fr-FR")}
          </strong>
        </div>
      </section>

      {/* Problèmes */}
      <section className="card">
        <div className="card-head">
          <div>
            <h2>{t("quality.issues")}</h2>
            <p className="muted">{t("quality.subtitle")}</p>
          </div>
          <span className="badge badge-neutral">
            {report.issues.length}
          </span>
        </div>

        {report.issues.length === 0 ? (
          <div className="quality-clean">
            <p>{t("quality.noIssues")}</p>
          </div>
        ) : (
          <div className="issue-list">
            {report.issues.map((issue, index) => (
              <article
                key={`${issue.severity}-${index}`}
                className={`issue issue-${issue.severity}`}
              >
                <div className="issue-head">
                  <SeverityBadge severity={issue.severity} />
                </div>
                <p>{issue.message}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Valeurs manquantes */}
      <section className="card">
        <div className="card-head">
          <div>
            <h2>{t("quality.missingTitle")}</h2>
            <p className="muted">{t("quality.missingValues")}</p>
          </div>
        </div>

        {/* Valeurs manquantes par colonne */}
{report.missing.length > 0 && (
  
    

    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>{t("quality.issueColumn")}</th>
            <th>Type</th>
            <th>{t("quality.count")}</th>
            <th>{t("quality.percent")}</th>
          </tr>
        </thead>

        <tbody>
          {report.missing.map((item) => (
            <tr key={item.column}>
              <td className="strong-cell">{item.column}</td>

              <td>
                <span className="badge badge-neutral">
                  {item.kind}
                </span>
              </td>

              <td>
                {item.count.toLocaleString("fr-FR")}
              </td>

              <td>
                {item.pct === null
                  ? "—"
                  : `${item.pct.toLocaleString("fr-FR")} %`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
)}
      </section>

      {/* Doublons */}
<section className="card">
  <div className="card-head">
    <div>
      <h2>{t("quality.duplicatesTitle")}</h2>
      <p className="muted">{t("quality.duplicates")}</p>
    </div>

    <span className="badge badge-neutral">
      {report.duplicates.count}
    </span>
  </div>

  {report.duplicates.count === 0 ? (
    <div className="quality-clean">
      <p>{t("quality.noIssues")}</p>
    </div>
  ) : (
    <>
      {report.duplicates.groups?.map((group, index) => (
        <div className="duplicate-group" key={index}>
          <div className="card-head">
            <strong>Groupe {index + 1}</strong>

            <span className="badge badge-neutral">
              {group.rows.length} lignes identiques
            </span>
          </div>

          <div className="duplicate-rows">
            {group.rows.map((row) => (
              <span className="badge badge-neutral" key={row}>
                Ligne {row}
              </span>
            ))}
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {Object.keys(group.values).map((column) => (
                    <th key={column}>{column}</th>
                  ))}
                </tr>
              </thead>

              <tbody>
                <tr>
                  {Object.entries(group.values).map(([column, value]) => (
                    <td key={column}>
                      {value === null || value === undefined
                        ? "—"
                        : String(value)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {!report.duplicates.groups?.length && (
        <p className="muted">
          Lignes concernées : {report.duplicates.example_rows.join(", ")}
        </p>
      )}
    </>
  )}
</section>

      {/* Valeurs atypiques */}
      <section className="card">
        <div className="card-head">
          <div>
            <h2>{t("quality.outliersTitle")}</h2>
            <p className="muted">{t("quality.outliers")}</p>
          </div>
          <span className="badge badge-neutral">
            {report.outliers.length}
          </span>
        </div>

        {report.outliers.length === 0 ? (
          <p className="muted">Aucune valeur atypique détectée.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t("quality.issueColumn")}</th>
                  <th>{t("quality.count")}</th>
                  <th>{t("quality.percent")}</th>
                  <th>Bornes normales</th>
                  <th>Min</th>
                  <th>Max</th>
                  <th>Exemples</th>
                </tr>
              </thead>
              <tbody>
                {report.outliers.map((item) => (
                  <tr key={item.column}>
                    <td className="strong-cell">{item.column}</td>
                    <td>{item.count}</td>
                    <td>{item.pct ?? 0}%</td>
                    <td>
                      {item.lower_bound === null
                        ? "—"
                        : `${item.lower_bound} à ${item.upper_bound}`}
                    </td>
                    <td>{item.min ?? "—"}</td>
                    <td>{item.max ?? "—"}</td>
                    <td>{item.examples.join(", ") || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Corrélations */}
      <section className="card">
        <div className="card-head">
          <div>
            <h2>{t("quality.correlations")}</h2>
            <p className="muted">{t("quality.noCorrelation")}</p>
          </div>
        </div>

        <CorrelationMatrix data={report.correlations} />

        {report.correlations.strong_pairs.length > 0 && (
          <div className="issue-groups">
            <h3>{t("quality.correlations")}</h3>
            {report.correlations.strong_pairs.map((pair) => (
              <div
                className="issue issue-low"
                key={`${pair.a}-${pair.b}`}
              >
                <p>
                  <strong>{pair.a} ↔ {pair.b}</strong>
                  {" : "}
                  r = {pair.r.toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
