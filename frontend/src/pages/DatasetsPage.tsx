import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

//import ConfirmDialog from "../components/common/ConfirmDialog";
import EmptyState from "../components/common/EmptyState";
import ErrorMessage from "../components/common/ErrorMessage";
import Icon from "../components/common/Icon";
import Loader from "../components/common/Loader";
import PageHeader from "../components/common/PageHeader";
//import { useToast } from "../components/common/ToastProvider";
import { extractError } from "../lib/errors";
import { formatBytes, formatDate, formatNumber } from "../lib/format";
import { listDatasets } from "../services/datasets";
import type { Dataset } from "../lib/dataset";

export default function DatasetsPage() {
  const { t, i18n } = useTranslation();
  //const { notify } = useToast();
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  //const [pending, setPending] = useState<Dataset | null>(null);
  //const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setDatasets(await listDatasets());
    } catch (err) {
      setError(extractError(err, t("errors.loadFailed")));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return datasets;
    return datasets.filter(
      (dataset) =>
        dataset.name.toLowerCase().includes(query) ||
        dataset.original_filename.toLowerCase().includes(query)
    );
  }, [datasets, search]);

  /*const confirmDelete = async () => {
    if (!pending) return;
    setDeleting(true);
    try {
      await deleteDataset(pending.id);
      setDatasets((current) => current.filter((item) => item.id !== pending.id));
      notify("success", t("datasets.deleted"));
    } catch (err) {
      notify("error", extractError(err, t("errors.deleteFailed")));
    } finally {
      setDeleting(false);
      setPending(null);
    }
  };*/

  return (
    <div className="page">
      <PageHeader
        title={t("datasets.title")}
        subtitle={t("datasets.subtitle")}
        actions={
          <Link className="btn btn-primary" to="/upload">
            <Icon name="plus" size={17} />
            {t("datasets.newDataset")}
          </Link>
        }
      />

      <div className="toolbar">
        <label className="search-field">
          <Icon name="search" size={17} />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("datasets.search")}
            aria-label={t("datasets.search")}
          />
        </label>
        <span className="toolbar-count">
          {t("datasets.count", { count: filtered.length })}
        </span>
      </div>

      {loading && <Loader />}
      {!loading && error && <ErrorMessage message={error} onRetry={load} />}

      {!loading && !error && filtered.length === 0 && (
        <EmptyState
          title={search ? t("datasets.emptySearch") : t("datasets.empty")}
          text={search ? t("datasets.emptySearchHint") : t("datasets.emptyHint")}
          icon={<Icon name="database" size={28} />}
          action={
            !search ? (
              <Link className="btn btn-primary" to="/upload">
                <Icon name="upload" size={17} />
                {t("dashboard.upload")}
              </Link>
            ) : undefined
          }
        />
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="dataset-grid">
          {filtered.map((dataset) => (
            <article className="dataset-card" key={dataset.id}>
              <div className="dataset-card-top">
                <span className="file-badge">{dataset.file_type.toUpperCase()}</span>
                <span className="badge badge-neutral">{formatBytes(dataset.size_bytes)}</span>
              </div>
              <Link className="dataset-name" to={`/datasets/${dataset.id}`}>
                {dataset.name}
              </Link>
              <p className="dataset-file" title={dataset.original_filename}>
                {dataset.original_filename}
              </p>

              <dl className="dataset-metrics">
                <div>
                  <dt>{t("common.rows")}</dt>
                  <dd>{formatNumber(dataset.n_rows, i18n.language, 0)}</dd>
                </div>
                <div>
                  <dt>{t("common.columns")}</dt>
                  <dd>{formatNumber(dataset.n_cols, i18n.language, 0)}</dd>
                </div>
                <div>
                  <dt>{t("datasets.createdAt")}</dt>
                  <dd>{formatDate(dataset.created_at, i18n.language)}</dd>
                </div>
              </dl>

              <div className="dataset-card-actions">
                <Link className="btn btn-sm btn-primary" to={`/datasets/${dataset.id}`}>
                  {t("common.open")}
                  <Icon name="arrowRight" size={15} />
                </Link>
                {/*<button
                  type="button"
                  className="btn btn-sm btn-ghost-danger"
                  onClick={() => setPending(dataset)}
                  aria-label={t("datasets.delete")}
                >
                  <Icon name="trash" size={16} />
                </button>*/}
              </div>
            </article>
          ))}
        </div>
      )}

      {/*<ConfirmDialog
        open={pending !== null}
        title={t("datasets.delete")}
        message={t("datasets.deleteWarning", { name: pending?.name ?? "" })}
        confirmLabel={t("common.delete")}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPending(null)}
      />*/}
    </div>
  );
}
