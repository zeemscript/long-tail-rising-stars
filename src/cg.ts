// Minimal CoinGecko Pro API client with rate limiting and retries.
// Reads the key from COINGECKO_API_KEY (or a local .env file). Never logs the key.
import { readFileSync, existsSync } from "node:fs";

const BASE = "https://pro-api.coingecko.com/api/v3";

function loadKey(): string {
  if (process.env.COINGECKO_API_KEY) return process.env.COINGECKO_API_KEY;
  const envPath = new URL("../.env", import.meta.url);
  if (existsSync(envPath)) {
    const line = readFileSync(envPath, "utf8")
      .split("\n")
      .find((l) => l.startsWith("COINGECKO_API_KEY="));
    const v = line?.slice("COINGECKO_API_KEY=".length).trim();
    if (v) return v;
  }
  throw new Error("COINGECKO_API_KEY is not set. Copy .env.example to .env and add your key.");
}

const KEY = loadKey();

// Analyst plan allows 500 requests/minute; stay well under it.
const MIN_INTERVAL_MS = 140;
let nextSlot = 0;

async function throttle() {
  const now = Date.now();
  const wait = Math.max(0, nextSlot - now);
  nextSlot = Math.max(now, nextSlot) + MIN_INTERVAL_MS;
  if (wait) await new Promise((r) => setTimeout(r, wait));
}

export let callCount = 0;

export async function cg<T = any>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  for (let attempt = 0; attempt < 5; attempt++) {
    await throttle();
    callCount++;
    const res = await fetch(url, { headers: { "x-cg-pro-api-key": KEY, accept: "application/json" } });
    if (res.ok) return (await res.json()) as T;
    if (res.status === 404) throw Object.assign(new Error(`404 ${url.pathname}`), { status: 404 });
    if (res.status === 429 || res.status >= 500) {
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
      continue;
    }
    throw new Error(`CoinGecko ${res.status} on ${url.pathname}: ${(await res.text()).slice(0, 200)}`);
  }
  throw new Error(`CoinGecko request kept failing: ${url.pathname}`);
}

// Run async work over items with a fixed concurrency.
export async function pool<I, O>(items: I[], limit: number, fn: (item: I, i: number) => Promise<O>): Promise<O[]> {
  const out: O[] = new Array(items.length);
  let idx = 0;
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (idx < items.length) {
        const i = idx++;
        out[i] = await fn(items[i], i);
      }
    }),
  );
  return out;
}
