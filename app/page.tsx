import Link from "next/link";
import Constellation from "./Constellation";
import { Status } from "./StarCard";
import { getStars, getScorecard, getAttestations, editionHash, explorerTx, headline, pct, usd, times, day, short } from "./lib/data";

const FUNNEL_LABELS = [
  "finished their first day",
  "showed at least one survivor trait",
  "showed two or more",
  "showed three or more",
  "showed all four",
];

export default function Report() {
  const s = getStars();
  const sc = getScorecard();
  const h = headline(sc);
  const all = sc.validation?.splits["all"];
  const top10 = s.stars.slice(0, 10);
  const stillGoing = s.lastWeek.filter((c) => c.now.stillGoing).length;
  const maxRate = Math.max(...(all?.byScore.map((r) => r.rate) ?? [1]));
  const period = s.windowHours > 48 ? "in the last two days" : "yesterday";
  const stamp = getAttestations().find((a) => a.hash === editionHash(s));
  const shareText = `${s.stars.length} of ${s.scanned} new Solana tokens showed all four survivor traits ${period}. Past tokens like these kept trading ${times(h.allLift)} as often as average.`;

  return (
    <>
      <section className="hero report-hero">
        <p className="dateline">Daily report for {day(s.asOf)}</p>
        <h1>
          {s.stars.length} of {s.scanned.toLocaleString()} new Solana tokens showed every survivor trait {period}.
        </h1>
        <p>
          Each day hundreds of tokens graduate from pump.fun, and most stop trading within days. We check every token's
          first 24 hours for four traits that past survivors shared.
        </p>
        <p className="stamp">
          {stamp ? (
            <>
              <span className="stamp-dot" aria-hidden="true" />
              Today's picks are stamped on Solana, so they can't be changed later.{" "}
              <a href={explorerTx(stamp.signature, stamp.cluster)} target="_blank" rel="noreferrer">
                View the stamp
              </a>
            </>
          ) : (
            <>Today's picks haven't been stamped on Solana yet.</>
          )}
        </p>
      </section>

      <section className="section" aria-labelledby="funnel-h">
        <h2 id="funnel-h" className="sr-only">
          How {period}'s tokens scored
        </h2>
        <ol className="funnel">
          {s.funnel.map((n, k) => (
            <li key={k} className={k === s.funnel.length - 1 ? "last" : undefined}>
              <span className="funnel-bar" style={{ width: `${Math.max(3, (n / s.funnel[0]) * 100)}%` }} />
              <span className="funnel-text">
                <strong>{n.toLocaleString()}</strong> {FUNNEL_LABELS[k]}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {all && (
        <section className="section proof" aria-labelledby="proof-h">
          <div>
            <h2 id="proof-h">Why these four traits matter</h2>
            <p className="lede">
              Out of {all.n.toLocaleString()} past graduates, here is the share still being traded on day {h.horizon},
              by how many traits they showed on day one. Tokens with all four kept trading{" "}
              <strong>{times(h.allLift)} as often</strong> as the average graduate.{" "}
              <Link href="/scorecard">See the full scorecard</Link>
            </p>
          </div>
          <figure className="chart" aria-label={`Share of tokens still trading on day ${h.horizon}, by number of traits`}>
            <div className="plot">
              {all.byScore.map((r) => (
                <div key={r.score} className={`col${r.score === 4 ? " top" : ""}`} style={{ height: `${Math.max(1.5, (r.rate / maxRate) * 100)}%` }}>
                  <span className="col-val">{pct(r.rate)}</span>
                </div>
              ))}
              <span className="avg-line" style={{ bottom: `${(all.baseRate / maxRate) * 100}%` }} />
            </div>
            <div className="plot-labels" aria-hidden="true">
              {all.byScore.map((r) => (
                <span key={r.score}>
                  {r.score} {r.score === 1 ? "trait" : "traits"}
                </span>
              ))}
            </div>
            <figcaption className="legend">
              <span className="legend-line" aria-hidden="true" /> Average graduate: {pct(all.baseRate)} still trading
            </figcaption>
          </figure>
        </section>
      )}

      <section className="section" aria-labelledby="top-h">
        <h2 id="top-h">{s.stars.length > 10 ? "The top 10" : `All ${s.stars.length}`}, ranked by day-one demand</h2>
        <ol className="ranked">
          {top10.map((c, i) => (
            <li key={c.token}>
              <Link href={`/token/${c.token}`}>
                <span className="rank">{i + 1}</span>
                <span className="ranked-main">
                  <span className="ranked-name">
                    {c.name} <span className="card-sub">${c.symbol} · {short(c.token)}</span>
                  </span>
                  <span className="ranked-why">{c.traits.map((t) => t.reason).join(". ")}.</span>
                </span>
                <span className="ranked-side">
                  <span className="num">{usd(c.now.volume24hUsd)} traded today</span>
                  <Status card={c} />
                </span>
              </Link>
            </li>
          ))}
        </ol>
        {s.stars.length > 10 && (
          <p className="note">
            <Link href="/stars">See all {s.stars.length}</Link>, plus {s.rising.length} tokens that were one trait away.
          </p>
        )}
      </section>

      {s.lastWeek.length > 0 && (
        <section className="section" aria-labelledby="week-h">
          <h2 id="week-h">Last week's stars, today</h2>
          <p className="lede">
            {stillGoing} of {s.lastWeek.length} tokens that earned all four traits five to eight days ago are still
            being traded.
          </p>
          <ul className="chips">
            {s.lastWeek.map((c) => (
              <li key={c.token}>
                <Link href={`/token/${c.token}`} className={`chip${c.now.stillGoing ? " going" : ""}`}>
                  <Constellation traits={c.traits} size={28} />
                  {c.name}
                  <span className="chip-state">{c.now.stillGoing ? "trading" : "faded"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="section share" aria-labelledby="share-h">
        <h2 id="share-h">Share today's report</h2>
        <div className="share-row">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/report-card.png" alt="Today's report card" width={600} height={315} className="share-img" />
          <div className="actions" style={{ flexDirection: "column", alignItems: "flex-start" }}>
            <a
              className="btn"
              href={`https://x.com/intent/post?text=${encodeURIComponent(shareText)}`}
              target="_blank"
              rel="noreferrer"
            >
              Post on X
            </a>
            <a className="btn ghost" href="/report-card.png" download="rising-stars-report.png">
              Download the card
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
