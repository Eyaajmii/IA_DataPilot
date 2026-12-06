import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { extractError } from "../../lib/errors";
import type { ColumnInfo } from "../../lib/dataset";
import {
  AGGREGATIONS, CHART_TYPES, DEFAULT_REQUEST, FREQUENCIES,
  type ChartRequest, type ChartResult, type ChartType,
} from "../../lib/charts";
import { buildChart } from "../../services/visualizations";
import ChartRenderer from "./ChartRenderer";

interface Props {
  datasetId: string;
  columns: ColumnInfo[];
}

const NEEDS_X: ChartType[] = ["histogram", "bar", "pie", "line", "scatter", "box"];
const NEEDS_Y: ChartType[] = ["scatter"];
const OPTIONAL_Y: ChartType[] = ["bar", "pie", "line"];

function xPool(type: ChartType, cols: ColumnInfo[]): ColumnInfo[] {
  if (type === "histogram" || type === "box" || type === "scatter")
    return cols.filter((c) => c.kind === "numeric");
  if (type === "line") return cols.filter((c) => c.kind === "temporal");
  return cols.filter((c) => c.kind !== "text");
}

function suggest(cols: ColumnInfo[]): ChartRequest[] {
  const base = DEFAULT_REQUEST;
  const num = cols.filter((c) => c.kind === "numeric");
  const cat = cols.filter((c) => c.kind === "categorical");
  const tmp = cols.filter((c) => c.kind === "temporal");
  const out: ChartRequest[] = [];
  if (num[0]) out.push({ ...base, type: "histogram", x: num[0].name });
  if (cat[0]) out.push({ ...base, type: "bar", x: cat[0].name });
  if (cat[0] && cat[0].unique <= 8) out.push({ ...base, type: "pie", x: cat[0].name });
  if (tmp[0])
    out.push({
      ...base, type: "line", x: tmp[0].name,
      y: num[0]?.name, aggregation: num[0] ? "sum" : "count",
    });
  if (num.length >= 2) out.push({ ...base, type: "scatter", x: num[0].name, y: num[1].name });
  if (num[0]) out.push({ ...base, type: "box", x: num[0].name });
  if (num.length >= 2) out.push({ ...base, type: "correlation" });
  if (cols.some((c) => c.missing > 0)) out.push({ ...base, type: "missing" });
  return out;
}

