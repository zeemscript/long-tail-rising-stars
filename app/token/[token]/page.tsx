import { notFound } from "next/navigation";
import Constellation from "../../Constellation";
import { Avatar, Status } from "../../StarCard";
import { findCard, getStars, getScorecard, headline, TRAIT_ORDER, usd, price, pct, short, ago } from "../../lib/data";

export function generateStaticParams() {
  const s = getStars();
  const tokens = new Set([...s.stars, ...s.rising, ...s.lastWeek, ...getScorecard().picks].map((c) => c.token));
  return [...tokens].map((token) => ({ token }));
}

const TRAIT_TEXT: Record<string, { label: string; missing: string }> = {
  "steady-trading": { label: "Steady trading", missing: "Traded in fewer than 10 of its first 24 hours" },
  "held-its-ground": { label: "Held its ground", missing: "Fell below a quarter of its day-one peak price" },
  "growing-community": { label: "Growing community", missing: "Holder count did not grow on day one" },
  "real-demand": { label: "Real demand", missing: "Less than $100k traded on day one" },
};

export default async function TokenPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const c = findCard(token);
  if (!c) notFound();
  const asOf = getStars().asOf;
  const byId = new Map(c.traits.map((t) => [t.id, t]));
  const isStar = c.score === c.max;
  const h = headline(getScorecard());

  return (
    <>
      <section className="token-hero">
        <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
          <Avatar card={c} size={72} />
          <div>
            <h1>{c.name}</h1>
            <div className="card-sub" style={{ fontSize: 16 }}>
              ${c.symbol} · graduated from pump.fun {ago(c.graduatedAt, asOf)} · <Status card={c} />
            </div>
          </div>
        </div>
        <div style={{ textAlign: "center" }}>
          <Constellation traits={c.traits} size={140} />
          <div style={{ fontFamily: "var(--display)", fontWeight: 700 }}>
            {isStar ? "Rising star" : `${c.score} of ${c.max} traits`}
          </div>
        </div>
      </section>

      <div className="two">
        <section className="panel" aria-labelledby="day1-h">
          <h2 id="day1-h">Its first 24 hours</h2>
          <ul className="trait-list">
            {TRAIT_ORDER.map((id) => {
              const t = byId.get(id);
              return (
                <li key={id} className={t ? "on" : "off"}>
                  <span className="mark" aria-hidden="true">{t ? "★" : "☆"}</span>
                  <span>
                    <strong>{TRAIT_TEXT[id].label}</strong>
                    {t ? t.reason : TRAIT_TEXT[id].missing}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="note" style={{ marginTop: 18 }}>
            Past graduates with all four traits were still trading on day {h.horizon} about{" "}
            {Math.floor(h.allLift ?? 0)} times as often as the average graduate. See the scorecard for every past pick.
          </p>
        </section>

        <section className="panel" aria-labelledby="dev-h">
          <h2 id="dev-h">Who's behind it</h2>
          <dl className="facts">
            <dt>Developer wallet</dt>
            <dd>
              {c.developer.address ? (
                <a href={`https://solscan.io/account/${c.developer.address}`} target="_blank" rel="noreferrer">
                  {short(c.developer.address)}
                </a>
              ) : (
                "Unknown"
              )}
            </dd>
            <dt>Developer holds</dt>
            <dd>{c.developer.holdingPct == null ? "Unknown" : `${c.developer.holdingPct.toFixed(1)}% of supply`}</dd>
            <dt>New tokens can be minted</dt>
            <dd>{c.developer.mintRevoked ? "No, minting is switched off" : "Yes, minting is still on"}</dd>
            <dt>Wallets can be frozen</dt>
            <dd>{c.developer.freezeRevoked ? "No, freezing is switched off" : "Yes, freezing is still on"}</dd>
            <dt>Top 10 wallets hold</dt>
            <dd>{c.developer.top10Pct == null ? "Unknown" : `${c.developer.top10Pct.toFixed(1)}% (incl. the pool)`}</dd>
          </dl>
          <div className="actions">
            {c.links.website && (
              <a className="btn ghost" href={c.links.website} target="_blank" rel="noreferrer">Website</a>
            )}
            {c.links.x && (
              <a className="btn ghost" href={c.links.x} target="_blank" rel="noreferrer">X</a>
            )}
            {c.links.telegram && (
              <a className="btn ghost" href={c.links.telegram} target="_blank" rel="noreferrer">Telegram</a>
            )}
          </div>
        </section>
      </div>

      <section className="panel" style={{ marginTop: 18 }} aria-labelledby="now-h">
        <h2 id="now-h">Right now</h2>
        <dl className="facts">
          <dt>Price</dt>
          <dd>{price(c.now.priceUsd)}</dd>
          <dt>Since the end of day one</dt>
          <dd>{pct(c.now.changeSinceDay1, true)}</dd>
          <dt>Traded in the last 24h</dt>
          <dd>{usd(c.now.volume24hUsd)}</dd>
          <dt>Holders</dt>
          <dd>{c.now.holders?.toLocaleString() ?? "–"}</dd>
          <dt>Token address</dt>
          <dd>{c.token}</dd>
        </dl>
        <div className="actions">
          <a
            className="btn"
            href={`https://www.geckoterminal.com/solana/pools/${c.pool}`}
            target="_blank"
            rel="noreferrer"
          >
            Open chart on GeckoTerminal
          </a>
          <a
            className="btn ghost"
            href={`https://x.com/intent/post?text=${encodeURIComponent(
              `${c.name} ($${c.symbol}) ${isStar ? "is a Rising Star" : `showed ${c.score}/4 survivor traits`} on day one ⭐`,
            )}`}
            target="_blank"
            rel="noreferrer"
          >
            Share on X
          </a>
        </div>
      </section>
    </>
  );
}
