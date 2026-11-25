
import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";

import ErrorMessage from "../components/common/ErrorMessage";
import Icon, { type IconName } from "../components/common/Icon";
import Loader from "../components/common/Loader";
import QualityReport from "../components/quality/QualityReport";

import { extractError, isNotFound } from "../lib/errors";
import { formatDate, formatNumber, formatBytes } from "../lib/format";
import { getDataset, previewDataset } from "../services/datasets";
import type { Dataset, DatasetPreview } from "../lib/dataset";

type DatasetTab = "overview" | "quality";

const TABS: { key: DatasetTab; label: string; icon: IconName }[] = [
  { key: "overview", label: "Aperçu", icon: "database" },
  { key: "quality", label: "Qualité", icon: "shield" },
];

const VALID_TABS = new Set<DatasetTab>(["overview", "quality"]);

export default function DatasetPage() {
  const { id } = useParams<{ id: string }>();
  const { i18n } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [preview, setPreview] = useState<DatasetPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const tabParam = searchParams.get("tab") as DatasetTab | null;
  const tab: DatasetTab =
    tabParam && VALID_TABS.has(tabParam) ? tabParam : "overview";

  const setTab = (next: DatasetTab) => {
    const params = new URLSearchParams(searchParams);
    params.set("tab", next);
    setSearchParams(params, { replace: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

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
    } catch (err) {
      if (isNotFound(err)) setNotFound(true);
      setError(extractError(err, "Impossible de charger ce jeu de données."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <Loader label="Chargement du jeu de données..." />;
  }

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

      {/* Dataset header */}
      <header className="dataset-header">
        <div className="dataset-header-main">

          <span className="file-badge file-badge-lg">
            {dataset.file_type.toUpperCase()}
          </span>

          <div>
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

      {/* Tabs */}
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

      {/* Tab content */}
      <div className="tab-panel" role="tabpanel">

        {tab === "overview" && (
          <>
            {/* Column types */}
            <section className="card dataset-section">
              <div className="section-heading">
                <div>
                  <h2>Types de colonnes détectés</h2>
                  <p className="muted">
                    Structure et informations des colonnes de votre fichier.
                  </p>
                </div>
                <span className="section-icon">
                  <Icon name="database" size={20} />
                </span>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Colonne</th>
                      <th>Type détecté</th>
                      <th>Type technique</th>
                      <th>Valeurs uniques</th>
                      <th>Manquantes</th>
                    </tr>
                  </thead>

                  <tbody>
                    {dataset.column_types.map((column) => (
                      <tr key={column.name}>
                        <td>
                          <strong>{column.name}</strong>
                        </td>

                        <td>
                          <span className={`kind kind-${column.kind}`}>
                            {column.kind}
                          </span>
                        </td>

                        <td>{column.dtype}</td>

                        <td>{formatNumber(column.unique, i18n.language, 0)}</td>

                        <td>{formatNumber(column.missing, i18n.language, 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Data preview */}
            {preview && (
              <section className="card dataset-section">
                <div className="section-heading">
                  <div>
                    <h2>Aperçu des données</h2>
                    <p className="muted">
                      {preview.rows.length} premières lignes de votre fichier.
                    </p>
                  </div>

                  <span className="section-icon">
                    <Icon name="table" size={20} />
                  </span>
                </div>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        {preview.columns.map((column) => (
                          <th key={column}>{column}</th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {preview.rows.map((row, rowIndex) => (
                        <tr key={rowIndex}>
                          {row.map((cell, cellIndex) => (
                            <td key={cellIndex}>
                              {cell === null || cell === undefined
                                ? "—"
                                : String(cell)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}

        {tab === "quality" && (
          <QualityReport datasetId={dataset.id} />
        )}

      </div>
    </div>
  );
}
