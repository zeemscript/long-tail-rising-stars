// Step 1: collect the launch cohort.
// Lists new PumpSwap pools on Solana (where pump.fun tokens land when they graduate)
// hour by hour, and merges them into data/cohort.json.
//
// CoinGecko's megafilter stops listing inactive pools roughly a week after launch,
// so this must run regularly (e.g. daily) to keep the tokens that later die.
//
// Usage: npm run collect -- [maxAgeHours=150] [minAgeHours=0]
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { cg, callCount } from "./cg.ts";

export type CohortEntry = {
  token: string; // base token mint address
  pool: string; // pool address
  name: string;
  dex: string;
  poolCreatedAt: string;
  firstSeenAt: string;
};

const FILE = new URL("../data/cohort.json", import.meta.url);
const DEXES = ["pumpswap"];
const PAGE_LIMIT = 10; // megafilter returns at most 10 pages of 20

const maxAge = Number(process.argv[2] ?? 150);
const minAge = Number(process.argv[3] ?? 0);

mkdirSync(new URL("../data/", import.meta.url), { recursive: true });
const cohort: Record<string, CohortEntry> = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : {};
const before = Object.keys(cohort).length;
const now = new Date().toISOString();
let cappedWindows = 0;

async function scanWindow(dex: string, h: number, sort: string): Promise<number> {
  let n = 0;
  for (let page = 1; page <= PAGE_LIMIT; page++) {
    const res = await cg("/onchain/pools/megafilter", {
      networks: "solana",
      dexes: dex,
      sort,
      pool_created_hour_min: h,
      pool_created_hour_max: h + 1,
      page,
    });
    const rows: any[] = res.data ?? [];
    for (const p of rows) {
      const a = p.attributes;
      const token = String(p.relationships.base_token.data.id).replace(/^solana_/, "");
      // Keep the earliest pool per token: that is the graduation pool.
      if (cohort[token] && cohort[token].poolCreatedAt <= a.pool_created_at) continue;
      cohort[token] = {
        token,
        pool: a.address,
        name: a.name,
        dex,
        poolCreatedAt: a.pool_created_at,
        firstSeenAt: now,
      };
    }
    n += rows.length;
    if (rows.length < 20) break;
  }
  return n;
}

for (const dex of DEXES) {
  for (let h = minAge; h < maxAge; h++) {
    const n = await scanWindow(dex, h, "pool_created_at_desc");
    // Megafilter returns at most 200 rows; hourly PumpSwap windows normally stay under that.
    if (n >= PAGE_LIMIT * 20) cappedWindows++;
    if (h % 12 === 0) process.stdout.write(`  ${dex}: ${h}h scanned, cohort=${Object.keys(cohort).length}\n`);
  }
}

writeFileSync(FILE, JSON.stringify(cohort, null, 0));
console.log(
  `Cohort: ${Object.keys(cohort).length} tokens (+${Object.keys(cohort).length - before}). ` +
    `Capped hour windows: ${cappedWindows}. API calls: ${callCount}.`,
);
