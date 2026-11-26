
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import ErrorMessage from "../components/common/ErrorMessage";
import Icon from "../components/common/Icon";
import PageHeader from "../components/common/PageHeader";
import { useToast } from "../components/common/ToastProvider";
import FileDropzone from "../components/upload/FileDropZone";

import { extractError } from "../lib/errors";
import { formatSize } from "../lib/dataset";
import {
  ACCEPTED_EXTENSIONS,
  MAX_FILE_SIZE_MB,
  MAX_ROWS,
  MAX_COLUMNS,
  baseName,
  fileExtension,
} from "../lib/dataset";

import { uploadDataset } from "../services/datasets";

export default function UploadPage() {
  const { t } = useTranslation();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(false);

  // Sélection et validation du fichier
  const selectFile = (candidate: File) => {
    setError("");

    if (
      !(ACCEPTED_EXTENSIONS as readonly string[]).includes(
        fileExtension(candidate.name)
      )
    ) {
      setFile(null);
      setError(t("upload.unsupported"));
      return;
    }

    if (candidate.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setFile(null);
      setError(t("upload.tooLarge", { size: MAX_FILE_SIZE_MB }));
      return;
    }

    if (candidate.size === 0) {
      setFile(null);
      setError(t("upload.emptyFile"));
      return;
    }

    setFile(candidate);
    setProgress(0);
  };

  // Importation du fichier
  const upload = async () => {
    if (!file || loading) return;

    setLoading(true);
    setError("");
    setProgress(0);

    try {
      const dataset = await uploadDataset(file, setProgress);

      notify("success", t("upload.success"));

      navigate(`/datasets/${dataset.id}`, { replace: true });
    } catch (err) {
      setError(extractError(err, t("upload.error")));
      setLoading(false);
    }
  };

  return (
    <div className="page page-narrow">

      {/* En-tête */}
      <PageHeader
        eyebrow={t("nav.upload")}
        title={t("upload.title")}
        subtitle={t("upload.subtitle", {
          size: MAX_FILE_SIZE_MB,
        })}
      />

      {/* Erreur */}
      {error && <ErrorMessage message={error} />}

      <div className="upload-layout">

        {/* Zone principale d'importation */}
        <section className="card upload-card">

          <FileDropzone
            onFile={selectFile}
            disabled={loading}
          />

          {/* Fichier sélectionné */}
          {file && (
            <div className="file-card">

              <span className="file-icon" aria-hidden="true">
                <Icon name="database" size={20} />
              </span>

              <div className="file-meta">
                <strong>{file.name}</strong>

                <span className="muted">
                  {formatSize(file.size)} · {t("upload.selected")}
                </span>
              </div>

              {/* Changer le fichier */}
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                disabled={loading}
                onClick={() => {
                  setFile(null);
                  setProgress(0);
                  setError("");
                }}
              >
                {t("upload.changeFile")}
              </button>

              {/* Importer */}
              <button
                type="button"
                className="btn btn-sm btn-primary"
                disabled={loading}
                onClick={upload}
              >
                {loading
                  ? t("upload.uploading")
                  : t("upload.upload")}
              </button>
            </div>
          )}

          {/* Barre de progression */}
          {loading && (
            <div className="progress-block">

              <div className="progress-labels">
                <span>{t("upload.progress")}</span>
                <span>{progress} %</span>
              </div>

              <div
                className="progress"
                role="progressbar"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="progress-bar"
                  style={{ width: `${progress}%` }}
                />
              </div>

            </div>
          )}

          {/* Conseil */}
          <p className="muted upload-tip">
            <Icon name="spark" size={15} />
            {t("upload.tip")}
          </p>

        </section>

        {/* Informations et limites */}
        <aside className="card upload-limits">

          <h2>{t("upload.limitsTitle")}</h2>

          <ul className="check-list">

            <li>
              <Icon name="check" size={16} />
              {t("upload.limitSize", {
                size: MAX_FILE_SIZE_MB,
              })}
            </li>

            <li>
              <Icon name="check" size={16} />
              {t("upload.limitFormats")}
            </li>

            <li>
              <Icon name="check" size={16} />
              {t("upload.limitRows", {
                rows: MAX_ROWS.toLocaleString("fr-FR"),
              })}
            </li>

            <li>
              <Icon name="check" size={16} />
              {t("upload.limitColumns", {
                columns: MAX_COLUMNS,
              })}
            </li>

          </ul>

          {/* Nom du fichier */}
          {file && (
            <div className="upload-preview-name">
              <span className="muted">
                {t("upload.nameWillBe", {
                  name: baseName(file.name),
                })}
              </span>
            </div>
          )}

          {/* Sécurité */}
          <div className="upload-note">
            <Icon name="shield" size={17} />
            <span>{t("auth.secure")}</span>
          </div>

        </aside>

      </div>
    </div>
  );
}
