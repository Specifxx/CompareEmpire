"use client";
// The heavy set of the ad-intensity test (lib/ad-heavy.ts has the rules): the banner pair again at the top of a region page, the
// TCGplayer "Recommended for you" pop-up (the slide-in card was removed 2026-11-23). Browser only: nothing here is in the server HTML (the top
// banners hold their height there, as the bottom pair does). Labelled "Ad", rel sponsored, each under its own placement.
import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { track } from "@vercel/analytics";
import { REL_SPONSORED, TCGPLAYER_RETAILER, tcgplayerAffiliateUrl, tcgplayerSearchUrl, tilePlacement, type Placement } from "@/lib/affiliate";
import { AD_HEAVY, countView, heavyBlocked, heavyPhone, notePopup, popupDue, popupsShown } from "@/lib/ad-heavy";
import { claimPromptSlot, promptSlotHolder } from "@/lib/prompt-slot";
import { visitorBusy, watchTyping } from "@/lib/visitor-busy";
import type { TcgplayerTile } from "@/lib/data";
import { tcgAdPrice } from "@/lib/ad-price";
import { thumb } from "@/lib/images";
import type { Region } from "@/lib/regions";
import { InlineAds } from "../InlineAds";
import { useSoftRegion } from "../RegionSuggest";
import { OutboundLink } from "../OutboundLink";

const POPUP: Placement = "heavy-popup";

/** The TCGplayer "Recommended for you" pop-up (owner, 2026-12-06: "dexcompare still has the tcgplayer pop up ad"; pop-ups off on every
 *  site since 3 Dec, measured at about 1 click per 100 viewers). Off: the pop-up never mounts. The banner pair at the top stays. */
export const HEAVY_POPUP_ON = false;

function usd(region: Region, t: TcgplayerTile): string {
  return tcgAdPrice(t.priceCents, region, t.fx);
}

/** The banner pair at the TOP of a region page (above the page's own content), under its own placements. */
export function HeavyTopAds({ region, tiles }: { region: Region; tiles: TcgplayerTile[] }) {
  const path = usePathname() || "";
  if (!AD_HEAVY) return null;
  return (
    <div className="page hidden md:block" data-heavy-top>
      <InlineAds key={`top|${region}|${path}`} region={region} tiles={tiles.slice(6).concat(tiles.slice(0, 6))} className="mb-6 mt-4" ebayPlacement="heavy-top-ebay" tcgPlacement="heavy-top-tcg" />
    </div>
  );
}

function Pick({ t, region, placement, big = false }: { t: TcgplayerTile; region: Region; placement: Placement; big?: boolean }) {
  return (
    <OutboundLink
      href={tcgplayerAffiliateUrl(t.url, region, tilePlacement(placement, t))}
      rel={REL_SPONSORED}
      retailer={TCGPLAYER_RETAILER}
      placement={tilePlacement(placement, t)}
      title={`${t.name} · ${usd(region, t)}`}
      className={`group flex flex-col rounded-xl border border-line bg-surface p-2 transition-colors hover:border-[#1f6fe5] ${big ? "" : "w-[112px] shrink-0"}`}
    >
      <span className="plate relative block aspect-square w-full overflow-hidden rounded-lg">
        <img src={thumb(t.imageUrl, 400) ?? t.imageUrl} alt={t.name} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-contain p-1" />
      </span>
      <span className="mt-1.5 line-clamp-2 h-8 text-[11px] font-semibold leading-4">{t.name}</span>
      <span className="tabular mt-1 text-sm font-bold">{usd(region, t)}</span>
      <span className="btn-soft mt-1.5 justify-center px-2 py-1 text-[11px]">View deal</span>
    </OutboundLink>
  );
}

/** The pop-up, mounted once in the region layout (the slide-in card was removed 2026-11-23). */
export function HeavyPopups({ region, tiles }: { region: Region; tiles: TcgplayerTile[] }) {
  const path = usePathname() || "";
  const [popup, setPopup] = useState(false);
  const picks = tiles.filter((t) => t.imageUrl).slice(0, 6);

  useEffect(() => {
    watchTyping();
    if (!HEAVY_POPUP_ON || !AD_HEAVY || picks.length < 3 || heavyBlocked() || heavyPhone()) return;
    const view = countView();
    if (!popupDue(view, popupsShown()) || promptSlotHolder()) return;
    // A beat after the page draws, so the visitor sees where they are first. Never over a visitor who is typing or has a field
    // focused (owner, 2026-11-23): this page is skipped and a later one may try again.
    const t1 = window.setTimeout(() => {
      // Another open dialog (the quick view, an open cart) goes first. The cart drawer stays in the page while closed, hidden and inert.
      const open = [...document.querySelectorAll('[role="dialog"][aria-modal="true"]')].some((d) => !d.closest('[aria-hidden="true"], [inert]'));
      if (open || visitorBusy() || !claimPromptSlot("heavy-popup")) return;
      notePopup();
      setPopup(true);
      track("heavy_ad", { kind: "popup", view });
    }, 2500);
    return () => window.clearTimeout(t1);
    // One count per page: the path is the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  const close = useCallback(() => setPopup(false), []);
  useEffect(() => {
    if (!popup) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", key);
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener("keydown", key);
    };
  }, [popup, close]);

  if (!AD_HEAVY || !HEAVY_POPUP_ON) return null;
  return (
    <>
      {popup && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Recommended for you" data-heavy-popup>
          <button type="button" aria-label="Close" tabIndex={-1} className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" onClick={close} />
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-line bg-surface p-4 shadow-lift sm:rounded-2xl sm:p-5">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2">
                  <span className="ad-pill">Ad</span>
                  <span className="text-lg font-black leading-none tracking-tight" aria-label="TCGplayer">
                    TCG<span className="text-[#1f6fe5]">player</span>
                  </span>
                </p>
                <h2 className="mt-1.5 font-display text-xl font-bold leading-tight text-ink">Recommended for you</h2>
                <p className="mt-0.5 text-sm text-muted">Sealed Pokémon in stock on TCGplayer today{region === "us" ? "" : " · prices ≈ converted from US$"}.</p>
              </div>
              <button type="button" onClick={close} autoFocus aria-label="Close" className="-mr-1 -mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted hover:bg-raised hover:text-ink">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {picks.map((t) => (
                <Pick key={t.slug} t={t} region={region} placement={POPUP} big />
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <OutboundLink href={tcgplayerSearchUrl("", region, POPUP)} rel={REL_SPONSORED} retailer={TCGPLAYER_RETAILER} placement={POPUP} className="btn-soft px-4 py-2 text-sm">
                Shop all on TCGplayer →
              </OutboundLink>
              <button type="button" onClick={close} className="text-sm font-semibold text-muted underline-offset-2 hover:text-ink hover:underline">
                No thanks, continue to the site
              </button>
            </div>
            <p className="mt-3 text-[11px] leading-tight text-muted">Paid link: DexCompare may earn a commission from TCGplayer purchases, at no cost to you.</p>
          </div>
        </div>
      )}
    </>
  );
}

/** The pop-up on the pages with no region of their own (the landing page, the account pages…), in the visitor's suggested region. */
export function SoftHeavyPopups({ tiles }: { tiles: TcgplayerTile[] }) {
  const region = useSoftRegion();
  return <HeavyPopups key={region} region={region} tiles={tiles} />;
}
