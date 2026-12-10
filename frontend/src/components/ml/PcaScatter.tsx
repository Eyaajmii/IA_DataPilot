import { useTranslation } from "react-i18next";
import {
  CartesianGrid, Legend, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis,
} from "recharts";
import { CLUSTER_COLORS, type ClusteringResult } from "../../lib/ml";

export default function PcaScatter({ pca, k }: { pca: NonNullable<ClusteringResult["pca"]>; k: number }) {
  const { t } = useTranslation();
  const [v1, v2] = pca.explained;
  const pct = (v: number | null) => (v === null ? "" : ` (${(v * 100).toFixed(1)} %)`);

  return (
    <div className="chart-frame">
      <div className="chart-frame-head">
        <h3>{t("ml.pca")}</h3>
        <p className="muted" style={{ margin: "4px 0 0" }}>
          {t("ml.explainedVariance")} : {((((v1 ?? 0) + (v2 ?? 0)) * 100)).toFixed(1)} %
        </p>
      </div>
      <div className="chart-frame-body" dir="ltr">
        <ResponsiveContainer width="100%" height={340}>
          <ScatterChart margin={{ left: 8, right: 16, top: 8, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" dataKey="x" name="PC1" tick={{ fontSize: 11 }}
              label={{ value: `PC1${pct(v1)}`, position: "insideBottom", offset: -4, fontSize: 11 }} />
            <YAxis type="number" dataKey="y" name="PC2" width={44} tick={{ fontSize: 11 }}
              label={{ value: `PC2${pct(v2)}`, angle: -90, position: "insideLeft", fontSize: 11 }} />
            <Tooltip cursor={{ strokeDasharray: "3 3" }} />
            <Legend />
            {Array.from({ length: k }, (_, c) => (
              <Scatter key={c} name={`${t("ml.cluster")} ${c + 1}`}
                data={pca.points.filter((p) => p.cluster === c)}
                fill={CLUSTER_COLORS[c % CLUSTER_COLORS.length]} fillOpacity={0.65} />
            ))}
          </ScatterChart>
        </ResponsiveContainer>
        <p className="muted">{t("ml.pcaHint")}</p>
      </div>
    </div>
  );
}