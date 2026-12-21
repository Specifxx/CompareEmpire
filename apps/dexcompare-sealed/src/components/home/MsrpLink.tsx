"use client";

import Link from "next/link";
import { useSoftRegion } from "../RegionSuggest";

/**
 * The landing hero's one line to /us/in-stock-at-msrp (owner, 2026-12-19; lib/near-retail.ts). The page is US only (MSRP is TPCi's
 * US list price), so the line shows only while the visitor's region is the US: the server HTML has it (the US is the default), and
 * a visitor suggested or picking another region loses it, as the hero's other links move to that region. A same-height line, so
 * nothing below it shifts by more than one short row. The path is written out: lib/near-retail.ts is server code (it reads deals.ts).
 */
export function MsrpLink() {
  const region = useSoftRegion();
  if (region !== "us") return null;
  return (
    <p className="mt-4 text-center text-sm">
      <Link href="/us/in-stock-at-msrp" prefetch={false} className="font-semibold text-brand underline-offset-2 hover:underline">
        Pokémon in stock at MSRP today →
      </Link>
    </p>
  );
}
