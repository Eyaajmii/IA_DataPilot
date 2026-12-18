
import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import ErrorMessage from "../components/common/ErrorMessage";
import Icon, { type IconName } from "../components/common/Icon";
import Loader from "../components/common/Loader";

import QualityReport from "../components/quality/QualityReport";
import CleaningPanel from "../components/cleaning/CleaningPanel";
import ChangeLog from "../components/cleaning/ChangeLog";

import { extractError, isNotFound } from "../lib/errors";
import { formatDate, formatNumber, formatBytes } from "../lib/format";
import type { Dataset, DatasetPreview } from "../lib/dataset";
import type { CleaningLog } from "../lib/cleaning";

import { getDataset, previewDataset } from "../services/datasets";
import { getCleaningLog } from "../services/cleaning";
import OverviewTab from "../components/dataset/AprecuTab";
import ChartsPanel from "../components/charts/ChartsPanel";
//import ClusteringPanel from "../components/ml/ClusteringPanel";
import MlPanel from "../components/ml/MlPanel";
import ChatBox from "../components/assistant/ChatBox";
type DatasetTab = "overview" | "quality" |"charts"| "cleaning"| "ml" | "assistant";

const TABS: {
  key: DatasetTab;
  label: string;
  icon: IconName;
}[] = [
  { key: "overview", label: "Aperçu", icon: "database" },
  { key: "quality", label: "Qualité", icon: "shield" },
  { key: "charts", label: "Graphiques", icon: "barChart" },
  { key: "cleaning", label: "Nettoyage", icon: "cleaning" },
  { key: "ml", label: "Analyse ML", icon: "brain" },
  {key:"assistant", label:"Assistant", icon:"assistant"},
];

const VALID_TABS = new Set<DatasetTab>([
  "overview",
  "quality",
  "charts",
  "cleaning",
  "ml",
  "assistant",
]);

export default function DatasetPage() {
  const { id } = useParams<{ id: string }>();
  const { i18n } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [preview, setPreview] = useState<DatasetPreview | null>(null);
  const [log, setLog] = useState<CleaningLog[]>([]);
  const [version, setVersion] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const tabParam = searchParams.get("tab") as DatasetTab | null;

  const tab: DatasetTab =
    tabParam && VALID_TABS.has(tabParam)
      ? tabParam
      : "overview";

  // Navigation entre les onglets
  const setTab = (next: DatasetTab) => {
    const params = new URLSearchParams(searchParams);
    params.set("tab", next);

    setSearchParams(params, { replace: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Chargement du dataset, de l'aperçu et du journal
  const load = useCallback(async () => {
    if (!id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    setNotFound(false);

    try {
      const [data, previewData] = await Promise.all([
        getDataset(id),
        previewDataset(id),
      ]);

      setDataset(data);
      setPreview(previewData);
      setVersion((v) => v + 1);

      // Le journal est chargé indépendamment
      try {
        const cleaningHistory = await getCleaningLog(id);
        setLog(cleaningHistory);
      } catch {
        setLog([]);
      }
    } catch (err) {
      if (isNotFound(err)) {
        setNotFound(true);
      }

      setError(
        extractError(
          err,
          "Impossible de charger ce jeu de données."
        )
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  // État de chargement
  if (loading) {
    return <Loader label="Chargement du jeu de données..." />;
  }

  // Dataset introuvable
  if (notFound || (!dataset && error)) {
    return (
      <div className="page">
        <div className="card empty-state">
          <span className="empty-icon" aria-hidden="true">
            <Icon name="database" size={28} />
          </span>

          <h3>Jeu de données introuvable</h3>

          <p className="muted">
            Ce fichier n'existe pas ou a été supprimé.
          </p>

          <Link to="/datasets" className="btn btn-secondary">
            <Icon name="arrowLeft" size={16} />
            Retour aux jeux de données
          </Link>
        </div>
      </div>
    );
  }

  if (error) {
    return <ErrorMessage message={error} onRetry={load} />;
  }

  if (!dataset) return null;

  return (
    <div className="page dataset-page">

      {/* Breadcrumb */}
      <div className="dataset-breadcrumb">
        <Link to="/datasets">
          <Icon name="arrowLeft" size={15} />
          Mes jeux de données
        </Link>
      </div>

      {/* En-tête du dataset */}
      <header className="dataset-header">
        <div className="dataset-header-main">

          <span className="file-badge file-badge-lg">
            {dataset.file_type.toUpperCase()}
          </span>

          <div className="dataset-header-info">
            <h1>{dataset.name}</h1>

            <p className="dataset-filename">
              {dataset.original_filename ?? dataset.name}
            </p>

            <div className="dataset-meta">
              <span>
                <Icon name="database" size={14} />
                {formatNumber(dataset.n_rows, i18n.language, 0)} lignes
              </span>

              <span>
                {formatNumber(dataset.n_cols, i18n.language, 0)} colonnes
              </span>

              <span>
                {formatBytes(dataset.size_bytes)}
              </span>

              <span>
                Importé le {formatDate(dataset.created_at, i18n.language)}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation des onglets */}
      <nav
        className="tabs"
        role="tablist"
        aria-label="Sections du jeu de données"
      >
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={`tab ${tab === item.key ? "active" : ""}`}
            onClick={() => setTab(item.key)}
          >
            <Icon name={item.icon} size={16} />
            {item.label}
          </button>
        ))}
      </nav>

      {/* Contenu des onglets */}
      {/* Contenu des onglets */}
<div className="tab-panel" role="tabpanel">

  {/* ONGLET APERÇU */}
  {tab === "overview" && preview && (
    <OverviewTab
      dataset={dataset}
      preview={preview}
      onTab={(next) => {
        if (VALID_TABS.has(next as DatasetTab)) {
          setTab(next as DatasetTab);
        }
      }}
    />
  )}

  {/* ONGLET QUALITÉ */}
  {tab === "quality" && (
    <div className="dataset-tab-content">
      <QualityReport datasetId={dataset.id} />
    </div>
  )}
  {tab === "charts" && (
          <div className="dataset-tab-content">
            <ChartsPanel
              key={version}
              datasetId={dataset.id}
              columns={dataset.column_types}
            />
          </div>
        )}
  {/* ONGLET NETTOYAGE */}
  
  {tab === "cleaning" && (
  <div className="dataset-tab-content tab-stack">
    <CleaningPanel
      datasetId={dataset.id}
      columns={dataset.column_types}
      onChanged={load}
    />

    <ChangeLog entries={log} />
  </div>
  )}
  {tab === "ml" && (
    <div className="dataset-tab-content">
      <MlPanel key={version} datasetId={dataset.id} columns={dataset.column_types} />
    </div>
  )}
  {tab === "assistant" && (
  <div className="dataset-tab-content">
    <ChatBox datasetId={dataset.id} datasetName={dataset.name} columns={dataset.column_types} />
  </div>
)}
  </div>
</div>
  );
}
