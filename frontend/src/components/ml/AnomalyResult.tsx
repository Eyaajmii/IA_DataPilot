import { useTranslation } from "react-i18next";
import {
  Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import type { AnomalyResult as Result } from "../../lib/ml";

export default function AnomalyResult({ result }: { result: Result }) {
  const { t, i18n } = useTranslation();
  const nf = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2 });

  if (result.n_anomalies === 0)
    return <div className="insight-banner"><p>{t("ml.noAnomalies")}</p></div>;

  return (
    <div className="tab-stack">
      <div className="insight-banner" role="status">
        <p>
          <strong>
            {t("ml.anomalyBanner", {
              n: nf.format(result.n_anomalies),
              total: nf.format(result.n_rows),
              pct: result.pct ?? 0,
            })}
          </strong>
        </p>
      </div>

      <div className="chart-grid">
        <div className="chart-frame">
          <div className="chart-frame-head"><h3>{t("ml.results")}</h3></div>
          <div className="chart-frame-body">
            <dl className="definition-list">
              <div><dt>{t("ml.anomalies")}</dt><dd>{nf.format(result.n_anomalies)}</dd></div>
              <div><dt>{t("ml.normalCount")}</dt>
                <dd>{nf.format(result.n_rows - result.n_anomalies)}</dd></div>
              <div><dt>{t("ml.anomalyPercent")}</dt><dd>{result.pct} %</dd></div>
              <div><dt>{t("ml.threshold")}</dt><dd>{result.threshold ?? "—"}</dd></div>
              <div><dt>{t("ml.contamination")}</dt><dd>{result.contamination * 100} %</dd></div>
              <div><dt>{t("ml.estimators")}</dt><dd>{result.n_estimators}</dd></div>
              <div><dt>{t("ml.featuresUsed")}</dt><dd>{result.columns.join(", ")}</dd></div>
            </dl>
          </div>
        </div>

        <div className="chart-frame">
          <div className="chart-frame-head"><h3>{t("ml.distribution")}</h3></div>
          <div className="chart-frame-body" dir="ltr">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={result.histogram}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={3} />
                <YAxis allowDecimals={false} width={44} />
                <Tooltip />
                <Legend />
                <Bar dataKey="normal" stackId="s" name={t("ml.normal")} fill="#4f46e5" />
                <Bar dataKey="anomaly" stackId="s" name={t("ml.anomalies")} fill="#ef4444" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="chart-frame">
        <div className="chart-frame-head"><h3>{t("ml.topAnomalies")}</h3></div>
        <div className="chart-frame-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t("ml.row")}</th>
                  <th>{t("ml.score")}</th>
                  {result.columns.map((c) => <th key={c}>{c}</th>)}
                  <th>{t("ml.mostUnusual")}</th>
                </tr>
              </thead>
              <tbody>
                {result.top.map((r) => (
                  <tr key={r.row}>
                    <td>{r.row}</td>
                    <td>
                      <span className="score-bar"><span style={{ width: `${(r.score ?? 0) * 100}%` }} /></span>
                      {r.score}
                    </td>
                    {result.columns.map((c) => <td key={c}>{r.values[c] ?? "—"}</td>)}
                    <td>
                      {r.drivers.map((d) => (
                        <span key={d.column} className="chip">
                          {d.column} {(d.z ?? 0) >= 0 ? t("ml.higher") : t("ml.lower")}
                        </span>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}