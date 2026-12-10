import Link from "next/link";
import Constellation from "./Constellation";
import { type Card, ago, usd } from "./lib/data";

export function Avatar({ card, size }: { card: Card; size?: number }) {
  return card.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="avatar" src={card.image} alt="" width={size} height={size} loading="lazy" />
  ) : (
    <span className="avatar" aria-hidden="true" />
  );
}

export function Status({ card }: { card: Card }) {
  return card.now.stillGoing ? (
    <span className="status going">Still trading</span>
  ) : (
    <span className="status faded">Faded</span>
  );
}

export default function StarCard({ card, asOf }: { card: Card; asOf: string }) {
  return (
    <Link href={`/token/${card.token}`} className="card">
      <div className="card-top">
        <Avatar card={card} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="card-name">{card.name}</div>
          <div className="card-sub">
            ${card.symbol} · graduated {ago(card.graduatedAt, asOf)}
          </div>
        </div>
        <Constellation traits={card.traits} size={64} />
      </div>
      <ul className="reasons">
        {card.traits.map((t) => (
          <li key={t.id}>{t.reason}</li>
        ))}
      </ul>
      <div className="card-foot">
        <span>{usd(card.now.volume24hUsd)} traded in the last 24h</span>
        <Status card={card} />
      </div>
    </Link>
  );
}
