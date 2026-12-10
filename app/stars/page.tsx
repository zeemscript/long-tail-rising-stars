import Link from "next/link";
import StarCard, { Avatar, Status } from "../StarCard";
import Constellation from "../Constellation";
import { getStars, usd, when } from "../lib/data";

export const metadata = { title: "All of today's stars · Rising Stars" };

export default function AllStars() {
  const s = getStars();
  return (
    <>
      <section className="hero" style={{ paddingBottom: 8 }}>
        <h1>All {s.stars.length} of today's rising stars</h1>
        <p>
          Every token that showed all four survivor traits on its first day, out of {s.scanned.toLocaleString()} that
          finished day one. Updated {when(s.asOf)}.
        </p>
      </section>
      <section className="section">
        <div className="grid">
          {s.stars.map((c) => (
            <StarCard key={c.token} card={c} asOf={s.asOf} />
          ))}
        </div>
      </section>
      <section className="section" aria-labelledby="close-h">
        <h2 id="close-h">One trait away</h2>
        <p className="lede">These showed three of the four traits.</p>
        <div className="rows">
          {s.rising.map((c) => (
            <Link key={c.token} href={`/token/${c.token}`} className="row">
              <Avatar card={c} size={36} />
              <span>
                <strong>{c.name}</strong> <span className="card-sub">${c.symbol}</span>
              </span>
              <span className="num hide-sm">{usd(c.day1.volumeUsd)} on day one</span>
              <span style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <Constellation traits={c.traits} size={52} />
                <span className="hide-sm">
                  <Status card={c} />
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
