"use client";

// The test kit's d1 (lib/xp.ts, 15-29 Dec 2026; owner, 2026-12-14: "be bold … new formats, new concepts"): the daily Price Duel
// (lib/daily.ts, /<region>/daily) has been on the site since 3 Nov behind one menu link. This card puts today's first pair in front
// of people, on the home page and the product page: two product photos, "which costs more?", one tap to play. It is a plain link to
// /<region>/daily (no answer is taken here, nothing stored). The page carries the next few days' first pairs; the browser shows
// today's (UTC), as the game page does, so the CDN's day-old copy still shows the right pair.
import Link from "next/link";
import { useEffect, useState } from "react";
import { track } from "@vercel/analytics";
import { dayKey, type DuelTeaserPair } from "@/lib/daily";
import { thumb } from "@/lib/images";

export function DuelTeaser({ region, pairs, from, className = "" }: { region: string; pairs: DuelTeaserPair[]; from: "home" | "product"; className?: string }) {
  const [today, setToday] = useState<DuelTeaserPair | null>(pairs[0] ?? null);
  useEffect(() => {
    const d = dayKey(new Date());
    setToday(pairs.find((p) => p.day === d) ?? pairs[0] ?? null);
  }, [pairs]);
  if (!today) return null;
  const go = () => {
    try {
      track("duel_entry", { from });
    } catch {
      /* analytics never gets in the way */
    }
  };
  const side = (x: DuelTeaserPair["a"]) => (
    <span className="flex min-w-0 flex-1 flex-col items-center gap-1">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={thumb(x.image, 200) ?? x.image} alt={x.name} loading="lazy" className="aspect-square w-full max-w-[96px] rounded-lg bg-white object-contain" />
      <span className="line-clamp-2 text-center text-[11px] font-semibold leading-tight text-muted">{x.name}</span>
    </span>
  );
  return (
    <Link href={`/${region}/daily`} prefetch={false} onClick={go} className={`card group block p-4 transition hover:border-brand sm:p-5 ${className}`} data-duel-teaser={from}>
      <span className="flex items-center justify-between gap-3">
        <span className="min-w-0">
          <span className="block text-xs font-bold uppercase tracking-wide text-brand">Price Duel #{today.n} · today</span>
          <span className="mt-0.5 block font-display text-lg font-bold leading-tight">Which one costs more?</span>
          <span className="mt-0.5 block text-sm text-muted">10 quick rounds, real prices. Same puzzle for everyone. Can you get 10/10?</span>
        </span>
      </span>
      <span className="mt-3 flex items-center gap-3">
        {side(today.a)}
        <span className="shrink-0 rounded-full bg-brand px-2.5 py-1 text-xs font-black text-brand-ink" aria-hidden="true">
          VS
        </span>
        {side(today.b)}
      </span>
      <span className="btn-primary mt-4 flex min-h-11 w-full items-center justify-center">Play today&rsquo;s duel</span>
    </Link>
  );
}
