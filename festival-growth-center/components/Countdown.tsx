"use client";

import { useEffect, useState } from "react";

/** Countdown to the next festival gates: Apr 10, 2027, 10:00 IST */
export default function Countdown() {
  const target = new Date("2027-04-10T10:00:00+05:30").getTime();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const diff = now === null ? null : Math.max(0, target - now);
  const d = diff === null ? "--" : Math.floor(diff / 86400000);
  const h = diff === null ? "--" : Math.floor((diff % 86400000) / 3600000);
  const m = diff === null ? "--" : Math.floor((diff % 3600000) / 60000);
  const s = diff === null ? "--" : Math.floor((diff % 60000) / 1000);

  const cells: [string, string][] = [
    [String(d).padStart(2, "0"), "days"],
    [String(h).padStart(2, "0"), "hrs"],
    [String(m).padStart(2, "0"), "min"],
    [String(s).padStart(2, "0"), "sec"],
  ];

  return (
    <div className="flex items-center gap-2">
      {cells.map(([v, label]) => (
        <div key={label} className="rounded-lg border border-[var(--line)] bg-[rgba(10,5,20,0.6)] px-2.5 py-1.5 text-center min-w-[46px]">
          <div className="font-display text-lg text-[var(--ink)]">{v}</div>
          <div className="text-[8.5px] tracking-[0.2em] uppercase text-[var(--ink-dim)]">{label}</div>
        </div>
      ))}
    </div>
  );
}
