// Step 2: enrich cohort tokens with CoinGecko onchain data.
// For each token: token info (security, launchpad, holders), holder-count history,
// and hourly price/volume candles of its graduation pool. Saved to data/raw/<token>.json.
//
// Usage: npm run enrich -- [perDay=2000] [refreshHours=12] [maxAgeDays=0 (all)]
//   perDay:       max pump.fun tokens per launch day (deterministic sample) to bound API use
//   refreshHours: re-fetch tokens whose saved data is older than this
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { cg, pool, callCount } from "./cg.ts";
import type { CohortEntry } from "./collect.ts";

const perDay = Number(process.argv[2] ?? 2000);
const refreshHours = Number(process.argv[3] ?? 12);
const maxAgeDays = Number(process.argv[4] ?? 0); // 0 = every cohort day

const DATA = new URL("../data/", import.meta.url);
const RAW = new URL("raw/", DATA);
mkdirSync(RAW, { recursive: true });

export type RawToken = {
  fetchedAt: string;
  entry: CohortEntry;
  graduated: boolean;
  info: any | null;
  holders: [string, number][];
  ohlcv: number[][]; // [ts, open, high, low, close, volumeUsd], newest first
};

const cohort: Record<string, CohortEntry> = JSON.parse(readFileSync(new URL("cohort.json", DATA), "utf8"));

// Deterministic shuffle so repeated runs pick the same sample.
function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

const byDay = new Map<string, CohortEntry[]>();
for (const e of Object.values(cohort)) {
  const day = e.poolCreatedAt.slice(0, 10);
  byDay.set(day, [...(byDay.get(day) ?? []), e]);
}

const todo: CohortEntry[] = [];
for (const [day, all] of byDay) {
  // pump.fun mints end in "pump"; ~90% of these PumpSwap pools are real graduations.
  const entries = all.filter((e) => e.token.endsWith("pump"));
  entries.sort((a, b) => hash(a.token) - hash(b.token));
  for (const e of entries.slice(0, perDay)) {
    if (maxAgeDays && Date.now() - Date.parse(e.poolCreatedAt) > maxAgeDays * 86400e3) continue;
    const file = new URL(`${e.token}.json`, RAW);
    if (existsSync(file)) {
      const saved: RawToken = JSON.parse(readFileSync(file, "utf8"));
      if (Date.now() - Date.parse(saved.fetchedAt) < refreshHours * 3600e3) continue;
    }
    todo.push(e);
  }
}

console.log(`Enriching ${todo.length} tokens (${byDay.size} launch days, up to ${perDay}/day)...`);

let failures = 0;
async function safe<T>(p: Promise<T>, fallback: T): Promise<T> {
  try {
    return await p;
  } catch (err: any) {
    if (err?.status !== 404 && failures++ < 5) console.warn(`  skipped: ${err?.message ?? err}`);
    return fallback;
  }
}

let done = 0;
await pool(todo, 6, async (e) => {
  const info = await safe(cg(`/onchain/networks/solana/tokens/${e.token}/info`).then((r) => r.data?.attributes ?? null), null);
  // Only fully fetch real graduations: the pool must be the launchpad's migration pool.
  const graduated = info?.launchpad_details?.migrated_destination_pool_address === e.pool;
  const [holders, ohlcv] = !graduated ? [[], []] : await Promise.all([
    safe(
      cg(`/onchain/networks/solana/tokens/${e.token}/holders_chart`, { days: 30 }).then(
        (r) => r.data?.attributes?.token_holders_list ?? [],
      ),
      [],
    ),
    safe(
      cg(`/onchain/networks/solana/pools/${e.pool}/ohlcv/hour`, { aggregate: 1, limit: 1000, currency: "usd" }).then(
        (r) => r.data?.attributes?.ohlcv_list ?? [],
      ),
      [],
    ),
  ]);
  if (info) {
    // Drop bulky text we never use.
    delete info.description;
    delete info.image;
  }
  const raw: RawToken = { fetchedAt: new Date().toISOString(), entry: e, graduated, info, holders, ohlcv };
  writeFileSync(new URL(`${e.token}.json`, RAW), JSON.stringify(raw));
  if (++done % 100 === 0) console.log(`  ${done}/${todo.length} (API calls: ${callCount})`);
});

console.log(`Done. Enriched ${done} tokens with ${callCount} API calls.`);
