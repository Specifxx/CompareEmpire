"use client";

import Link from "next/link";
import { usePremium } from "./usePremium";
import { trackPremium } from "@/lib/premium-member";

/**
 * One inline Premium line under a set's price table (Bill, 2026-11-30): the one benefit that fits the page, never a popup, never over
 * the prices, nothing for a member or while the browser has not yet looked. The core comparison (cheapest price, history, stock)
 * stays free; this only points at the watch list and restock alerts. The click is a GA4 event beside the other Premium funnel events.
 */
export function SetPremiumTip({ setName, setSlug, region, products }: { setName: string; setSlug: string; region: string; products: number }) {
  const v = usePremium();
  if (v.status === "loading" || v.status === "member") return null;
  return (
    <aside aria-label="Premium" className="note mt-8 flex flex-wrap items-center justify-between gap-3 px-5 py-4">
      <p className="min-w-0 text-sm text-muted">
        <span className="font-semibold text-ink">Watch all {products} {setName} {products === 1 ? "product" : "products"} in one list.</span> Premium emails you when a sold-out one is in stock again.
        The prices above stay free.
      </p>
      <Link
        href="/premium"
        prefetch={false}
        onClick={() => trackPremium("premium_set_tip_click", { set: setSlug, region, surface: "tip:set" })}
        className="btn-ghost min-h-11 shrink-0"
      >
        See Premium
      </Link>
    </aside>
  );
}
