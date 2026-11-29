import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";
import ChatWidget from "@/components/ChatWidget";

export const metadata: Metadata = {
  title: "Festival Growth Center — CampusFest Mumbai 2026",
  description: "Growth command center: analytics, campaign & task management, AI growth copilot",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-950 text-slate-100">
        <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-6">
            <Link href="/" className="font-semibold tracking-tight">
              🎪 Festival <span className="text-indigo-400">Growth Center</span>
            </Link>
            <nav className="flex gap-1 text-sm">
              <Link className="px-3 py-1.5 rounded-md hover:bg-slate-800 transition" href="/">Dashboard</Link>
              <Link className="px-3 py-1.5 rounded-md hover:bg-slate-800 transition" href="/campaigns">Campaigns</Link>
              <Link className="px-3 py-1.5 rounded-md hover:bg-slate-800 transition" href="/tasks">Tasks</Link>
            </nav>
            <div className="ml-auto text-xs text-slate-400 hidden sm:block">
              CampusFest Mumbai 2026 · Challenge A · Attendee Growth
            </div>
          </div>
        </header>
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">{children}</main>
        <ChatWidget />
      </body>
    </html>
  );
}
