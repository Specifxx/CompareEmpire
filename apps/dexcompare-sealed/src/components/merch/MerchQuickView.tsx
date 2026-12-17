"use client";
// A merch tile's quick view: the item's eBay row (or search), its Amazon link (never Amazon's price: that is the item page's alone)
// and, for a card accessory, TCGplayer's supplies search. The rows arrive with the page (no fetch), so opening it costs nothing.
import { useEffect, useRef, useState } from "react";
import { AFFILIATE_NOTE_SHORT } from "@/lib/affiliate";
import type { Region } from "@/lib/regions";
import { MerchPriceRows } from "./MerchPriceRows";
import type { MerchRow } from "./merch-rows";

export function MerchQuickView({ name, blurb, href, rows, region, product, checked }: { name: string; blurb: string; href: string; rows: MerchRow[]; region: Region; product: string; checked?: string | null }) {
  const [open, setOpen] = useState(false);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn-ghost mt-2 w-full py-1.5 text-sm">
        Quick view
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={name} onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="card max-h-[90vh] w-full max-w-lg overflow-y-auto p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-bold leading-snug">{name}</h2>
              <button ref={close} type="button" onClick={() => setOpen(false)} className="btn-ghost min-h-10 px-3" aria-label="Close">
                ✕
              </button>
            </div>
            <p className="mt-1 text-sm text-muted">{blurb}</p>
            <div className="mt-4">
              <MerchPriceRows rows={rows} region={region} product={product} checked={checked} />
            </div>
            <p className="mt-2 text-xs text-faint">{AFFILIATE_NOTE_SHORT}</p>
            <a href={href} className="btn-primary mt-4 flex w-full py-2">
              See all prices
            </a>
          </div>
        </div>
      )}
    </>
  );
}
