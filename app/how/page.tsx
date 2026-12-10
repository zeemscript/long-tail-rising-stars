import Link from "next/link";

export const metadata = { title: "How it works · Rising Stars" };

export default function How() {
  return (
    <section className="hero" style={{ maxWidth: 760 }}>
      <h1>How it works</h1>
      <p>
        When a pump.fun token sells out its launch curve, it graduates to a PumpSwap pool. Thousands do this every week,
        and most stop trading within days. We wanted to know what the survivors had in common on their very first day.
      </p>
      <h2 style={{ fontFamily: "var(--display)", fontSize: 24, marginTop: 36 }}>The four traits</h2>
      <ul className="trait-list" style={{ marginTop: 12 }}>
        <li className="on"><span className="mark">★</span><span><strong>Steady trading</strong>Traded in at least 10 of its first 24 hours.</span></li>
        <li className="on"><span className="mark">★</span><span><strong>Held its ground</strong>At the end of day one, still worth at least a quarter of its day-one peak.</span></li>
        <li className="on"><span className="mark">★</span><span><strong>Growing community</strong>More holders at the end of day one than at the start.</span></li>
        <li className="on"><span className="mark">★</span><span><strong>Real demand</strong>At least $100,000 traded on day one.</span></li>
      </ul>
      <h2 style={{ fontFamily: "var(--display)", fontSize: 24, marginTop: 36 }}>Where the data comes from</h2>
      <p>
        Everything comes from the CoinGecko API: new PumpSwap pools from the onchain megafilter, hourly price and volume
        candles for each pool, holder counts over time, and token details such as the developer wallet and whether
        minting or freezing is switched off.
      </p>
      <h2 style={{ fontFamily: "var(--display)", fontSize: 24, marginTop: 36 }}>How we keep it honest</h2>
      <p>
        We chose the four traits using older launch days, then checked them on newer days the score had never seen. Both
        are on the <Link href="/scorecard">scorecard</Link>, along with every past rising star and whether it kept
        trading. Survival here means a token was still being traded. It says nothing about whether its price went up,
        and nothing here is financial advice.
      </p>
    </section>
  );
}
