import { useEffect, useMemo, useState } from "react";
import { extractError } from "../../lib/errors";
import type { ColumnInfo } from "../../lib/dataset";

import {
  OPERATION_LABELS,
  type CleaningOperation,
  type CleaningSuggestion,
  type OperationType,
  type OutlierAction,
  type Strategy,
} from "../../lib/cleaning";

import {
  applyCleaning,
  getCleaningSuggestions,
} from "../../services/cleaning";

interface Props {
  datasetId: string;
  columns: ColumnInfo[];
  onChanged: () => void;
}

const OPS: OperationType[] = [
  "impute",
  "drop_duplicates",
  "outliers",
  "drop_missing_rows",
  "drop_column",
  "trim_whitespace",
  "drop_empty_columns",
  "drop_constant_columns",
];

function operationSummary(operation: CleaningOperation): string {
  const label =
    OPERATION_LABELS[operation.operation] ?? operation.operation;

  const target = operation.columns?.join(", ");

  return `${label}${target ? ` · ${target}` : ""}`;
}

function operationDetail(operation: CleaningOperation): string {
  if (operation.strategy) {
    const strategies: Record<Strategy, string> = {
      mean: "Moyenne",
      median: "Médiane",
      mode: "Valeur la plus fréquente",
      constant: "Valeur constante",
    };

    return `Stratégie : ${strategies[operation.strategy]}`;
  }

  if (operation.action) {
    const labels: Record<OutlierAction, string> = {
      clip: "Ramener aux bornes",
      remove: "Supprimer les lignes",
      to_null: "Remplacer par des valeurs vides",
    };

    return labels[operation.action];
  }

  return "";
}

