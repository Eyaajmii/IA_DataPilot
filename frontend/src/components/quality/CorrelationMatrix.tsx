import type { CorrelationInfo } from "../../lib/quality";

function cellColor(r: number | null): string {
  if (r === null) return "transparent";
  const alpha = Math.min(1, Math.abs(r));
  return r >= 0 ? `rgba(79, 70, 229, ${alpha})` : `rgba(220, 38, 38, ${alpha})`;
}

export default function CorrelationMatrix({ data }: { data: CorrelationInfo }) {
  if (data.matrix.length === 0) {
    return <p className="muted">Pas assez de colonnes numériques pour calculer des corrélations.</p>;
  }
  return (
    <div className="table-wrap">
      <table className="corr">
        <thead>
          <tr>
            <th />
            {data.columns.map((c) => <th key={c}>{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {data.columns.map((row, i) => (
            <tr key={row}>
              <th>{row}</th>
              {data.matrix[i].map((r, j) => (
                <td
                  key={j}
                  title={`${row} / ${data.columns[j]} : ${r ?? "n/a"}`}
                  style={{
                    background: cellColor(r),
                    color: r !== null && Math.abs(r) > 0.55 ? "#fff" : "inherit",
                    textAlign: "center",
                  }}
                >
                  {r === null ? "—" : r.toFixed(2)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}