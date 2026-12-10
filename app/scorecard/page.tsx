import Link from "next/link";
import { getScorecard, getAttestations, explorerTx, pct } from "../lib/data";
import { Status } from "../StarCard";

export const metadata = { title: "Scorecard · Rising Stars" };

function Bars({ rows, base }: { rows: { score: number; n: number; rate: number }[]; base: number }) {
  const max = Math.max(...rows.map((r) => r.rate), base);
  return (
    <div className="bars">
      {rows.map((r) => (
        <div key={r.score} className={`bar${r.score === 4 ? " top" : ""}`}>
          <span>
            {r.score} of 4 <span className="card-sub">({r.n})</span>
          </span>
          <span className="track" aria-hidden="true">
            <span className="fill" style={{ display: "block", width: `${(r.rate / max) * 100}%` }} />
          </span>
          <span className="val">{pct(r.rate)}</span>
        </div>
      ))}
      <div className="bar">
        <span>Average</span>
        <span className="track" aria-hidden="true">
          <span className="fill" style={{ display: "block", width: `${(base / max) * 100}%`, background: "var(--coral)" }} />
        </span>
        <span className="val">{pct(base)}</span>
      </div>
    </div>
  );
}

export default function Scorecard() {
  const sc = getScorecard();
  const v = sc.validation;
  const test = v?.splits["test (newer days)"];
  const train = v?.splits["train (older days)"];
  const day3 = sc.picks.filter((p) => p.outcome?.day3 != null);
  const alive3 = day3.filter((p) => p.outcome?.day3).length;

  return (
    <>
      <section className="hero">
        <h1>How past picks did</h1>
        <p>
          A score is only worth something if it holds up. This page shows how many tokens were still being traded on
          day {v?.horizonDays ?? 3}, grouped by how many traits they showed on day one.
        </p>
      </section>

      {test && train && (
        <div className="two">
          <section className="panel">
            <h2>Days the score has never seen</h2>
            <p className="note">
              Launches after {v!.trainEnd}. The four traits were chosen before looking at these days. {test.n} tokens.
            </p>
            <Bars rows={test.byScore} base={test.baseRate} />
          </section>
          <section className="panel">
            <h2>Days used to choose the traits</h2>
            <p className="note">Launches up to {v!.trainEnd}. {train.n} tokens.</p>
            <Bars rows={train.byScore} base={train.baseRate} />
          </section>
        </div>
      )}

      <section className="section">
        <h2>Stamped on Solana</h2>
        <p className="lede">
          Each daily edition's picks are hashed and written to Solana (devnet) when they are published, so nobody can
          change them after seeing how the tokens did. Run <code>npm run verify</code> to check today's edition yourself.
        </p>
        <ul className="chips">
          {getAttestations()
            .slice()
            .reverse()
            .map((a) => (
              <li key={a.signature}>
                <a className="chip going" href={explorerTx(a.signature, a.cluster)} target="_blank" rel="noreferrer">
                  Edition {a.edition}
                  <span className="chip-state">sha256 {a.hash.slice(0, 10)}…</span>
                </a>
              </li>
            ))}
        </ul>
      </section>

      <section className="section">
        <h2>Every past rising star</h2>
        <p className="lede">
          {alive3} of {day3.length} were still trading on day 3. "Still trading" means at least $1,000 changed hands that
          day.
        </p>
        <div style={{ overflowX: "auto" }}>
          <table className="picks">
            <thead>
              <tr>
                <th>Token</th>
                <th>Graduated</th>
                <th>Trading on day 3</th>
                <th>Trading on day 5</th>
                <th>Now</th>
              </tr>
            </thead>
            <tbody>
              {sc.picks.map((p) => (
                <tr key={p.token}>
                  <td>
                    <Link href={`/token/${p.token}`}>{p.name}</Link>
                  </td>
                  <td>{p.graduatedAt.slice(0, 10)}</td>
                  <td>{p.outcome?.day3 == null ? "Too early" : p.outcome.day3 ? "Yes" : "No"}</td>
                  <td>{p.outcome?.day5 == null ? "Too early" : p.outcome.day5 ? "Yes" : "No"}</td>
                  <td>
                    <Status card={p} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
