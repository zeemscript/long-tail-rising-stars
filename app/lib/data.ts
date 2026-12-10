// Reads the JSON files written by `npm run publish-data` (public/data/*.json).
import { readFileSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

export type Trait = { id: string; label: string; reason: string };

export type Card = {
  token: string;
  pool: string;
  name: string;
  symbol: string;
  image: string | null;
  graduatedAt: string;
  score: number;
  max: number;
  traits: Trait[];
  day1: { volumeUsd: number; activeHours: number; holders: number | null; holdersGrowth: number | null };
  now: {
    priceUsd: number | null;
    volume24hUsd: number;
    holders: number | null;
    changeSinceDay1: number | null;
    stillGoing: boolean;
  };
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

export type Stars = {
  asOf: string;
  windowHours: number;
  traits: { id: string; label: string }[];
  scanned: number;
  funnel: number[]; // funnel[k] = tokens with at least k traits
  stars: Card[];
  rising: Card[];
  lastWeek: Card[];
};

export type ScoreRow = { score: number; n: number; rate: number; lift: number };
export type Scorecard = {
  asOf: string;
  validation: {
    horizonDays: number;
    trainEnd: string;
    splits: Record<string, { n: number; baseRate: number; byScore: ScoreRow[] }>;
  } | null;
  picks: Card[];
};

function load<T>(file: string): T {
  return JSON.parse(readFileSync(path.join(process.cwd(), "public", "data", file), "utf8")) as T;
}

export const getStars = () => load<Stars>("stars.json");
export const getScorecard = () => load<Scorecard>("scorecard.json");

export function findCard(token: string): Card | undefined {
  const s = getStars();
  return [...s.stars, ...s.rising, ...s.lastWeek, ...getScorecard().picks].find((c) => c.token === token);
}

export const TRAIT_ORDER = ["steady-trading", "held-its-ground", "growing-community", "real-demand"];

export function usd(n: number | null | undefined): string {
  if (n == null) return "–";
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `$${Math.round(n / 1e3)}k`;
  return `$${Math.round(n)}`;
}

export function price(n: number | null): string {
  if (n == null) return "–";
  if (n >= 1) return `$${n.toFixed(2)}`;
  const digits = Math.max(2, -Math.floor(Math.log10(n)) + 2);
  return `$${n.toFixed(Math.min(digits, 12))}`;
}

export function pct(n: number | null, signed = false): string {
  if (n == null || !Number.isFinite(n)) return "–";
  const v = Math.round(n * 100);
  return `${signed && v > 0 ? "+" : ""}${v}%`;
}

// Multipliers are rounded down so the site never overstates them.
export const times = (x: number | null) => (x == null ? "–" : `${Math.floor(x)}×`);

export function day(iso: string): string {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${d.toLocaleString("en-GB", { month: "long", timeZone: "UTC" })} ${d.getUTCFullYear()}`;
}

export function when(iso: string): string {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${d.toLocaleString("en-GB", { month: "short", timeZone: "UTC" })}, ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")} UTC`;
}

export function short(addr: string | null): string {
  return addr ? `${addr.slice(0, 4)}…${addr.slice(-4)}` : "–";
}

export function ago(iso: string, asOf: string): string {
  const h = Math.round((Date.parse(asOf) - Date.parse(iso)) / 3600e3);
  return h < 72 ? `${h}h ago` : `${Math.floor(h / 24)} days ago`;
}

// Headline claim, computed from the out-of-sample (test) split so it is never overstated.
export function headline(sc: Scorecard) {
  const test = sc.validation?.splits["test (newer days)"];
  const all = sc.validation?.splits["all"];
  const top = (s?: { byScore: ScoreRow[] }, score = 4) => s?.byScore.find((r) => r.score === score);
  return {
    horizon: sc.validation?.horizonDays ?? 3,
    testLift: top(test)?.lift ?? null,
    testRate: top(test)?.rate ?? null,
    allLift: top(all)?.lift ?? null,
    allRate: top(all)?.rate ?? null,
    lift3: top(all, 3)?.lift ?? null,
    baseRate: all?.baseRate ?? null,
    n: all?.n ?? 0,
  };
}

// Solana stamps written by `npm run attest` (see src/attest.ts for the hash format).
export type Attestation = { edition: string; asOf: string; hash: string; signature: string; slot: number; cluster: string };

export function getAttestations(): Attestation[] {
  try {
    return load<Attestation[]>("attestations.json");
  } catch {
    return [];
  }
}

export function editionHash(s: Stars): string {
  const picks = [...s.stars, ...s.rising].map((c) => `${c.token}:${c.score}`).sort().join(",");
  const payload = `rising-stars|${s.asOf}|${s.scanned}|${s.funnel.join("/")}|${picks}`;
  return createHash("sha256").update(payload).digest("hex");
}

export const explorerTx = (sig: string, cluster = "devnet") => `https://explorer.solana.com/tx/${sig}?cluster=${cluster}`;
