// Step 5: stamp today's picks on Solana so they can't be changed later.
// Hashes today's edition (every token and its score) and writes the hash in a Memo
// transaction on Solana devnet. The signature is saved to public/data/attestations.json,
// and `npm run verify` checks any edition against the chain.
//
// Needs a funded devnet keypair: data/devnet-keypair.json (JSON array of the secret key)
// or SOLANA_SECRET_KEY (same format). Fund it for free at https://faucet.solana.com.
//
// Usage: npm run attest
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { Connection, Keypair, PublicKey, Transaction, TransactionInstruction, sendAndConfirmTransaction } from "@solana/web3.js";

export const MEMO_PROGRAM = new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");
export const RPC = process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com";

export type Attestation = { edition: string; asOf: string; hash: string; signature: string; slot: number; cluster: "devnet" };

const DATA = new URL("../public/data/", import.meta.url);

// The fingerprint covers what the report claims: which tokens were scored and how.
export function editionHash(stars: any): { edition: string; hash: string } {
  const edition = String(stars.asOf).slice(0, 10);
  const picks = [...stars.stars, ...stars.rising]
    .map((c: any) => `${c.token}:${c.score}`)
    .sort()
    .join(",");
  const payload = `rising-stars|${stars.asOf}|${stars.scanned}|${stars.funnel.join("/")}|${picks}`;
  return { edition, hash: createHash("sha256").update(payload).digest("hex") };
}

export const memoText = (edition: string, hash: string) => `rising-stars v1 ${edition} sha256:${hash}`;

function loadKeypair(): Keypair {
  const raw = process.env.SOLANA_SECRET_KEY ?? (existsSync(new URL("../data/devnet-keypair.json", import.meta.url))
    ? readFileSync(new URL("../data/devnet-keypair.json", import.meta.url), "utf8")
    : null);
  if (!raw) throw new Error("No devnet keypair. Set SOLANA_SECRET_KEY or create data/devnet-keypair.json.");
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(raw)));
}

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const stars = JSON.parse(readFileSync(new URL("stars.json", DATA), "utf8"));
  const { edition, hash } = editionHash(stars);
  const file = new URL("attestations.json", DATA);
  const all: Attestation[] = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
  if (all.some((a) => a.hash === hash)) {
    console.log(`Edition ${edition} is already on Solana (sha256:${hash.slice(0, 12)}…).`);
    process.exit(0);
  }

  const payer = loadKeypair();
  const conn = new Connection(RPC, "confirmed");
  const balance = await conn.getBalance(payer.publicKey);
  if (balance < 10_000) {
    throw new Error(
      `Devnet wallet ${payer.publicKey.toBase58()} has no SOL. Fund it for free at https://faucet.solana.com (choose Devnet).`,
    );
  }
  const tx = new Transaction().add(
    new TransactionInstruction({ programId: MEMO_PROGRAM, keys: [], data: Buffer.from(memoText(edition, hash), "utf8") }),
  );
  const signature = await sendAndConfirmTransaction(conn, tx, [payer], { commitment: "confirmed" });
  const status = await conn.getSignatureStatus(signature);
  all.push({ edition, asOf: stars.asOf, hash, signature, slot: status.value?.slot ?? 0, cluster: "devnet" });
  writeFileSync(file, JSON.stringify(all, null, 2));
  console.log(`Stamped edition ${edition} on Solana devnet: https://explorer.solana.com/tx/${signature}?cluster=devnet`);
}
