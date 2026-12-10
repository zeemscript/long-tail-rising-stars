// The Rising Star score: how many "survivor traits" a token showed in its first 24h
// after graduating from pump.fun. Each trait comes from day-1 history only
// (hourly candles and holder snapshots), so the score can be checked against what
// happened next without peeking at the future.
//
// Usage: npm run validate -- [horizonDays=3]
//   Learns nothing from the test days: it reports survival by score separately for
//   older launch days (the days the thresholds were chosen on) and newer launch days.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import type { RawToken } from "./enrich.ts";
import { features, aliveOnDay, type Features } from "./analyze.ts";

export type Trait = { id: string; label: string; test: (f: Features) => boolean; reason: (f: Features) => string };

const usd = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}k` : `$${Math.round(n)}`);

// Thresholds chosen on launch days up to TRAIN_END (see README "How the score was built").
export const TRAITS: Trait[] = [
  {
    id: "steady-trading",
    label: "Steady trading",
    test: (f) => f.activeHours24 >= 10,
    reason: (f) => `Traded in ${f.activeHours24} of its first 24 hours`,
  },
  {
    id: "held-its-ground",
    label: "Held its ground",
    test: (f) => f.drawdown24 >= 0.25,
    reason: (f) => `Kept ${Math.round(f.drawdown24 * 100)}% of its day-one peak price`,
  },
  {
    id: "growing-community",
    label: "Growing community",
    test: (f) => (f.holdersGrowth24 ?? 0) > 1,
    reason: (f) => `Holders grew ${(f.holdersGrowth24 ?? 1).toFixed(1)}x on day one (${f.holders24} holders)`,
  },
  {
    id: "real-demand",
    label: "Real demand",
    test: (f) => f.vol24 >= 100_000,
    reason: (f) => `${usd(f.vol24)} traded on day one`,
  },
];

export function score(f: Features) {
  const passed = TRAITS.filter((t) => t.test(f));
  return { score: passed.length, max: TRAITS.length, traits: passed.map((t) => ({ id: t.id, label: t.label, reason: t.reason(f) })) };
}

const TRAIN_END = "2026-11-27"; // launch days <= this were used to pick thresholds

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const horizon = Number(process.argv[2] ?? 3);
  const RAW = new URL("../data/raw/", import.meta.url);
  type Row = { day: string; s: number; alive: boolean };
  const rows: Row[] = [];
  for (const file of readdirSync(RAW)) {
    const t: RawToken = JSON.parse(readFileSync(new URL(file, RAW), "utf8"));
    if (!t.graduated) continue;
    const f = features(t);
    const alive = aliveOnDay(t, horizon);
    if (!f || alive === null) continue;
    rows.push({ day: t.entry.poolCreatedAt.slice(0, 10), s: score(f).score, alive });
  }
  const out: any = { horizonDays: horizon, trainEnd: TRAIN_END, splits: {} };
  for (const [name, subset] of [
    ["train (older days)", rows.filter((r) => r.day <= TRAIN_END)],
    ["test (newer days)", rows.filter((r) => r.day > TRAIN_END)],
    ["all", rows],
  ] as const) {
    const base = subset.filter((r) => r.alive).length / subset.length;
    console.log(`\n${name}: n=${subset.length}, alive on day ${horizon}: ${(100 * base).toFixed(1)}%`);
    const by: any[] = [];
    for (let s = 0; s <= TRAITS.length; s++) {
      const g = subset.filter((r) => r.s === s);
      if (!g.length) continue;
      const rate = g.filter((r) => r.alive).length / g.length;
      by.push({ score: s, n: g.length, rate, lift: rate / base });
      console.log(`  score ${s}/${TRAITS.length}: n=${String(g.length).padStart(4)}  alive ${(100 * rate).toFixed(1).padStart(5)}%  ${(rate / base).toFixed(1)}x average`);
    }
    out.splits[name] = { n: subset.length, baseRate: base, byScore: by };
  }
  writeFileSync(new URL(`../data/validation-d${horizon}.json`, import.meta.url), JSON.stringify(out, null, 2));
}
