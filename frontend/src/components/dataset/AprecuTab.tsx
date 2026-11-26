
import { useTranslation } from "react-i18next";

import Icon from "../common/Icon";
import {
  formatBytes,
  formatCellValue,
  formatDate,
  formatNumber,
  formatPercent,
} from "../../lib/format";

import type { ColumnKind, Dataset, DatasetPreview } from "../../lib/dataset";
import ColumnKindBadge from "./ColumnKindBadge";

type TabName = "overview" | "profile" | "quality" | "cleaning";

type Props = {
  dataset: Dataset;
  preview: DatasetPreview;
  onTab: (tab: TabName) => void;
};

type NextStep = {
  tab: TabName;
  icon: "chart" | "shield" | "cleaning";
  title: string;
  text: string;
};

export default function OverviewTab({
  dataset,
  preview,
  onTab,
}: Props) {
  const { t, i18n } = useTranslation();

  const missing = dataset.column_types.reduce(
    (sum, column) => sum + column.missing,
    0
  );

  const totalCells = dataset.n_rows * dataset.n_cols;

  const missingPercent = totalCells
    ? (missing / totalCells) * 100
    : 0;

  const kinds = dataset.column_types.reduce<Record<string, number>>(
    (acc, column) => {
      acc[column.kind] = (acc[column.kind] ?? 0) + 1;
      return acc;
    },
    {}
  );

  const kindEntries = Object.entries(kinds) as [ColumnKind, number][];

  const nextSteps: NextStep[] = [
    {
      tab: "profile",
      icon: "chart",
      title: t("profile.title"),
      text: t("profile.subtitle"),
    },
    {
      tab: "quality",
      icon: "shield",
      title: t("quality.title"),
      text: t("quality.subtitle"),
    },
    {
      tab: "cleaning",
      icon: "cleaning",
      title: t("cleaning.title"),
      text: t("cleaning.subtitle"),
    },
  ];

  return (
    <div className="tab-stack">
      {/* Statistiques principales */}
      <section className="mini-stats">
        <div className="mini-stat">
          <span>{t("profile.totalRows")}</span>
          <strong>
            {formatNumber(dataset.n_rows, i18n.language, 0)}
          </strong>
        </div>

        <div className="mini-stat">
          <span>{t("profile.totalColumns")}</span>
          <strong>
            {formatNumber(dataset.n_cols, i18n.language, 0)}
          </strong>
        </div>

        <div className="mini-stat">
          <span>{t("profile.missingCells")}</span>
          <strong>
            {formatNumber(missing, i18n.language, 0)}
            <small>
              {formatPercent(missingPercent, i18n.language)}
            </small>
          </strong>
        </div>

        <div className="mini-stat">
          <span>{t("datasets.size")}</span>
          <strong>{formatBytes(dataset.size_bytes)}</strong>
        </div>
      </section>

      {/* Répartition des types */}
      <section className="card">
        <div className="card-head">
          <div>
            <h2>{t("profile.distributions")}</h2>
            <p className="muted">{t("profile.subtitle")}</p>
          </div>

          <button
            type="button"
            className="link-button"
            onClick={() => onTab("profile")}
          >
            {t("common.details")}
            <Icon name="arrowRight" size={15} />
          </button>
        </div>

        {kindEntries.length > 0 ? (
          <div className="kind-bars">
            {kindEntries.map(([kind, count]) => {
              const percentage = dataset.n_cols
                ? (count / dataset.n_cols) * 100
                : 0;

              return (
                <div className="kind-bar" key={kind}>
                  <ColumnKindBadge kind={kind} />

                  <div
                    className="kind-bar-track"
                    role="progressbar"
                    aria-valuenow={percentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <span
                      className={`kind-bar-fill kind-fill-${kind}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                  <strong>{count}</strong>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="muted">{t("common.noData")}</p>
        )}
      </section>

      {/* Aperçu du fichier */}
      <section className="card">
        <div className="card-head">
          <div>
            <h2>{t("dataset.preview")}</h2>
            <p className="muted">
              {t("dataset.previewHint", {
                count: preview.rows.length,
              })}
            </p>
          </div>

          <span className="badge badge-neutral">
            {dataset.original_filename ?? dataset.name}
          </span>
        </div>

        {preview.rows.length > 0 ? (
          <div className="table-wrap table-scroll">
            <table>
              <thead>
                <tr>
                  <th className="row-index">#</th>
                  {preview.columns.map((column) => (
                    <th key={column}>{column}</th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {preview.rows.map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    <td className="row-index">{rowIndex + 1}</td>

                    {row.map((cell, cellIndex) => {
                      const formattedCell = formatCellValue(
                        cell,
                        i18n.language
                      );

                      return (
                        <td
                          key={cellIndex}
                          title={formattedCell}
                        >
                          {cell === null ||
                          cell === undefined ||
                          cell === "" ? (
                            <span className="null-cell">
                              {t("common.na")}
                            </span>
                          ) : (
                            formattedCell
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">{t("common.noData")}</p>
        )}
      </section>

      {/* Détails des colonnes */}
      <section className="card">
        <div className="card-head">
          <div>
            <h2>{t("profile.columnDetails")}</h2>
            <p className="muted">
              {formatDate(dataset.created_at, i18n.language)} ·{" "}
              {dataset.file_type.toUpperCase()}
            </p>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t("profile.column")}</th>
                <th>{t("profile.kind")}</th>
                <th>{t("profile.unique")}</th>
                <th>{t("profile.missing")}</th>
                <th>{t("profile.missingPercent")}</th>
              </tr>
            </thead>

            <tbody>
              {dataset.column_types.map((column) => (
                <tr key={column.name}>
                  <td className="strong-cell">{column.name}</td>

                  <td>
                    <ColumnKindBadge kind={column.kind} />
                  </td>

                  <td>
                    {formatNumber(column.unique, i18n.language, 0)}
                  </td>

                  <td>
                    {formatNumber(column.missing, i18n.language, 0)}
                  </td>

                  <td>
                    {formatPercent(
                      dataset.n_rows
                        ? (column.missing / dataset.n_rows) * 100
                        : 0,
                      i18n.language
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Prochaines actions */}
      <section className="next-steps">
        {nextSteps.map((step) => (
          <button
            type="button"
            className="next-step"
            key={step.tab}
            onClick={() => onTab(step.tab)}
          >
            <span className="next-step-icon">
              <Icon name={step.icon} size={20} />
            </span>

            <span className="next-step-text">
              <strong>{step.title}</strong>
              <small>{step.text}</small>
            </span>

            <Icon name="arrowRight" size={16} />
          </button>
        ))}
      </section>
    </div>
  );
}
