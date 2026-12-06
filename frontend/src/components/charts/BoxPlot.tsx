import { useTranslation } from "react-i18next";
import type { BoxStats } from "../../lib/charts";

export default function BoxPlot({ box }: { box: BoxStats }) {
  const { t } = useTranslation();
  const all = [box.min, box.max, ...box.outliers];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const span = hi - lo || 1;
  const X = (v: number) => 40 + ((v - lo) / span) * 520;
  const mid = 60;

  const ticks: [string, number][] = [
    [t("charts.min"), box.min], [t("charts.q1"), box.q1], [t("charts.median"), box.median],
    [t("charts.q3"), box.q3], [t("charts.max"), box.max],
  ];

  return (
    <svg className="box-plot" viewBox="0 0 600 130" role="img">
      <line x1={X(box.min)} x2={X(box.max)} y1={mid} y2={mid} stroke="#64748b" strokeWidth={2} />
      <line x1={X(box.min)} x2={X(box.min)} y1={mid - 10} y2={mid + 10} stroke="#64748b" strokeWidth={2} />
      <line x1={X(box.max)} x2={X(box.max)} y1={mid - 10} y2={mid + 10} stroke="#64748b" strokeWidth={2} />
      <rect x={X(box.q1)} y={mid - 22} width={Math.max(2, X(box.q3) - X(box.q1))} height={44}
        fill="#e0e7ff" stroke="#4f46e5" strokeWidth={2} rx={4} />
      <line x1={X(box.median)} x2={X(box.median)} y1={mid - 22} y2={mid + 22} stroke="#4f46e5" strokeWidth={3} />
      <circle cx={X(box.mean)} cy={mid} r={4} fill="#f59e0b" />
      {box.outliers.map((o, i) => (
        <circle key={i} cx={X(o)} cy={mid} r={3.5} fill="none" stroke="#dc2626" strokeWidth={1.5} />
      ))}
      {ticks.map(([label, v]) => (
        <text key={label} x={X(v)} y={112} textAnchor="middle" fontSize={11} fill="#475569">
          {label}: {v}
        </text>
      ))}
      {box.outliers.length > 0 && (
        <text x={300} y={16} textAnchor="middle" fontSize={11} fill="#dc2626">
          {t("charts.outliers")} : {box.outliers.length}
        </text>
      )}
    </svg>
  );
}