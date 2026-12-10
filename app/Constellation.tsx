import { TRAIT_ORDER } from "./lib/data";

// Four stars, one per survivor trait, joined like a small constellation.
// Lit stars are the traits this token showed on its first day.
const POINTS: [number, number][] = [
  [10, 34],
  [30, 14],
  [52, 26],
  [70, 8],
];

function starPath(cx: number, cy: number, r: number) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(2)},${(cy + rad * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join("L")}Z`;
}

export default function Constellation({ traits, size = 80 }: { traits: { id: string }[]; size?: number }) {
  const lit = new Set(traits.map((t) => t.id));
  const count = TRAIT_ORDER.filter((id) => lit.has(id)).length;
  return (
    <svg
      className="constellation"
      width={size}
      height={(size * 42) / 80}
      viewBox="0 0 80 42"
      role="img"
      aria-label={`${count} of 4 survivor traits`}
    >
      <polyline points={POINTS.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--line)" strokeWidth="1.2" />
      {TRAIT_ORDER.map((id, i) => {
        const [x, y] = POINTS[i];
        const on = lit.has(id);
        return (
          <path
            key={id}
            className={on ? "lit" : undefined}
            style={{ transformOrigin: `${x}px ${y}px` }}
            d={starPath(x, y, on ? 7 : 4.5)}
            fill={on ? "var(--gold)" : "var(--paper)"}
            stroke={on ? "var(--gold-deep)" : "var(--faded)"}
            strokeWidth="1"
          />
        );
      })}
    </svg>
  );
}
