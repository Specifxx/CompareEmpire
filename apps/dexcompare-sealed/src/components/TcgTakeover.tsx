"use client";
// The TCGplayer takeover (lib/takeover.ts has the rules and why): a full-screen "Picked for you" sheet of TCGplayer sealed products,
// on phone and desktop, whose ✕ unlocks after a 5-second countdown. Mounted once in the root layout; browser only, nothing in the
// server HTML, so it never shifts the page's own layout. Labelled Ad, every link rel sponsored and tagged `tcg-takeover`.
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { track } from "@vercel/analytics";
import { POPUP_UPSELL_TEXT, notePopupUpsellClick } from "@/lib/popup-upsell";
import { trackPremium } from "@/lib/premium-member";
import { REL_SPONSORED, TCGPLAYER_RETAILER, ebayRetailer, ebaySearchUrl, tcgplayerAffiliateUrl, tcgplayerSearchUrl, tilePlacement, type Placement } from "@/lib/affiliate";
import { isSingleSlug, remix } from "@/lib/ad-singles";
import type { TcgplayerTile } from "@/lib/data";
import { tcgAdPrice, tcgAdConverted } from "@/lib/ad-price";
import { thumb } from "@/lib/images";
import { isRegion, type Region } from "@/lib/regions";
import { claimPromptSlot } from "@/lib/prompt-slot";
import { visitorBusy, watchTyping } from "@/lib/visitor-busy";
import {
  CLOSE_LOCK_S,
  OPEN_AFTER_MS,
  REOPENS_PER_PAGE,
  REOPEN_AFTER_MS,
  SHOW,
  takeoverArm,
  takeoverHeldOut,
  takeoverSettings,
  type TakeoverArm,
  MAX_PER_VISIT,
  closeBucket,
  countTakeoverView,
  noteTakeover,
  noteView,
  rankPool,
  readProfile,
  takeoverDue,
  takeoverLive,
  takeoversShown,
  writeProfile,
} from "@/lib/takeover";
import { OutboundLink } from "./OutboundLink";
import { useSoftRegion } from "./RegionSuggest";
import { NoPopupsForPremium } from "@/components/premium/NoPopupsForPremium";
import { DealsBubble } from "./DealsBubble";
import { PB1, bubbleDue, bubblePathAllowed, bubbleStore, countBubbleView, db1Id, db1Live, isPhoneWidth, pb1Live, type BubbleStore } from "@/lib/deals-bubble";
import { xpArm, xpSeen } from "@/lib/xp";

/** Since 15 Dec 2026 the sheet can be eBay's (lib/takeover.ts TAKEOVER_STORE): same products, each a tagged eBay search. From 16 Dec
 *  each browser keeps one arm (takeoverArm), drawn on the first page that opens it. */

let poolPromise: Promise<TcgplayerTile[]> | null = null;
/** /api/ad-tiles `pool` (CDN-cached six hours), read once per page load. */
function loadPool(): Promise<TcgplayerTile[]> {
  poolPromise ??= fetch("/api/ad-tiles")
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { pool?: TcgplayerTile[]; rail?: TcgplayerTile[] } | null) => (j?.pool?.length ? j.pool : j?.rail ?? []).filter((t) => t.imageUrl && t.url))
    .catch(() => []);
  return poolPromise;
}

function send(k: string, v: string): void {
  try {
    track("takeover", { k, v });
  } catch {
    /* analytics never gets in the way */
  }
}

function isPhone(): boolean {
  return typeof window !== "undefined" && window.innerWidth < 768;
}

function otherDialogOpen(): boolean {
  return [...document.querySelectorAll('[role="dialog"][aria-modal="true"], dialog[open]')].some(
    // Only a dialog the visitor can see: one kept in the page while closed (display none, off-screen drawer markup) must not hold
    // the takeover back for the whole visit (MTG Compare's twin never opened behind a hidden cart drawer, 2026-12-11).
    (d) => !d.hasAttribute("data-tcg-takeover") && !d.closest('[aria-hidden="true"], [inert]') && d.getClientRects().length > 0 && getComputedStyle(d).visibility !== "hidden",
  );
}

