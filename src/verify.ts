// Check that today's published picks match what was stamped on Solana.
// Recomputes the hash of public/data/stars.json, fetches the stamped transaction
// from Solana devnet, and compares the memo. No keys needed.
//
// Usage: npm run verify
import { readFileSync, existsSync } from "node:fs";
import { Connection } from "@solana/web3.js";
import { editionHash, memoText, RPC, type Attestation } from "./attest.ts";

const DATA = new URL("../public/data/", import.meta.url);
const stars = JSON.parse(readFileSync(new URL("stars.json", DATA), "utf8"));
const { edition, hash } = editionHash(stars);
const file = new URL("attestations.json", DATA);
const all: Attestation[] = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
const a = all.find((x) => x.hash === hash);

console.log(`Today's edition ${edition}: sha256:${hash}`);
if (!a) {
  console.log("Not stamped on Solana yet (run `npm run attest`).");
  process.exit(1);
}

const conn = new Connection(RPC, "confirmed");
const tx = await conn.getParsedTransaction(a.signature, { maxSupportedTransactionVersion: 0 });
const memo = tx?.meta?.logMessages?.find((l) => l.includes("rising-stars v1")) ?? "";
const ok = memo.includes(memoText(edition, hash));
console.log(`Solana devnet transaction: https://explorer.solana.com/tx/${a.signature}?cluster=devnet`);
console.log(`Stamped at slot ${tx?.slot}, block time ${tx?.blockTime ? new Date(tx.blockTime * 1000).toISOString() : "unknown"}`);
console.log(ok ? "Match: the picks on this site are exactly the ones stamped on Solana." : `Mismatch! On-chain memo: ${memo}`);
process.exit(ok ? 0 : 1);