export default function ChartsPanel({ datasetId, columns }: Props) {
  const { t } = useTranslation();
  const [req, setReq] = useState<ChartRequest>(DEFAULT_REQUEST);
  const [result, setResult] = useState<ChartResult | null>(null);
  const [shown, setShown] = useState<ChartRequest | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const numeric = useMemo(() => columns.filter((c) => c.kind === "numeric"), [columns]);
  const suggestions = useMemo(() => suggest(columns), [columns]);
  const xs = xPool(req.type, columns);

  const run = async (cfg: ChartRequest) => {
    setError("");
    if (NEEDS_X.includes(cfg.type) && !cfg.x) return setError(t("charts.selectX"));
    if (NEEDS_Y.includes(cfg.type) && !cfg.y) return setError(t("charts.selectX"));
    setLoading(true);
    try {
      setResult(await buildChart(datasetId, cfg));
      setShown(cfg);
    } catch (e) {
      setResult(null);
      setError(extractError(e, t("charts.error")));
    } finally {
      setLoading(false);
    }
  };

  const apply = (cfg: ChartRequest) => {
    setReq(cfg);
    void run(cfg);
  };

  const onType = (type: ChartType) =>
    setReq({ ...DEFAULT_REQUEST, type, x: undefined, y: undefined });

  const chartTitle = shown
    ? [t(`charts.${shown.type}`), shown.x, shown.y].filter(Boolean).join(" · ")
    : t("charts.chartTitle");

  return (
    <>
      <h2>{t("charts.title")}</h2>
      <p className="muted">{t("charts.subtitle")}</p>

      <h3>{t("charts.configure")}</h3>
      <div className="chart-config">
        <label className="field">
          <span>{t("charts.type")}</span>
          <select value={req.type} onChange={(e) => onType(e.target.value as ChartType)}>
            {CHART_TYPES.map((c) => <option key={c} value={c}>{t(`charts.${c}`)}</option>)}
          </select>
        </label>

        {NEEDS_X.includes(req.type) && (
          <label className="field">
            <span>{t("charts.xAxis")}</span>
            <select value={req.x ?? ""} onChange={(e) => setReq({ ...req, x: e.target.value || undefined })}>
              <option value="">{t("charts.selectX")}</option>
              {xs.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
          </label>
        )}

        {(NEEDS_Y.includes(req.type) || OPTIONAL_Y.includes(req.type)) && (
          <label className="field">
            <span>{t("charts.yAxis")}</span>
            <select value={req.y ?? ""} onChange={(e) => setReq({ ...req, y: e.target.value || undefined })}>
              <option value="">
                {NEEDS_Y.includes(req.type) ? t("charts.selectX") : t("charts.selectY")}
              </option>
              {numeric.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select>
          </label>
        )}

        {OPTIONAL_Y.includes(req.type) && req.y && (
          <label className="field">
            <span>{t("charts.aggregation")}</span>
            <select value={req.aggregation}
              onChange={(e) => setReq({ ...req, aggregation: e.target.value as ChartRequest["aggregation"] })}>
              {AGGREGATIONS.map((a) => <option key={a} value={a}>{t(`charts.${a}`)}</option>)}
            </select>
          </label>
        )}

        {req.type === "histogram" && (
          <label className="field">
            <span>{t("charts.bins")}</span>
            <input type="number" min={3} max={50} value={req.bins}
              onChange={(e) => setReq({ ...req, bins: Number(e.target.value) || 10 })} />
          </label>
        )}

        {(req.type === "bar" || req.type === "pie") && (
          <label className="field">
            <span>{t("charts.topN")}</span>
            <input type="number" min={1} max={50} value={req.top_n}
              onChange={(e) => setReq({ ...req, top_n: Number(e.target.value) || 10 })} />
          </label>
        )}

        {req.type === "line" && (
          <label className="field">
            <span>{t("charts.frequency")}</span>
            <select value={req.frequency}
              onChange={(e) => setReq({ ...req, frequency: e.target.value as ChartRequest["frequency"] })}>
              {FREQUENCIES.map((f) => <option key={f} value={f}>{t(`charts.${f}`)}</option>)}
            </select>
          </label>
        )}

        <button type="button" className="btn btn-primary chart-generate"
          disabled={loading} onClick={() => run(req)}>
          {loading ? t("charts.generating") : t("charts.generate")}
        </button>
      </div>

      {numeric.length === 0 && <p className="muted">{t("charts.noNumeric")}</p>}

      {suggestions.length > 0 && (
        <div className="suggestion-chips">
          <strong className="legend-label">{t("charts.autoSuggestions")} :</strong>
          {suggestions.map((s, i) => (
            <button key={i} type="button" className="chip-button" disabled={loading}
              title={t("charts.applySuggestion")} onClick={() => apply(s)}>
              {t(`charts.${s.type}`)}{s.x ? ` · ${s.x}` : ""}{s.y ? ` / ${s.y}` : ""}
            </button>
          ))}
        </div>
      )}

      {error && <div className="alert alert-error" role="alert" style={{ marginTop: 14 }}>
        <div className="alert-body"><p>{error}</p></div>
      </div>}

      <div style={{ marginTop: 16 }}>
        {result && shown ? (
          <div className="chart-frame">
            <div className="chart-frame-head"><h3>{chartTitle}</h3></div>
            <div className="chart-frame-body">
              <ChartRenderer result={result} request={shown} />
            </div>
          </div>
        ) : (
          <div className="chart-frame chart-placeholder">
            <span className="placeholder-icon" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 3v18h18" /><path d="M7 15l4-4 3 3 5-6" />
              </svg>
            </span>
            <p>{t("charts.empty")}</p>
          </div>
        )}
      </div>
    </>
  );
}