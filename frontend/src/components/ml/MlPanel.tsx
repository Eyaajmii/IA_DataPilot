import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ColumnInfo } from "../../lib/dataset";
import AnomalyPanel from "./AnomalyPanel";
import ClusteringPanel from "./ClusteringPanel";

export default function MlPanel({ datasetId, columns }: { datasetId: string; columns: ColumnInfo[] }) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<"clustering" | "anomaly">("clustering");

  return (
    <>
      <h2>{t("ml.title")}</h2>
      <p className="muted">{t("ml.subtitle")}</p>
      <div className="tabs" role="tablist">
        {(["clustering", "anomaly"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m}
            className={`tab ${mode === m ? "active" : ""}`} onClick={() => setMode(m)}>
            {t(`ml.${m}`)}
          </button>
        ))}
      </div>
      {mode === "clustering"
        ? <ClusteringPanel datasetId={datasetId} columns={columns} />
        : <AnomalyPanel datasetId={datasetId} columns={columns} />}
    </>
  );
}