function TcgTakeoverShown() {
  const path = usePathname() || "/";
  const seg = path.split("/")[1] ?? "";
  const soft = useSoftRegion();
  const region: Region = isRegion(seg) ? seg : soft;
  const [tiles, setTiles] = useState<TcgplayerTile[] | null>(null);
  const [left, setLeft] = useState(CLOSE_LOCK_S);
  const openedAt = useRef(0);
  const clicked = useRef(false);
  const sheet = useRef<HTMLDivElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  /** The current page's opener, kept so a close can bring the sheet back once after REOPEN_AFTER_MS on the same page. */
  const again = useRef<(() => void) | null>(null);
  const reopenTimer = useRef(0);
  const reopens = useRef(0);
  const open = tiles !== null;
  const [arm, setArm] = useState<TakeoverArm>("tcgplayer");
  const armRef = useRef<TakeoverArm>("tcgplayer");
  const EBAY = arm === "ebay";
  const P: Placement = EBAY ? "ebay-takeover" : "tcg-takeover";
  const settings = takeoverSettings(arm);

  useEffect(() => {
    if (!takeoverLive(Date.now()) || document.documentElement.matches(".capacitor-native")) return;
    // The 10% holdout (lib/takeover.ts TAKEOVER_HOLDOUT): never opens; one "hold" event a visit so visits per arm can be counted.
    if (takeoverHeldOut()) {
      document.documentElement.dataset.tko = "hold";
      try {
        if (!sessionStorage.getItem("tko-hold-sent")) {
          sessionStorage.setItem("tko-hold-sent", "1");
          send("hold", isPhone() ? "phone" : "desktop");
        }
      } catch {
        /* storage refused */
      }
      return;
    }
    watchTyping();
    let dead = false;
    let timer = 0;
    again.current = null;
    reopens.current = 0;
    const arm = () => {
      if (dead) return;
      // The region boot script (lib/region-boot.ts) is about to move this visitor to their own region's page: that page is the
      // landing, not this one. Counting here spent view 1 on a page that never drew, and the visit's first takeover was lost.
      if (document.documentElement.getAttribute("data-geo") === "pending") {
        timer = window.setTimeout(arm, 100);
        return;
      }
      const view = countTakeoverView();
      void loadPool().then((pool) => {
        if (dead) return;
        // Every page view tailors the next pick, whether or not this one opens.
        const profile = noteView(readProfile(), path, pool);
        writeProfile(profile);
        if (pool.length < 2 || !takeoverDue(view, takeoversShown())) return;
        // The visitor's ranking, then one tile in three a single card again (owner, 2026-12-19; lib/ad-singles.ts): each kind keeps its
        // tailored order, so a card of the set they browse leads the cards.
        const { tiles: tailored, personal } = rankPool(pool, profile);
        const ranked = remix(tailored);
        const tryOpen = () => {
          if (dead) return;
          if (!takeoverLive(Date.now())) return;
          // Never in a tab nobody is looking at: the 5-second lock would run unseen and "shown" would count a view that never was.
          if (document.visibilityState !== "visible" || visitorBusy() || otherDialogOpen()) {
            timer = window.setTimeout(tryOpen, 1500);
            return;
          }
          noteTakeover();
          claimPromptSlot("tcg-takeover"); // other prompts stand down this visit; the takeover does not wait for them
          openedAt.current = Date.now();
          clicked.current = false;
          returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          const a = takeoverArm();
          armRef.current = a;
          setArm(a);
          setLeft(CLOSE_LOCK_S);
          setTiles(ranked.slice(0, SHOW));
          send("shown", `${isPhone() ? "phone" : "desktop"}:${personal ? "tailored" : "popular"}:v${Math.min(view, 9)}:${takeoverSettings(a)}`);
        };
        again.current = () => {
          if (dead || takeoversShown() >= MAX_PER_VISIT) return;
          tryOpen();
        };
        timer = window.setTimeout(tryOpen, OPEN_AFTER_MS);
      });
    };
    arm();
    return () => {
      dead = true;
      window.clearTimeout(timer);
      window.clearTimeout(reopenTimer.current);
      again.current = null;
    };
    // One count per page: the path is the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  // The countdown: the ✕ unlocks after CLOSE_LOCK_S seconds.
  useEffect(() => {
    if (!open || left <= 0) return;
    const t = window.setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [open, left]);

  const close = useCallback(
    (how: string) => {
      if (left > 0 && !clicked.current) return;
      send("close", `${how}:${closeBucket(Date.now() - openedAt.current)}:${takeoverSettings(armRef.current)}`);
      setTiles(null);
      // Still on this page REOPEN_AFTER_MS later: once more (owner, 2026-12-11 08:00: "show up more frequently").
      if (reopens.current < REOPENS_PER_PAGE && again.current) {
        reopens.current += 1;
        window.clearTimeout(reopenTimer.current);
        reopenTimer.current = window.setTimeout(() => again.current?.(), REOPEN_AFTER_MS);
      }
      const back = returnTo.current;
      if (back?.isConnected) back.focus({ preventScroll: true });
    },
    [left],
  );

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    // A modal dialog holds the keyboard: Tab stays inside it (the page behind is covered, so a focus that wandered there was
    // invisible and could follow a link under the sheet), and a screen reader hears the dialog because focus moved into it.
    const stops = () => [...(sheet.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? [])];
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close("esc");
      if (e.key !== "Tab") return;
      const f = stops();
      const at = f.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (at <= 0 ? f.length - 1 : at - 1) : at < 0 || at === f.length - 1 ? 0 : at + 1;
      e.preventDefault();
      (f[next] ?? sheet.current)?.focus();
    };
    // Left while it was up (closed the tab, switched app, went back): the bounce the takeover may cause.
    const hide = () => document.visibilityState === "hidden" && !clicked.current && send("leave", closeBucket(Date.now() - openedAt.current));
    window.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", hide);
    if (!sheet.current?.contains(document.activeElement)) sheet.current?.focus({ preventScroll: true });
    return () => {
      html.style.overflow = prev;
      window.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [open, close]);

  if (!tiles) return null;
  const locked = left > 0 && !clicked.current;
  /** `i` is the tile's index; -1 is the "Shop all" link under them (event value "all"). */
  const onPick = (i: number) => {
    clicked.current = true;
    setLeft(0);
    send("click", `${i < 0 ? "all" : i + 1}:${isPhone() ? "phone" : "desktop"}:${settings}`);
  };
  return (
    <div className="fixed inset-0 z-[80] flex items-stretch justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={EBAY ? "Picked for you on eBay (ad)" : "Picked for you on TCGplayer (ad)"} data-tcg-takeover>
      <div className="absolute inset-0 bg-black/50" aria-hidden onClick={() => close("backdrop")} />
      <div ref={sheet} tabIndex={-1} className="relative flex max-h-[100dvh] w-full max-w-5xl flex-col border-t-[6px] border-t-[#1f6fe5] overflow-y-auto bg-surface outline-none p-4 shadow-lift sm:max-h-[92vh] sm:rounded-2xl sm:border sm:border-line sm:p-6">
        {/* Sticky: the sheet scrolls on a phone, and the Ad label and the ✕ must never scroll out of reach (top = minus the padding). */}
        <div className="sticky -top-4 z-10 -mx-4 -mt-4 flex items-start gap-3 bg-surface px-4 pb-2 pt-4 sm:-top-6 sm:-mx-6 sm:-mt-6 sm:px-6 sm:pt-6">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2">
              <span className="ad-pill">Ad</span>
              {EBAY ? (
                <span className="text-lg font-black leading-none tracking-tight" aria-label="eBay">
                  <span className="text-[#e53238]">e</span>
                  <span className="text-[#0064d2]">b</span>
                  <span className="text-[#f5af02]">a</span>
                  <span className="text-[#86b817]">y</span>
                </span>
              ) : (
                <span className="text-lg font-black leading-none tracking-tight" aria-label="TCGplayer">
                  TCG<span className="text-[#1f6fe5]">player</span>
                </span>
              )}
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-black leading-tight text-ink sm:text-4xl">Picked for you</h2>
            <p className="mt-0.5 text-sm text-muted">
              {EBAY
                ? "Sealed Pokémon you might like, Buy It Now on eBay."
                : `Sealed Pokémon in stock on TCGplayer today${tcgAdConverted(region, tiles[0]?.fx) ? " · prices ≈ converted from US$" : ""}.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => close("x")}
            disabled={locked}
            aria-label={locked ? `Close in ${left} seconds` : "Close"}
            className="-mr-1 -mt-1 grid h-11 min-w-11 shrink-0 place-items-center rounded-full border border-line px-2 text-sm font-bold text-muted enabled:hover:bg-raised enabled:hover:text-ink disabled:cursor-wait"
          >
            {locked ? (
              <span className="tabular" aria-hidden>
                {left}
              </span>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            )}
          </button>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
          {tiles.map((t, i) => (
            <div key={t.slug} onClickCapture={() => onPick(i)} onAuxClickCapture={() => onPick(i)}>
              <OutboundLink
                href={EBAY ? ebaySearchUrl(t.name, region, P) : tcgplayerAffiliateUrl(t.url, region, tilePlacement(P, t))}
                rel={REL_SPONSORED}
                retailer={EBAY ? ebayRetailer(region) : TCGPLAYER_RETAILER}
                placement={EBAY ? P : tilePlacement(P, t)}
                item={{ product: t.slug, store: EBAY ? "ebay" : "tcgplayer", position: i + 1 }}
                title={EBAY ? `${t.name} on eBay` : `${t.name} · ${tcgAdPrice(t.priceCents, region, t.fx)}`}
                className="group flex h-full flex-col rounded-xl border border-line bg-surface p-2 transition-colors hover:border-[#1f6fe5]"
              >
                <span className="plate relative block aspect-square w-full overflow-hidden rounded-lg">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={thumb(t.imageUrl, 400) ?? t.imageUrl} alt={t.name} loading={i < 4 ? "eager" : "lazy"} decoding="async" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-contain p-1" />
                </span>
                <span className="mt-1.5 line-clamp-2 h-8 text-xs font-semibold leading-4">{t.name}</span>
                {/* eBay: no price of ours on eBay's tile (no eBay data here); eBay shows its own listings and prices. */}
                {EBAY ? null : <span className="tabular mt-1 text-lg font-black">{tcgAdPrice(t.priceCents, region, t.fx)}</span>}
                <span className={`${EBAY ? "btn-ad" : "btn-primary"} mt-1.5 justify-center px-2 py-2 text-sm font-bold`}>{EBAY ? "See deals on eBay" : "View on TCGplayer"}</span>
              </OutboundLink>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span onClickCapture={() => onPick(-1)} onAuxClickCapture={() => onPick(-1)}>
            <OutboundLink
              href={EBAY ? ebaySearchUrl("", region, P) : tcgplayerSearchUrl("", region, P)}
              rel={REL_SPONSORED}
              retailer={EBAY ? ebayRetailer(region) : TCGPLAYER_RETAILER}
              placement={P}
              className={`${EBAY ? "btn-ad" : "btn-primary"} px-5 py-2.5 text-base font-bold`}
            >
              {EBAY ? "Shop all sealed Pokémon on eBay →" : "Shop all sealed Pokémon on TCGplayer →"}
            </OutboundLink>
          </span>
          <button type="button" onClick={() => close("no-thanks")} disabled={locked} className="text-sm font-semibold text-muted underline-offset-2 enabled:hover:text-ink enabled:hover:underline disabled:cursor-wait">
            {locked ? `Continue to DexCompare in ${left}…` : "No thanks, continue to DexCompare"}
          </button>
        </div>
        {/* The Premium line (owner, 2026-12-17; lib/popup-upsell.ts): small, under the close control, a plain link to /premium. */}
        <p className="mt-3 text-xs leading-snug text-muted">
          <a
            href="/premium"
            data-popup-upsell
            onClick={() => {
              notePopupUpsellClick(arm);
              trackPremium("premium_cta", { surface: "popup-upsell" });
            }}
            className="font-semibold text-ink underline decoration-[#d4d4d8] underline-offset-2"
          >
            <span aria-hidden className="text-[#b7791f]">
              ★{" "}
            </span>
            {POPUP_UPSELL_TEXT}
          </a>
        </p>
        <p className="mt-2 text-[11px] leading-tight text-muted">Paid links: DexCompare may earn a commission from {EBAY ? "eBay" : "TCGplayer"} purchases, at no cost to you.</p>
      </div>
    </div>
  );
}

let railPromise: Promise<TcgplayerTile[]> | null = null;
/** /api/ad-tiles `rail`: TCGplayer's sealed, cases first, then boxes (lib/sealed-rank.ts boxFirstTiles), for the deals bubble. */
function loadRail(): Promise<TcgplayerTile[]> {
  railPromise ??= fetch("/api/ad-tiles")
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { pool?: TcgplayerTile[]; rail?: TcgplayerTile[] } | null) => (j?.rail?.length ? j.rail : j?.pool ?? []).filter((t) => t.imageUrl && t.url))
    .catch(() => []);
  return railPromise;
}

/**
 * pb1 (lib/deals-bubble.ts, lib/xp.ts pb1; owner, 2026-12-19): on a phone the takeover's holdout did not take, the browsers in arm
 * "bubble" get the deals bubble INSTEAD of the pop-up; arm "popup" (the control), desktop and the holdout are exactly as before. The
 * visit's pages are counted for both arms here: the exposure is its 2nd page, `deep` its 3rd.
 *
 * db1 (lib/deals-bubble.ts, lib/xp.ts db1p/db1d; owner, 2026-12-21): while NO takeover runs, the bubble on its own, phones and desktop,
 * against nothing: arm "bubble" gets it from the visit's 2nd page, arm "hold" (the control) gets nothing. A coin per device (db1p under
 * 768px, db1d from 768px), so the two read apart. Both arms count the visit's pages; outside the Android app only.
 */
function TakeoverOrBubble() {
  const path = usePathname() || "/";
  const seg = path.split("/")[1] ?? "";
  const soft = useSoftRegion();
  const region: Region = isRegion(seg) ? seg : soft;
  const [mode, setMode] = useState<"kit" | "bubble" | null>(null);
  const [view, setView] = useState(0);
  const [phoneTest, setPhoneTest] = useState(false);
  const [db1, setDb1] = useState<string | null>(null);
  const [store, setStore] = useState<BubbleStore>("tcgplayer");

  useEffect(() => {
    const now = Date.now();
    if (!takeoverLive(now)) {
      if (!db1Live(now) || document.documentElement.matches(".capacitor-native")) return setMode("kit");
      const id = db1Id(window.innerWidth);
      const arm = xpArm(id, now);
      if (!arm) return setMode("kit");
      setDb1(id);
      setPhoneTest(true);
      // Which store fills the bubble: half eBay, half TCGplayer (owner, 2026-12-21), drawn only for a browser that gets one.
      if (arm === "bubble") setStore(bubbleStore());
      setMode(arm === "bubble" ? "bubble" : "kit");
      return;
    }
    if (!takeoverLive(now) || !pb1Live(now) || !isPhoneWidth(window.innerWidth) || document.documentElement.matches(".capacitor-native") || takeoverHeldOut()) {
      setMode("kit");
      return;
    }
    const arm = xpArm(PB1.id, now);
    if (!arm) return setMode("kit");
    setPhoneTest(true);
    if (arm === "bubble") document.documentElement.dataset.tko = "bubble";
    setMode(arm === "bubble" ? "bubble" : "kit");
  }, []);

  useEffect(() => {
    if (!phoneTest) return;
    // The region boot script may be about to move this visitor to their own region's page: that page is the landing.
    if (document.documentElement.getAttribute("data-geo") === "pending") return;
    const v = countBubbleView();
    if (bubbleDue(v) && (!db1 || bubblePathAllowed(path))) xpSeen(db1 ?? PB1.id, Date.now(), true);
    setView(v);
  }, [phoneTest, db1, path]);

  if (mode === null) return null;
  if (mode === "kit") return <TcgTakeoverShown />;
  if (!view || !bubblePathAllowed(path)) return null;
  const EBAY = store === "ebay";
  const P: Placement = EBAY ? "ebay-bubble" : "tcg-bubble";
  // eBay half: the same sealed products, cases first, each a tagged eBay search (no eBay price of ours; eBay shows its own).
  const allHref = EBAY ? ebaySearchUrl("", region, P) : tcgplayerSearchUrl("", region, P);
  const retailer = EBAY ? ebayRetailer(region) : TCGPLAYER_RETAILER;
  return (
    <DealsBubble
      key={`${path}:${store}`}
      site="dex"
      siteName="DexCompare"
      what="sealed Pokémon"
      store={store}
      converted={region !== "us"}
      allHref={allHref}
      view={view}
      load={() =>
        loadRail().then((tiles) =>
          tiles.map((t) =>
            EBAY
              ? { key: t.slug, href: ebaySearchUrl(t.name, region, P), image: thumb(t.imageUrl, 200) ?? t.imageUrl, name: t.name, price: null }
              : { key: t.slug, href: tcgplayerAffiliateUrl(t.url, region, tilePlacement(P, t)), image: thumb(t.imageUrl, 200) ?? t.imageUrl, name: t.name, price: tcgAdPrice(t.priceCents, region, t.fx) },
          ),
        )
      }
      renderLink={(t, i, className, children, onPick) => (
        <span style={{ display: "contents" }} onClickCapture={onPick} onAuxClickCapture={onPick}>
          <OutboundLink href={t.href} rel={REL_SPONSORED} retailer={retailer} placement={EBAY ? P : isSingleSlug(t.key) ? "tcg-bubble-single" : P} item={{ product: t.key, store: EBAY ? "ebay" : "tcgplayer", position: i + 1 }} title={EBAY ? `${t.name} on eBay` : t.price ? `${t.name} · ${t.price}` : t.name} className={className}>
            {children}
          </OutboundLink>
        </span>
      )}
      renderAll={(className, children, onPick) => (
        <span style={{ display: "contents" }} onClickCapture={onPick} onAuxClickCapture={onPick}>
          <OutboundLink href={allHref} rel={REL_SPONSORED} retailer={retailer} placement={P} className={className}>
            {children}
          </OutboundLink>
        </span>
      )}
      onEvent={(k, v) => {
        try {
          track("bubble", { k, v: db1 ? `${v}:${db1}` : v });
        } catch {
          /* analytics never gets in the way */
        }
      }}
    />
  );
}

/** Never for Premium members (owner, 2026-12-13): see NoPopupsForPremium. */
export function TcgTakeover() {
  return (
    <NoPopupsForPremium>
      <TakeoverOrBubble />
    </NoPopupsForPremium>
  );
}
