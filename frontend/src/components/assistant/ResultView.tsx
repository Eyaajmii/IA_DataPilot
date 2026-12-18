import { useTranslation } from "react-i18next";
import type { Cell, Question } from "../../lib/assistant";

export default function ResultView({ q }: { q: Question }) {
  const { t, i18n } = useTranslation();
  const r = q.result;
  if (!r || r.rows.length === 0) return null;

  const nf = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 4 });
  const fmt = (v: Cell) => (typeof v === "number" ? nf.format(v) : v === null ? "—" : String(v));

  const op = q.operation ?? {};
  const cols = ["column", "column_b", "group_by", "date_column"]
    .map((k) => op[k])
    .filter((v): v is string => typeof v === "string");
  const title = [t(`assistant.op.${r.operation}`, { defaultValue: r.operation }), cols.join(" / ")]
    .filter(Boolean)
    .join(" — ");

  if (r.rows.length === 1 && r.columns.length === 1) {
    return (
      <div className="assistant-result scalar-result">
        <span className="result-title">{title}</span>
        <strong className="result-value">{fmt(r.rows[0][0])}</strong>
      </div>
    );
  }

  const barChart =
    r.columns.length === 2 &&
    r.rows.length > 1 &&
    r.rows.length <= 8 &&
    r.rows.every((row) => typeof row[1] === "number");
  const max = barChart ? Math.max(...r.rows.map((row) => Math.abs(row[1] as number)), 1e-9) : 1;

  return (
    <div className="assistant-result">
      <span className="result-title">{title}</span>

      {barChart && (
        <div className="mini-chart" dir="ltr">
          {r.rows.map((row, i) => (
            <div className="mini-bar" key={i}>
              <span className="mini-bar-label" title={fmt(row[0])}>{fmt(row[0])}</span>
              <span className="mini-bar-track">
                <span style={{ width: `${(Math.abs(row[1] as number) / max) * 100}%` }} />
              </span>
              <strong>{fmt(row[1])}</strong>
            </div>
          ))}
        </div>
      )}

      <div className="table-wrap assistant-table">
        <table>
          <thead>
            <tr>{r.columns.map((c) => <th key={c}>{c}</th>)}</tr>
          </thead>
          <tbody>
            {r.rows.map((row, i) => (
              <tr key={i}>{row.map((v, j) => <td key={j}>{fmt(v)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>

      {r.truncated && <span className="result-meta">{t("assistant.truncated")}</span>}
    </div>
  );
}