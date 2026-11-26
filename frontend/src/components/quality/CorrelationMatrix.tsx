import type { CorrelationInfo } from "../../lib/quality";

function cellColor(value: number | null): string {
  if (value === null) return "#f1f5f9";

  const alpha = 0.08 + Math.abs(value) * 0.72;

  return value >= 0
    ? `rgba(37, 99, 235, ${alpha})`
    : `rgba(239, 68, 68, ${alpha})`;
}

export default function CorrelationMatrix({
  data,
}: {
  data: CorrelationInfo;
}) {
  if (data.matrix.length === 0) {
    return (
      <p className="muted">
        Pas assez de colonnes numériques pour calculer des corrélations.
      </p>
    );
  }

  return (
    <div className="heatmap-scroll">
      <table className="heatmap">
        <thead>
          <tr>
            <th />
            {data.columns.map((column) => (
              <th key={column} title={column}>
                {column.length > 12
                  ? `${column.slice(0, 11)}…`
                  : column}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {data.columns.map((row, rowIndex) => (
            <tr key={row}>
              <th title={row}>
                {row.length > 18 ? `${row.slice(0, 17)}…` : row}
              </th>

              {data.matrix[rowIndex].map((value, columnIndex) => (
                <td
                  key={columnIndex}
                  style={{
                    background: cellColor(value),
                    color:
                      value !== null && Math.abs(value) >= 0.55
                        ? "#ffffff"
                        : "#334155",
                  }}
                  title={`${row} / ${data.columns[columnIndex]} : ${
                    value === null ? "—" : value.toFixed(2)
                  }`}
                >
                  {value === null ? "—" : value.toFixed(2)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <div className="heatmap-legend">
        <span>
          <i className="legend-negative" />
          Corrélation négative
        </span>
        <span>
          <i className="legend-neutral" />
          Faible corrélation
        </span>
        <span>
          <i className="legend-positive" />
          Corrélation positive
        </span>
      </div>
    </div>
  );
}