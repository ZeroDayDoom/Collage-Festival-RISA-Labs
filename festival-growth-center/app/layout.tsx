import type { Metadata } from "next";
import { Anton, Space_Grotesk } from "next/font/google";
import "./globals.css";
import Link from "next/link";
import ChatWidget from "@/components/ChatWidget";

const display = Anton({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
});

const grotesk = Space_Grotesk({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CampusFest Mumbai 2026 — Festival Growth Center",
  description: "Backstage command center: growth analytics, campaign & crew management, AI growth analyst",
};

function Ticker() {
  const items = [
    "✦ EARLY BIRD PASSES LIVE",
    "✦ 100 COLLEGES · 6 OWNERS · 1 MISSION",
    "✦ STRETCH GOAL: 2,765 ATTENDEES",
    "✦ THE RECONFIRMATION ENGINE SHIPS MAR 20",
    "✦ PARTNERSHIPS WAVE 2 RELEASED AT 40 COLLEGES",
    "✦ ₹3.0L BUDGET · ZERO WASTED RUPEES",
    "✦ NEXT GATES: APR 10–11 · POWAI, MUMBAI",
  ];
  const line = items.join("   ");
  return (
    <div className="ticker-wrap border-b border-[var(--line)] bg-[rgba(139,92,246,0.08)] py-1.5 text-[10px] font-bold tracking-[0.22em] text-[var(--ink-dim)]">
      <div className="ticker">
        {line}&nbsp;&nbsp;&nbsp;{line}
      </div>
    </div>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`h-full antialiased ${display.variable} ${grotesk.variable}`}>
      <body className="min-h-full flex flex-col" style={{ fontFamily: "var(--font-body), sans-serif" }}>
        <div className="bg-gradient-to-r from-violet-700 via-fuchsia-600 to-amber-500 text-center text-[10.5px] font-bold tracking-[0.18em] uppercase py-1.5 text-white">
          Pre-registration live · Next edition Apr 10–11 · Powai, Mumbai · Growth team HQ
        </div>
        <header className="sticky top-0 z-40 backdrop-blur-md bg-[rgba(10,5,20,0.78)] border-b border-[var(--line)]">
          <div className="max-w-7xl mx-auto px-4 h-16 flex items-center gap-7">
            <Link href="/" className="flex items-center gap-3 group">
              <span className="text-2xl leading-none">🎪</span>
              <span className="font-display text-xl tracking-wide text-[var(--ink)] group-hover:text-aurora transition-colors">
                CampusFest <span className="text-aurora">Growth Center</span>
              </span>
            </Link>
            <nav className="flex gap-1.5">
              <Link className="nav-link nav-active" href="/">Dashboard</Link>
              <Link className="nav-link" href="/campaigns">Campaigns</Link>
              <Link className="nav-link" href="/tasks">Crew Tasks</Link>
            </nav>
            <div className="ml-auto hidden md:flex items-center gap-2">
              <span className="pill pill-live"><span className="dot" /> Growth ops live</span>
            </div>
          </div>
        </header>
        <Ticker />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">{children}</main>
        <footer className="border-t border-[var(--line)] py-4 text-center text-[10px] tracking-[0.18em] uppercase text-[var(--ink-dim)]">
          ✦ CampusFest Mumbai 2026 · Growth Command Center · Built by Ankit Rewar (23B2176) ✦
        </footer>
        <ChatWidget />
      </body>
    </html>
  );
}