export default function CleaningPanel({
  datasetId,
  columns,
  onChanged,
}: Props) {
  const [operation, setOperation] =
    useState<OperationType>("impute");

  const [selected, setSelected] = useState<string[]>([]);
  const [strategy, setStrategy] = useState<Strategy>("median");
  const [value, setValue] = useState("");
  const [action, setAction] = useState<OutlierAction>("clip");

  const [operations, setOperations] = useState<CleaningOperation[]>([]);

  const [suggestions, setSuggestions] = useState<CleaningSuggestion[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(true);
  const [suggestionsError, setSuggestionsError] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Chargement des suggestions générées par le backend.
  useEffect(() => {
    let active = true;

    const loadSuggestions = async () => {
      setSuggestionsLoading(true);
      setSuggestionsError("");

      try {
        const result = await getCleaningSuggestions(datasetId);

        if (active) {
          setSuggestions(result.suggestions ?? []);
        }
      } catch (err) {
        if (active) {
          setSuggestions([]);
          setSuggestionsError(extractError(err));
        }
      } finally {
        if (active) {
          setSuggestionsLoading(false);
        }
      }
    };

    loadSuggestions();

    return () => {
      active = false;
    };
  }, [datasetId, columns]);

  const needsColumns = [
    "impute",
    "drop_column",
    "drop_missing_rows",
    "outliers",
    "trim_whitespace",
    "drop_empty_columns",
    "drop_constant_columns",
  ].includes(operation);

  const pool = useMemo(() => {
    if (operation === "outliers") {
      return columns.filter((column) => column.kind === "numeric");
    }

    if (operation === "trim_whitespace") {
      return columns.filter((column) => column.kind !== "numeric");
    }

    return columns;
  }, [columns, operation]);

  const buildOperation = (): CleaningOperation | null => {
    if (operation === "drop_column" && selected.length === 0) {
      setError("Sélectionnez au moins une colonne à supprimer.");
      return null;
    }

    if (operation === "impute" && strategy === "constant" && !value.trim()) {
      setError("Veuillez saisir la valeur à utiliser pour l'imputation.");
      return null;
    }

    if (operation === "outliers" && pool.length === 0) {
      setError("Aucune colonne numérique disponible pour cette opération.");
      return null;
    }

    if (operation === "trim_whitespace" && pool.length === 0) {
      setError("Aucune colonne textuelle disponible pour cette opération.");
      return null;
    }

    return {
      operation,
      ...(needsColumns && selected.length > 0
        ? { columns: selected }
        : {}),
      ...(operation === "impute"
        ? {
            strategy,
            ...(strategy === "constant" ? { value } : {}),
          }
        : {}),
      ...(operation === "outliers" ? { action } : {}),
    };
  };

  const addOperation = () => {
    setError("");

    const newOperation = buildOperation();

    if (!newOperation) return;

    setOperations((current) => [...current, newOperation]);
    setSelected([]);
  };

  const addSuggestion = (suggestion: CleaningSuggestion) => {
    const newOperation: CleaningOperation = {
      operation: suggestion.operation,
      ...(suggestion.columns?.length
        ? { columns: suggestion.columns }
        : {}),
      ...(suggestion.strategy
        ? { strategy: suggestion.strategy }
        : {}),
      ...(suggestion.action ? { action: suggestion.action } : {}),
    };

    setOperations((current) => [...current, newOperation]);
    setMessage("");
    setError("");
  };

  const removeOperation = (index: number) => {
    setOperations((current) =>
      current.filter((_, position) => position !== index)
    );
  };

  const runApply = async () => {
    if (operations.length === 0) {
      setError("Ajoutez au moins une opération.");
      return;
    }

    setError("");
    setMessage("");
    setLoading(true);

    try {
      const result = await applyCleaning(datasetId, operations, false);

      setOperations([]);

      const affected = result.results.reduce(
        (total, item) => total + item.rows_affected,
        0
      );

      setMessage(
        `Nettoyage appliqué avec succès. ${affected} élément(s) modifié(s).`
      );

      onChanged();
    } catch (err) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tab-stack">
      {error && (
        <div className="auth-error" role="alert">
          {error}
        </div>
      )}

      {message && (
        <div className="auth-success">
          {message}
        </div>
      )}

      {/* Suggestions et opération personnalisée */}
      <div className="cleaning-grid">
        <section className="card">
          <div className="card-head">
            <div>
              <h2>Suggestions automatiques</h2>
              <p className="muted">
                Des recommandations basées sur l'analyse de vos données.
              </p>
            </div>

            <span className="badge badge-neutral">
              {suggestions.length}
            </span>
          </div>

          {suggestionsLoading ? (
            <div className="quality-clean">
              <p>Analyse des données en cours...</p>
            </div>
          ) : suggestionsError ? (
            <div className="quality-clean">
              <p>{suggestionsError}</p>
            </div>
          ) : suggestions.length === 0 ? (
            <div className="quality-clean">
              <p>
                Aucune suggestion disponible pour ce jeu de données.
              </p>
            </div>
          ) : (
            <div className="suggestion-list">
              {suggestions.map((suggestion, index) => (
                <article
                  className="suggestion"
                  key={`${suggestion.operation}-${index}`}
                >
                  <span className="suggestion-icon" aria-hidden="true">
                    ✨
                  </span>

                  <div className="suggestion-body">
                    <strong>{suggestion.title}</strong>
                    <small>{suggestion.description}</small>
                  </div>

                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={() => addSuggestion(suggestion)}
                    disabled={loading}
                  >
                    Ajouter
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <div>
              <h2>Opération personnalisée</h2>
              <p className="muted">
                Configurez une opération selon vos besoins.
              </p>
            </div>
          </div>

          <div className="form-grid">
            <label className="field">
              <span>Opération</span>

              <select
                value={operation}
                onChange={(event) => {
                  setOperation(event.target.value as OperationType);
                  setSelected([]);
                  setError("");
                }}
              >
                {OPS.map((item) => (
                  <option key={item} value={item}>
                    {OPERATION_LABELS[item]}
                  </option>
                ))}
              </select>
            </label>

            {needsColumns && (
              <label className="field">
                <span>Colonne</span>

                <select
                  value={selected[0] ?? ""}
                  onChange={(event) =>
                    setSelected(
                      event.target.value ? [event.target.value] : []
                    )
                  }
                >
                  <option value="">
                    Toutes les colonnes applicables
                  </option>

                  {pool.map((column) => (
                    <option key={column.name} value={column.name}>
                      {column.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {operation === "impute" && (
              <label className="field">
                <span>Stratégie</span>

                <select
                  value={strategy}
                  onChange={(event) =>
                    setStrategy(event.target.value as Strategy)
                  }
                >
                  <option value="median">Médiane</option>
                  <option value="mean">Moyenne</option>
                  <option value="mode">Valeur la plus fréquente</option>
                  <option value="constant">Valeur constante</option>
                </select>
              </label>
            )}

            {operation === "impute" && strategy === "constant" && (
              <label className="field">
                <span>Valeur</span>

                <input
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                  placeholder="Saisir une valeur"
                />
              </label>
            )}

            {operation === "outliers" && (
              <label className="field">
                <span>Action</span>

                <select
                  value={action}
                  onChange={(event) =>
                    setAction(event.target.value as OutlierAction)
                  }
                >
                  <option value="clip">Ramener aux bornes</option>
                  <option value="remove">Supprimer les lignes</option>
                  <option value="to_null">Mettre à vide</option>
                </select>
              </label>
            )}
          </div>

          {needsColumns && (
            <p className="muted">
              Pour sélectionner plusieurs colonnes, utilisez les suggestions
              automatiques ou ajoutez une opération par colonne.
            </p>
          )}

          <button
            type="button"
            className="btn btn-secondary"
            onClick={addOperation}
            disabled={loading}
          >
            <span aria-hidden="true">＋</span>
            Ajouter l'opération
          </button>
        </section>
      </div>

      {/* Opérations à appliquer */}
      <section className="card">
        <div className="card-head">
          <div>
            <h2>Opérations à appliquer</h2>
            <p className="muted">
              {operations.length > 0
                ? `${operations.length} opération(s) ajoutée(s).`
                : "Ajoutez au moins une opération."}
            </p>
          </div>

          <div className="inline-actions">
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={runApply}
              disabled={!operations.length || loading}
            >
              {loading ? "Application..." : "✓ Appliquer le nettoyage"}
            </button>
          </div>
        </div>

        {operations.length === 0 ? (
          <p className="muted">
            La prévisualisation apparaîtra ici.
          </p>
        ) : (
          <ol className="operation-list">
            {operations.map((item, index) => (
              <li key={`${item.operation}-${index}`}>
                <span className="operation-index">{index + 1}</span>

                <span className="operation-label">
                  {operationSummary(item)}
                </span>

                <span className="operation-detail">
                  {operationDetail(item)}
                </span>

                <button
                  type="button"
                  className="icon-button icon-button-danger"
                  onClick={() => removeOperation(index)}
                  aria-label={`Supprimer l'opération ${index + 1}`}
                >
                  ×
                </button>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}