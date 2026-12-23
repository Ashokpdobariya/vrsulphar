import { useId } from "react";

// Small SVG line chart: passed batches (green), the failed batch (red) and the average of the passed batches (dashed).
// The average line is drawn from left to right, then the word "avg 120" is revealed from left to right,
// so that the user notices it. People who prefer reduced motion see the final picture without animation.
const W = 560, H = 300, L = 52, R = 18, T = 22, B = 84;

export default function LineChart({ items, mean, decimals = 1, name, type = "line" }) {
  const uid = useId().replace(/:/g, "");
  const reduce =
    typeof window !== "undefined" &&
    !!window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const vals = items.map((i) => i.value).filter((v) => v !== null && v !== undefined);
  if (vals.length === 0) return <p className="muted">No value was entered for this parameter.</p>;

  const all = mean !== null && mean !== undefined ? [...vals, mean] : vals;
  const isBar = type === "bar";
  let lo = Math.min(...all);
  let hi = Math.max(...all);
  if (isBar) {
    // bars always start at 0, so that the height of a bar is honest
    lo = Math.min(0, lo);
    if (hi <= lo) hi = lo + 1;
    hi += (hi - lo) * 0.15;
  } else {
    if (hi === lo) { lo -= 1; hi += 1; }
    const pad = (hi - lo) * 0.18;
    lo -= pad; hi += pad;
  }

  const pw = W - L - R;
  const ph = H - T - B;
  const x = (i) => L + (i + 0.5) * (pw / items.length);
  const y = (v) => T + ph - ((v - lo) / (hi - lo)) * ph;
  const num = (v) => Number(Number(v).toFixed(decimals)).toLocaleString("en-IN");
  const ticks = [0, 1, 2, 3, 4].map((k) => lo + ((hi - lo) * k) / 4);
  const pts = items.map((it, i) => (it.value == null ? null : [x(i), y(it.value)])).filter(Boolean);
  const bw = Math.min(42, (pw / items.length) * 0.6);
  // one bar that grows up from the zero line, with its value on top
  const bar = (it, i, cx) => {
    const base = y(0);
    const top = y(it.value);
    const h = Math.abs(base - top);
    const ry = Math.min(base, top);
    const begin = `${i * 0.05}s`;
    return (
      <>
        <rect x={cx - bw / 2} width={bw} rx="2" fill={it.failed ? "#b3261e" : "#1b6b3a"} y={reduce || it.value < 0 ? ry : base} height={reduce ? h : 0}>
          {!reduce && <animate attributeName="height" from="0" to={h} dur="0.6s" begin={begin} fill="freeze" />}
          {!reduce && it.value >= 0 && <animate attributeName="y" from={base} to={ry} dur="0.6s" begin={begin} fill="freeze" />}
        </rect>
        {/* white outline copy first, so the dashed average line does not cut through the number */}
        <text x={cx} y={it.value >= 0 ? top - 6 : top + 13} textAnchor="middle" fontSize="10" fontWeight={it.failed ? 700 : 400} fill="#fff" stroke="#fff" strokeWidth="3">
          {num(it.value)}
        </text>
        <text x={cx} y={it.value >= 0 ? top - 6 : top + 13} textAnchor="middle" fontSize="10" fontWeight={it.failed ? 700 : 400} fill={it.failed ? "#b3261e" : "#15211b"}>
          {num(it.value)}
        </text>
      </>
    );
  };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${name}: failed batch compared with the passed batches`}>
      {ticks.map((t, k) => (
        <g key={k}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#e3e9e4" />
          <text x={L - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#66756c">{num(t)}</text>
        </g>
      ))}
      {isBar && <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} stroke="#66756c" />}
      {mean != null && (
        <>
          <defs>
            <clipPath id={`${uid}-avg-line`}>
              <rect x={L} y={0} height={H} width={reduce ? pw : 0}>
                {!reduce && <animate attributeName="width" from="0" to={pw} dur="1.2s" begin="0.4s" fill="freeze" />}
              </rect>
            </clipPath>
            <clipPath id={`${uid}-avg-text`}>
              <rect x={W - R - 96} y={0} height={H} width={reduce ? 96 : 0}>
                {!reduce && <animate attributeName="width" from="0" to="96" dur="0.8s" begin="1.6s" fill="freeze" />}
              </rect>
            </clipPath>
          </defs>
          <line x1={L} x2={W - R} y1={y(mean)} y2={y(mean)} stroke="#66756c" strokeDasharray="5 4" clipPath={`url(#${uid}-avg-line)`} />
          {isBar && (
            <line x1={W - R - 92} x2={W - R - 70} y1={8} y2={8} stroke="#66756c" strokeDasharray="5 4" clipPath={`url(#${uid}-avg-text)`} />
          )}
          <text x={W - R} y={isBar ? 12 : y(mean) - 4} textAnchor="end" fontSize="11" fontWeight="700" fill="#b3261e" clipPath={`url(#${uid}-avg-text)`}>
            avg {num(mean)}
          </text>
        </>
      )}
      {!isBar && <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="#8aa395" strokeWidth="1.5" />}
      {items.map((it, i) => {
        const cx = x(i);
        return (
          <g key={i}>
            {it.value != null && isBar && bar(it, i, cx)}
            {it.value != null && !isBar && (
              <>
                <circle cx={cx} cy={y(it.value)} r={it.failed ? 7 : 4.5} fill={it.failed ? "#b3261e" : "#1b6b3a"} stroke="#fff" strokeWidth="2" />
                <text x={cx} y={y(it.value) - (it.failed ? 12 : 9)} textAnchor="middle" fontSize="10" fontWeight={it.failed ? 700 : 400} fill={it.failed ? "#b3261e" : "#15211b"}>
                  {num(it.value)}
                </text>
              </>
            )}
            <text transform={`rotate(-38 ${cx} ${H - B + 16})`} x={cx} y={H - B + 16} textAnchor="end" fontSize="10" fontWeight={it.failed ? 700 : 400} fill={it.failed ? "#b3261e" : "#66756c"}>
              {String(it.label).replace(/^GR-/, "")}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
