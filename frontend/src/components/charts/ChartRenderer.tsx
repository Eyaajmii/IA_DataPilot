import { useTranslation } from "react-i18next";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis,
} from "recharts";
import type { ChartRequest, ChartResult } from "../../lib/charts";
import CorrelationMatrix from "../quality/CorrelationMatrix";
import BoxPlot from "./BoxPlot";

const COLORS = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444",
  "#8b5cf6", "#14b8a6", "#f97316", "#64748b", "#ec4899"];

interface Props {
  result: ChartResult;
  request: ChartRequest;
}

export default function ChartRenderer({ result, request }: Props) {
  const { t } = useTranslation();
  const valueName =
    request.y && request.aggregation !== "count"
      ? `${t(`charts.${request.aggregation}`)} (${request.y})`
      : t("charts.count");

  const empty = <p className="muted">{t("charts.noData")}</p>;

  switch (result.type) {
    case "box":
      return result.box ? <BoxPlot box={result.box} /> : empty;

    case "correlation":
      return result.correlation ? <CorrelationMatrix data={result.correlation} /> : empty;

    case "scatter":
      if (result.points.length === 0) return empty;
      return (
        <div dir="ltr">
          <ResponsiveContainer width="100%" height={320}>
            <ScatterChart margin={{ left: 8, right: 16, top: 8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" dataKey="x" name={request.x} />
              <YAxis type="number" dataKey="y" name={request.y} width={56} />
              <Tooltip cursor={{ strokeDasharray: "3 3" }} />
              <Scatter data={result.points} fill={COLORS[0]} fillOpacity={0.6} />
            </ScatterChart>
          </ResponsiveContainer>
          <p className="muted">{result.points.length} {t("charts.points")}</p>
        </div>
      );

    case "pie":
      if (result.data.length === 0) return empty;
      return (
        <div dir="ltr">
          <ResponsiveContainer width="100%" height={320}>
            <PieChart>
              <Pie data={result.data} dataKey="value" nameKey="label" outerRadius={110} label>
                {result.data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
              <Legend formatter={(v) => <span className="legend-label">{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      );

    case "line":
      if (result.data.length === 0) return empty;
      return (
        <div dir="ltr">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={result.data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} minTickGap={28} />
              <YAxis width={52} />
              <Tooltip />
              <Line type="monotone" dataKey="value" name={valueName}
                stroke={COLORS[0]} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      );

    case "missing":
    case "bar":
    case "histogram": {
      if (result.data.length === 0) return empty;
      const horizontal = result.type !== "histogram";
      const name = result.type === "missing" ? t("charts.missingChart") : valueName;
      return (
        <div dir="ltr">
          <ResponsiveContainer width="100%"
            height={horizontal ? Math.max(260, result.data.length * 30) : 300}>
            <BarChart data={result.data} layout={horizontal ? "vertical" : "horizontal"}
              margin={{ left: 8, right: 16 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={!horizontal} horizontal={horizontal ? false : true} />
              {horizontal ? (
                <>
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis type="category" dataKey="label" width={120} tick={{ fontSize: 12 }} />
                </>
              ) : (
                <>
                  <XAxis dataKey="label" tick={false} />
                  <YAxis allowDecimals={false} width={44} />
                </>
              )}
              <Tooltip />
              <Bar dataKey="value" name={name} fill={COLORS[0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      );
    }
  }
}