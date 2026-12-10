import { useTranslation } from "react-i18next";
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { CLUSTER_COLORS, type ClusteringResult as Result } from "../../lib/ml";

import ClusterRadar from "./ClusterRadar";
import PcaScatter from "./PcaScatter";


export default function ClusteringResult({ result }: { result: Result }) {
  const { t, i18n } = useTranslation();
  const nf = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2 });

  const sizes = result.clusters.map((c) => ({
    label: `${t("ml.cluster")} ${c.cluster + 1}`,
    value: c.size,
  }));
  const scores = result.scores.map((s) => ({ k: s.k, value: s.silhouette }));

  return (
    <div className="tab-stack">
      <div className="insight-banner" role="status">
        <p>
          <strong>{t(`ml.quality.${result.quality}`)}</strong>
          {" · "}
          {t("ml.silhouette")} : {result.silhouette ?? "—"} · {result.k} {t("ml.clusters").toLowerCase()}
          {" "}({result.auto_k ? t("ml.autoK") : t("ml.fixedK")})
        </p>
      </div>
      {result.sampled_for_selection && <p className="muted">{t("ml.sampled")}</p>}
      <div className="chart-frame">
        <div className="chart-frame-head"><h3>{t("ml.clusterMeans")}</h3></div>
        <div className="chart-frame-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t("ml.cluster")}</th>
                  <th>{t("ml.size")}</th>
                  {result.columns.map((c) => <th key={c}>{c}</th>)}
                  <th>{t("ml.distinctive")}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><em>{t("ml.overall")}</em></td>
                  <td>{nf.format(result.n_rows)}</td>
                  {result.columns.map((c) => (
                    <td key={c}>{nf.format(result.global_means[c] ?? 0)}</td>
                  ))}
                  <td>—</td>
                </tr>
                {result.clusters.map((c) => (
                  <tr key={c.cluster}>
                    <td>
                      <span className="cluster-dot"
                        style={{ background: CLUSTER_COLORS[c.cluster % CLUSTER_COLORS.length] }} />
                      {c.cluster + 1}
                    </td>
                    <td>{nf.format(c.size)} ({c.pct} %)</td>
                    {result.columns.map((col) => (
                      <td key={col}>{nf.format(c.means[col] ?? 0)}</td>
                    ))}
                    <td>
                      {c.distinctive.map((d) => (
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
      <div className="chart-grid">
        {result.pca && <PcaScatter pca={result.pca} k={result.k} />}
        {result.clusters.every((c) => c.z) && <ClusterRadar result={result} />}
        <div className="chart-frame">
          <div className="chart-frame-head"><h3>{t("ml.results")}</h3></div>
          <div className="chart-frame-body">
            <dl className="definition-list">
              <div><dt>{t("ml.nClusters")}</dt><dd>{result.k}</dd></div>
              <div><dt>{t("ml.silhouette")}</dt><dd>{result.silhouette ?? "—"}</dd></div>
              <div><dt>{t("ml.rows")}</dt><dd>{nf.format(result.n_rows)}</dd></div>
              <div><dt>{t("ml.featuresUsed")}</dt><dd>{result.columns.join(", ")}</dd></div>
            </dl>
          </div>
        </div>

        <div className="chart-frame">
          <div className="chart-frame-head"><h3>{t("ml.sizesTitle")}</h3></div>
          <div className="chart-frame-body" dir="ltr">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={sizes}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} width={48} />
                <Tooltip />
                <Bar dataKey="value" name={t("ml.size")}>
                  {sizes.map((_, i) => (
                    <Cell key={i} fill={CLUSTER_COLORS[i % CLUSTER_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {scores.length > 1 && (
          <div className="chart-frame">
            <div className="chart-frame-head"><h3>{t("ml.scoresTitle")}</h3></div>
            <div className="chart-frame-body" dir="ltr">
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={scores}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="k" />
                  <YAxis domain={[0, 1]} width={40} />
                  <Tooltip />
                  <Line type="monotone" dataKey="value" name={t("ml.silhouette")}
                    stroke={CLUSTER_COLORS[0]} strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      
    </div>
  );
}