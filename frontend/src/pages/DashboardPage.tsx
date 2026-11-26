
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import PageHeader from "../components/common/PageHeader";
import Icon from "../components/common/Icon";
import StatCard from "../components/common/StatCard";
import Loader from "../components/common/Loader";
import ErrorMessage from "../components/common/ErrorMessage";

import { useAuth } from "../hooks/useAuth";
import { extractError } from "../lib/errors";
import { formatNumber } from "../lib/format";
import { type Dataset } from "../lib/dataset";
import { listDatasets } from "../services/datasets";

export default function DashboardPage() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();

  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Charger les datasets
  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await listDatasets();

      // Trier du plus récent au plus ancien
      const recent = [...result].sort(
        (a, b) =>
          new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime()
      );

      setDatasets(recent.slice(0, 5));
    } catch (err) {
      setError(extractError(err, t("errors.loadFailed")));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const firstName =
    user?.full_name?.split(" ")[0] ||
    user?.email?.split("@")[0] ||
    "";

  // Chargement
  if (loading) return <Loader />;

  // Erreur
  if (error) {
    return <ErrorMessage message={error} onRetry={load} />;
  }

  const empty = datasets.length === 0;

  return (
    <div className="page">

      {/* En-tête du Dashboard */}
      <PageHeader
        eyebrow={t("dashboard.welcome")}
        title={`${t("dashboard.greeting")}, ${firstName}`}
        subtitle={t("dashboard.subtitle")}
        actions={
          <>
            <Link className="btn btn-secondary" to="/datasets">
              <Icon name="database" size={17} />
              {t("dashboard.explore")}
            </Link>

            <Link className="btn btn-primary" to="/upload">
              <Icon name="upload" size={17} />
              {t("dashboard.upload")}
            </Link>
          </>
        }
      />

      {empty ? (

        /* Aucun dataset */
        <section className="card empty-state empty-state-lg">
          <span className="empty-icon" aria-hidden="true">
            <Icon name="spark" size={30} />
          </span>

          <h3>{t("dashboard.emptyTitle")}</h3>

          <p>{t("dashboard.emptyText")}</p>

          <Link className="btn btn-primary" to="/upload">
            <Icon name="upload" size={17} />
            {t("dashboard.upload")}
          </Link>
        </section>

      ) : (
        <>
          {/* Statistiques */}
          <section className="stats-grid">
            <StatCard
              label={t("dashboard.datasets")}
              value={formatNumber(datasets.length, i18n.language, 0)}
              icon={<Icon name="database" size={19} />}
              tone="primary"
              hint={`${formatNumber(datasets.reduce((sum, d) => sum + d.n_rows, 0), i18n.language, 0)} ${t("dashboard.rows").toLowerCase()}`}
            />
          </section>

          {/* Jeux de données récents */}
          <div className="dashboard-columns">
            <section className="card">
              <div className="card-head">
                <div>
                  <h2>{t("dashboard.recentDatasets")}</h2>
                  <p className="muted">{t("dashboard.subtitle")}</p>
                </div>

                <Link className="link" to="/datasets">
                  {t("dashboard.viewAll")}
                  <Icon name="arrowRight" size={15} />
                </Link>
              </div>

              <div className="list">
                {datasets.map((dataset) => (
                  <Link
                    className="list-row list-row-link"
                    key={dataset.id}
                    to={`/datasets/${dataset.id}`}
                  >
                    <span className="list-icon">
                      <Icon name="database" size={18} />
                    </span>

                    <span className="list-body">
                      <strong>{dataset.name}</strong>

                      <small>
                        {formatNumber(dataset.n_rows, i18n.language, 0)}
                        {" "}{t("common.rows")}
                        {" · "}
                        {dataset.n_cols} {t("common.columns")}
                        {" · "}
                        {new Date(dataset.created_at).toLocaleDateString(
                          i18n.language,
                          {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          }
                        )}
                      </small>
                    </span>

                    <span className="badge badge-neutral">
                      {dataset.file_type.toUpperCase()}
                    </span>

                    <Icon
                      name="arrowRight"
                      size={16}
                      className="list-arrow"
                    />
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
