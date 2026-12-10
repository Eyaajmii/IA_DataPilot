import { useTranslation } from "react-i18next";
import {
  Bar, BarChart, CartesianGrid, Legend, PolarAngleAxis, PolarGrid, PolarRadiusAxis,
  Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { CLUSTER_COLORS, type ClusteringResult } from "../../lib/ml";

export default function ClusterRadar({ result }: { result: ClusteringResult }) {
  const { t } = useTranslation();
  const rows = result.columns.map((col) => {
    const row: Record<string, string | number> = { column: col };
    result.clusters.forEach((c) => { row[`c${c.cluster}`] = c.z?.[col] ?? 0; });
    return row;
  });
  const name = (c: number) => `${t("ml.cluster")} ${c + 1}`;

  return (
    <div className="chart-frame">
      <div className="chart-frame-head"><h3>{t("ml.radarTitle")}</h3></div>
      <div className="chart-frame-body" dir="ltr">
        <ResponsiveContainer width="100%" height={340}>
          {result.columns.length >= 3 ? (
            <RadarChart data={rows} outerRadius="72%">
              <PolarGrid />
              <PolarAngleAxis dataKey="column" tick={{ fontSize: 11 }} />
              <PolarRadiusAxis tick={{ fontSize: 10 }} />
              {result.clusters.map((c) => (
                <Radar key={c.cluster} name={name(c.cluster)} dataKey={`c${c.cluster}`}
                  stroke={CLUSTER_COLORS[c.cluster % CLUSTER_COLORS.length]}
                  fill={CLUSTER_COLORS[c.cluster % CLUSTER_COLORS.length]} fillOpacity={0.15} />
              ))}
              <Tooltip />
              <Legend />
            </RadarChart>
          ) : (
            <BarChart data={rows}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="column" tick={{ fontSize: 12 }} />
              <YAxis width={40} />
              <Tooltip />
              <Legend />
              {result.clusters.map((c) => (
                <Bar key={c.cluster} name={name(c.cluster)} dataKey={`c${c.cluster}`}
                  fill={CLUSTER_COLORS[c.cluster % CLUSTER_COLORS.length]} />
              ))}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}