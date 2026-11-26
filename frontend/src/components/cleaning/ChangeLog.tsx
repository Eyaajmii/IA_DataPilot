
import { OPERATION_LABELS, type CleaningLog } from "../../lib/cleaning";

interface Props {
  entries: CleaningLog[];
  onUndo?: () => void;
  onReset?: () => void;
  loading?: boolean;
}

export default function ChangeLog({
  entries,
  onUndo,
  onReset,
  loading = false,
}: Props) {
  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Journal des nettoyages</h2>
          <p className="muted">
            {entries.length > 0
              ? `${entries.length} opération(s) enregistrée(s)`
              : "Aucune modification pour le moment."}
          </p>
        </div>

        <div className="inline-actions">
          {onUndo && (
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={onUndo}
              disabled={loading || entries.length === 0}
            >
              ↶ Annuler le dernier nettoyage
            </button>
          )}

          {onReset && (
            <button
              type="button"
              className="btn btn-sm btn-ghost-danger"
              onClick={onReset}
              disabled={loading || entries.length === 0}
            >
              ↻ Revenir au fichier d'origine
            </button>
          )}
        </div>
      </div>

      {entries.length === 0 ? (
        <p className="muted">
          L'historique de vos opérations apparaîtra ici.
        </p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Opération</th>
                <th>Modifications</th>
                <th>Lignes avant</th>
                <th>Lignes après</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td>
                    <span className="badge badge-neutral">
                      {OPERATION_LABELS[entry.operation] ?? entry.operation}
                    </span>

                    {entry.column && (
                      <small className="muted">
                        {" "}· {entry.column}
                      </small>
                    )}
                  </td>

                  <td className="wrap-cell">
                    {entry.rows_affected.toLocaleString("fr-FR")} élément(s)
                    modifié(s)
                  </td>

                  <td>{entry.rows_before.toLocaleString("fr-FR")}</td>
                  <td>{entry.rows_after.toLocaleString("fr-FR")}</td>

                  <td>
                    {new Date(entry.created_at).toLocaleString("fr-FR")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
