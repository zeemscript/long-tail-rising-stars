// Step 4: publish the data the website reads (public/data/*.json).
// - stars.json:     today's candidates (graduated 24-72h ago) with their score, reasons and developer card
// - scorecard.json: how past Rising Stars actually did, plus the out-of-sample validation
//
// Usage: npm run publish-data
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import type { RawToken } from "./enrich.ts";
import { features, aliveOnDay } from "./analyze.ts";
import { score, TRAITS } from "./score.ts";

const RAW = new URL("../data/raw/", import.meta.url);
const OUT = new URL("../public/data/", import.meta.url);
mkdirSync(OUT, { recursive: true });
const H = 3600;

type Card = {
  token: string;
  pool: string;
  name: string;
  symbol: string;
  image: string | null;
  graduatedAt: string;
  score: number;
  max: number;
  traits: { id: string; label: string; reason: string }[];
  day1: { volumeUsd: number; activeHours: number; holders: number | null; holdersGrowth: number | null };
  now: { priceUsd: number | null; volume24hUsd: number; holders: number | null; changeSinceDay1: number | null; stillGoing: boolean };
  developer: {
    address: string | null;
    holdingPct: number | null;
    mintRevoked: boolean;
    freezeRevoked: boolean;
    top10Pct: number | null;
  };
  links: { website: string | null; x: string | null; telegram: string | null };
  outcome?: { day3: boolean | null; day5: boolean | null };
};

function card(t: RawToken): Card | null {
  const f = features(t);
  if (!f || !t.info) return null;
  const info = t.info;
  const s = score(f);
  const t0 = Date.parse(t.entry.poolCreatedAt) / 1000;
  const fetched = Date.parse(t.fetchedAt) / 1000;
  const candles = [...t.ohlcv].sort((a, b) => a[0] - b[0]);
  const day1 = candles.filter((c) => c[0] < t0 + 24 * H);
  const last = candles[candles.length - 1];
  const close24 = day1.length ? day1[day1.length - 1][4] : null;
  const recentVol = candles.filter((c) => c[0] >= fetched - 24 * H).reduce((a, c) => a + c[5], 0);
  const x = info.twitter_handle ? `https://x.com/${String(info.twitter_handle).replace(/^@/, "")}` : null;
  return {
    token: t.entry.token,
    pool: t.entry.pool,
    name: info.name ?? t.entry.name,
    symbol: info.symbol ?? "",
    image: info.image_url && info.image_url !== "missing.png" ? info.image_url : null,
    graduatedAt: t.entry.poolCreatedAt,
    score: s.score,
    max: s.max,
    traits: s.traits,
    day1: { volumeUsd: f.vol24, activeHours: f.activeHours24, holders: f.holders24, holdersGrowth: f.holdersGrowth24 },
    now: {
      priceUsd: last ? last[4] : null,
      volume24hUsd: recentVol,
      holders: info.holders?.count ?? null,
      changeSinceDay1: close24 && last ? last[4] / close24 - 1 : null,
      stillGoing: recentVol >= 1000, // same bar as the survival test: >= $1k traded in the last 24h
    },
    developer: {
      address: info.developer_address ?? null,
      holdingPct: info.developer_holding_percentage != null ? Number(info.developer_holding_percentage) : null,
      mintRevoked: f.mintRevoked,
      freezeRevoked: f.freezeRevoked,
      top10Pct: f.top10Pct,
    },
    links: {
      website: info.websites?.[0] ?? null,
      x,
      telegram: info.telegram_handle ? `https://t.me/${info.telegram_handle}` : null,
    },
  };
}

const all: { t: RawToken; c: Card }[] = [];
let latestFetch = 0;
for (const file of readdirSync(RAW)) {
  const t: RawToken = JSON.parse(readFileSync(new URL(file, RAW), "utf8"));
  if (!t.graduated || t.info?.is_nsfw) continue; // keep the public list family-friendly
  const c = card(t);
  if (!c) continue;
  latestFetch = Math.max(latestFetch, Date.parse(t.fetchedAt));
  all.push({ t, c });
}

const asOf = new Date(latestFetch);
const ageH = (c: Card) => (latestFetch - Date.parse(c.graduatedAt)) / 3600e3;
const byStrength = (a: Card, b: Card) => b.score - a.score || b.day1.volumeUsd - a.day1.volumeUsd;

// Today's edition: tokens that finished their first day in the last 24h (graduated 24-48h ago).
// If that window is thin (e.g. data not refreshed yet), widen to 72h so the page is never empty.
let windowH = 48;
let candidates = all.map((x) => x.c).filter((c) => ageH(c) >= 24 && ageH(c) < windowH);
if (candidates.filter((c) => c.score === TRAITS.length).length < 5) {
  windowH = 72;
  candidates = all.map((x) => x.c).filter((c) => ageH(c) >= 24 && ageH(c) < windowH);
}
candidates.sort(byStrength);
const stars = candidates.filter((c) => c.score === TRAITS.length);
const rising = candidates.filter((c) => c.score === TRAITS.length - 1);
const funnel = Array.from({ length: TRAITS.length + 1 }, (_, k) => candidates.filter((c) => c.score >= k).length);

// Last week's stars, today: 4/4 picks that graduated 5-8 days ago, and whether they are still trading.
const lastWeek = all
  .map((x) => x.c)
  .filter((c) => c.score === TRAITS.length && ageH(c) >= 5 * 24 && ageH(c) < 8 * 24)
  .sort(byStrength);

writeFileSync(
  new URL("stars.json", OUT),
  JSON.stringify(
    {
      asOf: asOf.toISOString(),
      windowHours: windowH,
      traits: TRAITS.map((t) => ({ id: t.id, label: t.label })),
      scanned: candidates.length,
      funnel, // funnel[k] = tokens with at least k traits
      stars,
      rising: rising.slice(0, 30),
      lastWeek,
    },
    null,
    0,
  ),
);

// Scorecard: every past 4/4 pick old enough to have an outcome.
const past = all
  .filter(({ c }) => c.score === TRAITS.length)
  .map(({ t, c }) => ({ ...c, outcome: { day3: aliveOnDay(t, 3), day5: aliveOnDay(t, 5) } }))
  .filter((c) => c.outcome.day3 !== null)
  .sort((a, b) => b.graduatedAt.localeCompare(a.graduatedAt));

// Keep earlier picks even when their raw data is no longer on disk (e.g. a fresh CI run).
const scorecardFile = new URL("scorecard.json", OUT);
if (existsSync(scorecardFile)) {
  const seen = new Set(past.map((p) => p.token));
  const earlier: Card[] = JSON.parse(readFileSync(scorecardFile, "utf8")).picks ?? [];
  for (const p of earlier) if (!seen.has(p.token)) past.push(p);
  past.sort((a, b) => b.graduatedAt.localeCompare(a.graduatedAt));
}

const validationFile = new URL("../data/validation-d3.json", import.meta.url);
const validation = existsSync(validationFile) ? JSON.parse(readFileSync(validationFile, "utf8")) : null;

writeFileSync(
  new URL("scorecard.json", OUT),
  JSON.stringify({ asOf: asOf.toISOString(), validation, picks: past }, null, 0),
);

console.log(
  `Published as of ${asOf.toISOString()}: ${candidates.length} scanned, ${stars.length} Rising Stars, ` +
    `${rising.length} at ${TRAITS.length - 1}/${TRAITS.length}; ${past.length} past picks on the scorecard.`,
);
