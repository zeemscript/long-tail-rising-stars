// The shareable daily report card (1200x630 PNG), also used as the page's social preview image.
import { ImageResponse } from "next/og";
import { getStars, getScorecard, headline, pct, times, day } from "../lib/data";

export const dynamic = "force-static";

const INK = "#14213d";
const GOLD = "#f2a900";
const GOLD_DEEP = "#b97f00";
const SKY = "#dfeaf6";

export function GET() {
  const s = getStars();
  const h = headline(getScorecard());
  const top3 = s.stars.slice(0, 3);
  const period = s.windowHours > 48 ? "in the last two days" : "yesterday";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "56px 64px",
          background: `linear-gradient(180deg, #ffffff 0%, ${SKY} 55%, #ffe7d6 100%)`,
          color: INK,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 28, fontWeight: 700 }}>
          <svg width="40" height="40" viewBox="0 0 26 26">
            <path d="M13 1l3.2 8.1L25 9.6l-6.8 5.6 2.3 8.6L13 19l-7.5 4.8 2.3-8.6L1 9.6l8.8-.5z" fill={GOLD} stroke={GOLD_DEEP} />
          </svg>
          Rising Stars · {day(s.asOf)}
        </div>
        <div style={{ display: "flex", fontSize: 54, fontWeight: 800, lineHeight: 1.1, marginTop: 24, maxWidth: 1000 }}>
          {s.stars.length} of {s.scanned.toLocaleString()} new Solana tokens showed every survivor trait {period}.
        </div>
        <div style={{ display: "flex", marginTop: "auto", gap: 48, alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 88, fontWeight: 800, color: GOLD_DEEP, lineHeight: 1 }}>{times(h.allLift)}</span>
            <span style={{ fontSize: 24, maxWidth: 420, marginTop: 8 }}>
              Past tokens like these kept trading this many times as often as average ({pct(h.allRate)} vs{" "}
              {pct(h.baseRate)}).
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
            {top3.map((c, i) => (
              <div
                key={c.token}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  background: "rgba(255,255,255,0.8)",
                  borderRadius: 16,
                  padding: "12px 18px",
                  fontSize: 28,
                }}
              >
                <span style={{ color: GOLD_DEEP, fontWeight: 800 }}>{i + 1}</span>
                <span style={{ fontWeight: 700 }}>{c.name.slice(0, 22)}</span>
                <span style={{ color: "#4a5874", fontSize: 22 }}>${c.symbol.slice(0, 10)}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 20, color: "#4a5874", marginTop: 24 }}>
          Data by CoinGecko API · Survival means still traded, not a price prediction.
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
