/**
 * Dependency-free, server-rendered SVG charts — no client JS, no charting
 * library. Keeps the dashboard fast on low-bandwidth mobile connections,
 * consistent with the rest of the app.
 */

export function HorizontalBarChart({
  data,
  formatValue = (v) => String(v),
}: {
  data: { label: string; value: number }[];
  formatValue?: (value: number) => string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="space-y-2.5">
      {data.map((d) => (
        <div key={d.label}>
          <div className="flex justify-between text-xs mb-1">
            <span className="truncate pr-2">{d.label}</span>
            <span className="font-mono text-[var(--slate)] shrink-0">{formatValue(d.value)}</span>
          </div>
          <div className="h-2 rounded-full bg-[var(--paper-sunk)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--copper)]"
              style={{ width: `${Math.max(2, (d.value / max) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TrendBarChart({
  data,
  height = 120,
  formatValue = (v) => String(v),
}: {
  data: { label: string; value: number }[];
  height?: number;
  formatValue?: (value: number) => string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const width = Math.max(300, data.length * 14);
  const barWidth = width / data.length;

  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height + 24}`} width="100%" style={{ minWidth: width }} role="img">
        {data.map((d, i) => {
          const barHeight = (d.value / max) * height;
          const x = i * barWidth;
          const y = height - barHeight;
          return (
            <g key={i}>
              <title>{`${d.label}: ${formatValue(d.value)}`}</title>
              <rect
                x={x + barWidth * 0.15}
                y={y}
                width={barWidth * 0.7}
                height={Math.max(1, barHeight)}
                rx={2}
                className="fill-[var(--copper)]"
              />
            </g>
          );
        })}
        <line x1={0} y1={height} x2={width} y2={height} className="stroke-[var(--line)]" strokeWidth={1} />
      </svg>
    </div>
  );
}
