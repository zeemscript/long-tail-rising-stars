# Rising Stars

A daily report on which new Solana tokens had a first day like past survivors.

Every day, hundreds of tokens graduate from pump.fun to a PumpSwap pool, and most stop trading within days. Rising Stars checks each graduate's first 24 hours for four traits that past survivors shared, publishes the handful that show all four, and stamps each day's picks on Solana so they can't be edited after the fact.

**Live site:** https://long-tail-rising-stars.onrender.com

![Daily report](docs/report.png)

## What it found

Across 6,774 pump.fun graduates (25 Nov – 9 Dec 2026), the share still being traded on day 3:

| Traits on day one | Tokens | Still trading on day 3 |
|---|---|---|
| 0 | 3,888 | 0.0% |
| 1 | 1,508 | 1.1% |
| 2 | 766 | 11.0% |
| 3 | 436 | 38.5% |
| **4 (a rising star)** | **176** | **72.7%** |
| Average | 6,774 | 5.9% |

The four traits were chosen on launches up to 27 Nov, then checked on 5,127 later launches the score had never seen: 70.5% of tokens with all four traits were still trading on day 3, against a 5.9% average. "Still trading" means at least $1,000 changed hands that day. It says nothing about price, and nothing here is financial advice.

### The four traits

| Trait | Rule (first 24h after graduation) |
|---|---|
| Steady trading | Traded in at least 10 of its first 24 hours |
| Held its ground | Ended day one at 25% or more of its day-one peak price |
| Growing community | More holders at the end of day one than at the start |
| Real demand | At least $100,000 traded on day one |

## What's on the site

- **Daily report** (`/`): today's funnel (how many tokens finished day one, and how many showed 1, 2, 3 and 4 traits), the proof chart, the top 10 ranked by day-one demand, how last week's stars are doing today, and a shareable report card image.
- **Token pages** (`/token/<address>`): each trait with the reason in plain English, who's behind the token (developer wallet and holdings, whether minting and freezing are switched off, top-10 share), and how it's doing right now.
- **Scorecard** (`/scorecard`): survival by trait count on the days used to choose the traits and on days the score never saw, every stamped edition, and every past rising star with its day-3 and day-5 outcome.
- **How it works** (`/how`).

| Token page | Scorecard |
|---|---|
| ![Token page](docs/token.png) | ![Scorecard](docs/scorecard.png) |

## How CoinGecko API is used

CoinGecko onchain data drives every number on the site. All calls go to `https://pro-api.coingecko.com/api/v3` (Analyst plan):

| Endpoint | Used for |
|---|---|
| `GET /onchain/pools/megafilter?networks=solana&dexes=pumpswap&sort=pool_created_at_desc&pool_created_hour_min/max` | Finding every new PumpSwap pool, hour by hour (the launch cohort) |
| `GET /onchain/networks/solana/tokens/{address}/info` | Confirming a real graduation (`launchpad_details.migrated_destination_pool_address`), developer wallet and holdings, mint and freeze authority, holder distribution, socials |
| `GET /onchain/networks/solana/tokens/{address}/holders_chart` | Holder count over time, for the "growing community" trait |
| `GET /onchain/networks/solana/pools/{pool}/ohlcv/hour` | Hourly price and volume from launch, for the other three traits and for whether a token is still trading |

Megafilter stops listing inactive pools about a week after launch, so the collector runs daily and keeps every token it has seen in `data/cohort.json`. That is how dead tokens stay in the dataset and the survival rates aren't inflated.

Data is attributed as "Data by CoinGecko API" on every page and on the report card.

## How Solana is used

- **Onchain data:** every token, pool, holder count and trade comes from Solana onchain data via CoinGecko.
- **Tamper-proof picks:** each daily edition's picks (every token and its score, plus the funnel) are hashed with SHA-256 and written to Solana devnet in a Memo program transaction (`src/attest.ts`). The report links to the transaction, and the scorecard lists every stamped edition. Anyone can run `npm run verify` to recompute today's hash and check it against the chain, with no keys needed.

## Run it locally

Requires Node.js 22.18 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The repo includes the latest published data (`public/data/`), so the site runs **without an API key**.

To check today's picks against Solana:

```bash
npm run verify
```

### Rebuild the data yourself

You need a CoinGecko API key with Analyst access (or higher).

```bash
cp .env.example .env        # then add your COINGECKO_API_KEY
npm run collect -- 168 0    # new PumpSwap pools from the last 7 days
npm run enrich -- 2000 12   # token info, holder history and hourly candles
npm run validate            # survival by score, on older and newer launch days
npm run publish-data        # writes public/data/*.json
npm run attest              # optional: stamp the edition on Solana devnet (needs a funded devnet keypair)
```

`npm run daily` runs the whole daily pipeline. A new edition is published every morning. `.github/workflows/daily.yml` can run the same pipeline on GitHub Actions with the `COINGECKO_API_KEY` and `SOLANA_SECRET_KEY` repository secrets.

## Project layout

```
src/        data pipeline (collect, enrich, analyze, score, publish, attest, verify)
app/        Next.js site, exported as static HTML
data/       launch cohort and validation results (raw per-token data is not committed)
public/data the published edition the site reads
```

## Limits

- Holder share, developer holdings and mint/freeze status are today's values, not day-one values, so they are shown for context only and are not part of the score.
- Holder history comes from CoinGecko's holders chart, which is in beta.
- The dataset starts on 25 Nov 2026, so it covers a few weeks of market conditions.

## Built for

Long Tail: A CoinGecko API Hackathon on Solana (Analytics, Data & Media track), December 2026. Everything here was built from 1 December 2026.

## License

MIT
