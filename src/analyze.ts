// Step 3: learn what survivors looked like on their first day.
// For each enriched token, measure features in the first 24h after graduation,
// label whether it was still alive N days later, and report survival rates per feature.
//
// Usage: npm run analyze -- [horizonDays=3] [aliveMinVolumeUsd=1000]
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import type { RawToken } from "./enrich.ts";

const horizonDays = Number(process.argv[2] ?? 3);
const aliveMinVolume = Number(process.argv[3] ?? 1000);
const H = 3600;
const RAW = new URL("../data/raw/", import.meta.url);

export type Features = {
  vol24: number; // USD volume in first 24h
  activeHours24: number; // hours with any trade in first 24h
  drawdown24: number; // close@24h / highest high in first 24h
  priceChange24: number; // close@24h / first open
  holdersGrowth24: number | null; // holders@24h / first holder snapshot
  holders24: number | null;
  mintRevoked: boolean;
  freezeRevoked: boolean;
  socials: number; // website + X + Telegram links present
  top10Pct: number | null; // current, see caveat in README
  devHoldingPct: number | null; // current, see caveat in README
};

export function features(t: RawToken): Features | null {
  const t0 = Date.parse(t.entry.poolCreatedAt) / 1000;
  const first = t.ohlcv.filter((c) => c[0] >= t0 - H && c[0] < t0 + 24 * H).sort((a, b) => a[0] - b[0]);
  if (!first.length) return null;
  const vol24 = first.reduce((s, c) => s + c[5], 0);
  const high = Math.max(...first.map((c) => c[2]));
  const close24 = first[first.length - 1][4];
  const hs = t.holders.map(([ts, n]) => [Date.parse(ts) / 1000, n] as const).sort((a, b) => a[0] - b[0]);
  const upTo24 = hs.filter(([ts]) => ts <= t0 + 24 * H);
  const holders24 = upTo24.length ? upTo24[upTo24.length - 1][1] : null;
  const info = t.info ?? {};
  return {
    vol24,
    activeHours24: Math.min(24, first.filter((c) => c[5] > 0).length),
    drawdown24: high > 0 ? close24 / high : 0,
    priceChange24: first[0][1] > 0 ? close24 / first[0][1] : 0,
    holdersGrowth24: holders24 && hs.length ? holders24 / Math.max(1, hs[0][1]) : null,
    holders24,
    mintRevoked: info.mint_authority === "no",
    freezeRevoked: info.freeze_authority === "no",
    socials: [info.websites?.length, info.twitter_handle, info.telegram_handle].filter(Boolean).length,
    top10Pct: info.holders?.distribution_percentage?.top_10 ? Number(info.holders.distribution_percentage.top_10) : null,
    devHoldingPct: info.developer_holding_percentage ?? null,
  };
}

// Alive on day N = at least $aliveMinVolume traded during that day.
export function aliveOnDay(t: RawToken, day: number): boolean | null {
  const t0 = Date.parse(t.entry.poolCreatedAt) / 1000;
  const end = t0 + day * 24 * H;
  if (end > Date.parse(t.fetchedAt) / 1000) return null; // not old enough yet
  const vol = t.ohlcv.filter((c) => c[0] >= end - 24 * H && c[0] < end).reduce((s, c) => s + c[5], 0);
  return vol >= aliveMinVolume;
}

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const rows: { f: Features; alive: boolean; graduated: boolean }[] = [];
  let skipped = 0;
  for (const file of readdirSync(RAW)) {
    const t: RawToken = JSON.parse(readFileSync(new URL(file, RAW), "utf8"));
    if (!t.graduated) continue;
    const f = features(t);
    const alive = aliveOnDay(t, horizonDays);
    if (!f || alive === null) {
      skipped++;
      continue;
    }
    rows.push({ f, alive, graduated: true });
  }

  const rate = (rs: typeof rows) => (rs.length ? rs.filter((r) => r.alive).length / rs.length : NaN);
  const base = rate(rows);
  const pct = (x: number) => (Number.isNaN(x) ? "  n/a" : `${(100 * x).toFixed(1).padStart(5)}%`);
  console.log(`\nTokens with ${horizonDays}-day outcome: ${rows.length} (skipped ${skipped} too young or no candles)`);
  console.log(`Alive on day ${horizonDays} (>= $${aliveMinVolume} volume that day): ${pct(base)}\n`);

  const report: any = { horizonDays, aliveMinVolume, n: rows.length, baseRate: base, features: {} };

  function quartiles(name: keyof Features) {
    const vals = rows.filter((r) => typeof r.f[name] === "number" && r.f[name] !== null);
    if (vals.length < 40) return;
    vals.sort((a, b) => (a.f[name] as number) - (b.f[name] as number));
    const q = 4;
    const out = [];
    console.log(name);
    for (let i = 0; i < q; i++) {
      const slice = vals.slice(Math.floor((i * vals.length) / q), Math.floor(((i + 1) * vals.length) / q));
      const lo = slice[0].f[name] as number;
      const hi = slice[slice.length - 1].f[name] as number;
      const r = rate(slice);
      out.push({ lo, hi, n: slice.length, rate: r, lift: r / base });
      console.log(`  Q${i + 1} ${lo.toPrecision(3).padStart(10)} .. ${hi.toPrecision(3).padEnd(10)} n=${String(slice.length).padStart(4)}  alive ${pct(r)}  lift ${(r / base).toFixed(2)}x`);
    }
    report.features[name] = out;
  }

  function flag(name: string, pred: (f: Features) => boolean) {
    const yes = rows.filter((r) => pred(r.f));
    const no = rows.filter((r) => !pred(r.f));
    console.log(`${name}: yes n=${yes.length} alive ${pct(rate(yes))} | no n=${no.length} alive ${pct(rate(no))}`);
    report.features[name] = { yes: { n: yes.length, rate: rate(yes) }, no: { n: no.length, rate: rate(no) } };
  }

  for (const k of ["vol24", "activeHours24", "drawdown24", "priceChange24", "holdersGrowth24", "holders24", "top10Pct", "devHoldingPct"] as const)
    quartiles(k);
  flag("mintRevoked", (f) => f.mintRevoked);
  flag("freezeRevoked", (f) => f.freezeRevoked);
  flag("hasSocials", (f) => f.socials > 0);

  writeFileSync(new URL(`../data/analysis-d${horizonDays}.json`, import.meta.url), JSON.stringify(report, null, 2));
}
