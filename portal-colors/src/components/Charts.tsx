import type { CSSProperties } from "react";

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const change = (d: number) => (d > 0 ? `+${d}` : d < 0 ? `−${-d}` : "no change");

/** Round axis: at most five steps, each a clean number. */
function axis(max: number) {
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find((s) => max / s <= 5) ?? Math.ceil(max / 5);
  const n = Math.max(1, Math.ceil(max / step));
  return { top: n * step, ticks: Array.from({ length: n + 1 }, (_, i) => i * step) };
}

/** Week chart: one green column per day, a dashed daily average and the best day labelled. Last week is in the tooltip and the table. */
export function WeekChart({ data, prev, label, unit = "sign-ups" }: { data: { d: string; n: number }[]; prev: number[]; label: string; unit?: string }) {
  const values = data.map((x) => x.n);
  const { top, ticks } = axis(Math.max(...values, 1));
  const avg = sum(values) / data.length;
  const best = values.indexOf(Math.max(...values));
  const at = (n: number) => ({ "--v": n / top }) as CSSProperties;
  return (
    <figure className="wk m-0" aria-label={label}>
      <div className="wk-plot">
        {ticks.map((t) => (
          <div key={t} className={t ? "wk-grid" : "wk-grid base"} style={at(t)} aria-hidden="true">
            <span className="num">{t}</span>
          </div>
        ))}
        <div className="wk-cols" style={{ "--n": data.length } as CSSProperties}>
          {data.map((x, i) => (
            <div key={x.d} className="wk-col" role="img" tabIndex={0} aria-label={`${x.d}: ${x.n} ${unit}, last week ${prev[i]}, ${change(x.n - prev[i])}`} style={{ ...at(x.n), "--i": i } as CSSProperties}>
              <i className="bar" />
              {i === best ? <span className="best">{x.n}</span> : null}
              <span className="day">{x.d}</span>
              <span className="wk-tip">
                <b>
                  {x.n} {unit}
                </b>
                <span>
                  {x.d} · last week {prev[i]} ({change(x.n - prev[i])})
                </span>
              </span>
            </div>
          ))}
        </div>
        <div className="wk-avg" style={at(avg)}>
          <span>
            Avg
            <br />
            {avg.toFixed(1)}
          </span>
        </div>
      </div>
      <details>
        <summary className="btn-text">Show as table</summary>
        <div className="tbl-wrap">
          <table className="tbl">
            <caption className="sr">{label}</caption>
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col">This week</th>
                <th scope="col">Last week</th>
                <th scope="col">Change</th>
              </tr>
            </thead>
            <tbody>
              {data.map((x, i) => (
                <tr key={x.d}>
                  <th scope="row">{x.d}</th>
                  <td className="num">{x.n}</td>
                  <td className="num">{prev[i]}</td>
                  <td className="num">{change(x.n - prev[i])}</td>
                </tr>
              ))}
              <tr>
                <th scope="row">Daily average</th>
                <td className="num">{avg.toFixed(1)}</td>
                <td className="num">{(sum(prev) / prev.length).toFixed(1)}</td>
                <td className="num" />
              </tr>
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

/** Seven-point stat shape for SB-W100: each spoke is one part, scaled to its own maximum. 85% or more is gold, under 70% is red. */
export function StatRadar({ parts, label, size = 300 }: { parts: { short: string; pts: number; max: number }[]; label: string; size?: number }) {
  const n = parts.length;
  const c = 150;
  const R = 100;
  const at = (i: number, r: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return [c + Math.cos(a) * r, c + Math.sin(a) * r];
  };
  const ring = (f: number) => parts.map((_, i) => at(i, R * f).join(",")).join(" ");
  const shape = parts.map((p, i) => at(i, R * Math.max(0.04, p.pts / p.max)).join(",")).join(" ");
  return (
    <svg className="radar" width={size} height={size} viewBox="0 0 300 300" role="img" aria-label={`${label}: ${parts.map((p) => `${p.short} ${p.pts} of ${p.max}`).join(", ")}`}>
      <defs>
        <radialGradient id="radar-fill" cx=".5" cy=".5" r=".6">
          <stop offset="0" stopColor="#4CC468" stopOpacity=".2" />
          <stop offset="1" stopColor="#259F3C" stopOpacity=".55" />
        </radialGradient>
      </defs>
      <polygon className="r-bg" points={ring(1)} />
      {[0.25, 0.5, 0.75].map((f) => (
        <polygon key={f} className="r-ring" points={ring(f)} />
      ))}
      <polygon className="r-ring r-top" points={ring(0.85)} />
      {parts.map((_, i) => {
        const [x, y] = at(i, R);
        return <line key={i} className="r-spoke" x1={c} y1={c} x2={x} y2={y} />;
      })}
      <polygon className="r-shape" points={shape} fill="url(#radar-fill)" />
      {parts.map((p, i) => {
        const f = p.pts / p.max;
        const [x, y] = at(i, R * Math.max(0.04, f));
        const [lx, ly] = at(i, R + 26);
        const tier = f >= 0.85 ? "top" : f < 0.7 ? "low" : undefined;
        return (
          <g key={p.short} className={tier}>
            <rect className="r-pt" x={x - 4.5} y={y - 4.5} width="9" height="9" transform={`rotate(45 ${x} ${y})`} />
            <text className="r-lab" x={lx} y={ly - 4} textAnchor="middle">
              {p.short}
            </text>
            <text className="r-val" x={lx} y={ly + 12} textAnchor="middle">
              {Math.round(f * 100)}%
            </text>
          </g>
        );
      })}
    </svg>
  );
}
