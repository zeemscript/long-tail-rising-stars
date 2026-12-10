import type { Metadata } from "next";
import Link from "next/link";
import localFont from "next/font/local";
import "./globals.css";

// Fonts are bundled (SIL Open Font License) so the build needs no network.
const unbounded = localFont({ src: "./fonts/unbounded.woff2", weight: "200 900", variable: "--font-unbounded", display: "swap" });
const figtree = localFont({ src: "./fonts/figtree.woff2", weight: "300 900", variable: "--font-figtree", display: "swap" });

export const metadata: Metadata = {
  title: "Long Tail Rising Stars",
  description:
    "A daily report on which new Solana tokens had a first day like past survivors, with the reasons in plain English. Data by CoinGecko API.",
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  openGraph: { images: ["/report-card.png"] },
  twitter: { card: "summary_large_image", images: ["/report-card.png"] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${unbounded.variable} ${figtree.variable}`}>
      <body>
        <div className="wrap">
          <header className="site-head">
            <Link href="/" className="brand">
              <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
                <path d="M13 1l3.2 8.1L25 9.6l-6.8 5.6 2.3 8.6L13 19l-7.5 4.8 2.3-8.6L1 9.6l8.8-.5z" fill="var(--gold)" stroke="var(--gold-deep)" />
              </svg>
              Rising Stars
            </Link>
            <nav className="nav" aria-label="Main">
              <Link href="/">Report</Link>
              <Link href="/stars">All stars</Link>
              <Link href="/scorecard">Scorecard</Link>
              <Link href="/how">How it works</Link>
            </nav>
          </header>
          <main>{children}</main>
          <footer className="site-foot">
            <span className="attribution">
              Data by{" "}
              <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">
                CoinGecko API
              </a>
            </span>
            <span>
              Rising Stars shows how a token's first day compares with past survivors. Survival means it was still being
              traded, not that its price went up. Nothing here is financial advice.
            </span>
          </footer>
        </div>
      </body>
    </html>
  );
}
