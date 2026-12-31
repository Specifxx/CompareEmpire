"use client";
// DexCompare's tiles for "Suggested for you" (components/SuggestPanel.tsx; rules in lib/suggest-panel.ts, owner 2026-12-27 and 28: every
// visitor who isn't Premium, TCGplayer and eBay together). The sets this visitor opened first, never the product whose page this is.
// TCGplayer: the site's own ad pool (/api/ad-tiles, CDN-held, 1 single card to 2 sealed), its US price, always in US$. eBay: the sealed
// listings the daily import holds for the visitor's own eBay, with their prices; with none, tagged searches with no price of ours.
import { usePathname } from "next/navigation";
import { track } from "@vercel/analytics";
import { REL_SPONSORED, TCGPLAYER_RETAILER, ebayRetailerForHref, ebaySearchUrl, tcgplayerAffiliateUrl, tilePlacement } from "@/lib/affiliate";
import { isSingleSlug, remix } from "@/lib/ad-singles";
import { tcgAdPrice } from "@/lib/ad-price";
import type { TcgplayerTile } from "@/lib/data";
import { acceptResponse, formatMoney, formatPrice, listingsUrl, type AcceptedItem } from "@/lib/ebay-context";
import { casesFirst } from "@/lib/case-first";
import { shrinkImage, thumb } from "@/lib/images";
import { findLine, loadFinds, orderFinds, withFinds } from "@/lib/cheaper-find";
import { claimPromptSlot } from "@/lib/prompt-slot";
import { isRegion, type Region } from "@/lib/regions";
import { mixStores, suggestOrder, withoutThisPage } from "@/lib/suggest-panel";
import { NoPopupsForPremium } from "@/components/premium/NoPopupsForPremium";
import { OutboundLink } from "./OutboundLink";
import { useSoftRegion } from "./RegionSuggest";
import { SuggestPanel, useSuggest, type SuggestItem } from "./SuggestPanel";

let pool: Promise<TcgplayerTile[]> | null = null;
export function loadPool(): Promise<TcgplayerTile[]> {
  pool ??= fetch("/api/ad-tiles")
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { pool?: TcgplayerTile[]; rail?: TcgplayerTile[]; cases?: TcgplayerTile[] } | null) => [...(j?.pool?.length ? j.pool : j?.rail ?? []), ...(j?.cases ?? [])].filter((t) => t.imageUrl && t.url))
    .catch(() => []);
  return pool;
}

/** The visitor's own eBay's sealed listings, as already imported: our CDN-held route, never eBay itself. */
const listings = new Map<Region, Promise<AcceptedItem[]>>();
export function loadListings(region: Region): Promise<AcceptedItem[]> {
  let p = listings.get(region);
  if (!p) {
    p = fetch(listingsUrl(region, "sealed"), { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => acceptResponse(body, Date.now(), 3)?.items ?? [])
      .catch(() => []);
    listings.set(region, p);
  }
  return p;
}
/** A listing's title as a slug that starts with its set, so the sets a visitor opened can lead ("Pokemon TCG: Delta Reign ETB" → "delta-reign-etb"). */
export function titleSlug(title: string): string {
  return title
    .normalize("NFD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^(?:-|pokemon|pok-mon|tcg|trading|card|game|the|new|sealed|english|mega-evolution|scarlet-violet|sv\d{0,2}|me\d{0,2})+(?=-)-*/, "")
    .replace(/^-|-$/g, "");
}

// The region boot script may be about to move this visitor to their own region's page: that page is the landing.
const settled = () => document.documentElement.getAttribute("data-geo") !== "pending";

function Suggested() {
  const path = usePathname() || "/";
  const seg = path.split("/")[1] ?? "";
  const soft = useSoftRegion();
  const region: Region = isRegion(seg) ? seg : soft;
  // On the US site "$" is US$ already.
  const usd = (price: string) => (region === "us" ? price.replace(/^US\$/, "$") : price);
  const s = useSuggest(path, settled);
  if (!s) return null;
  return (
    <SuggestPanel
      key={path}
      site="dex"
      path={path}
      view={s.view}
      claim={() => claimPromptSlot("suggest")}
      load={async () => {
        const [pool, live, finds] = await Promise.all([loadPool(), loadListings(region), loadFinds(region)]);
        const rows = withoutThisPage(pool, path).map((t) => ({ ...t, set: t.setSlug }));
        const ranked = suggestOrder(rows.filter((t) => t.kind !== "single"), s.seen);
        // Cases first, a box between each (owner, 2026-12-31; lib/case-first.ts), the sets this visitor opened leading both.
        const sealed = { ...ranked, items: casesFirst(ranked.items, (t) => t.name, (t) => t.priceCents) };
        const tcg = remix(rows, () => sealed.items).map((t) => ({
          key: t.slug,
          href: tcgplayerAffiliateUrl(t.url, region, tilePlacement("tcg-suggest", t)),
          image: thumb(t.imageUrl, 400) ?? t.imageUrl,
          name: t.name,
          price: tcgAdPrice(t.priceCents, region) as string | null,
        }));
        const listed = suggestOrder(live.map((i) => ({ ...i, slug: titleSlug(i.title) })), s.seen);
        const mine = { ...listed, items: casesFirst(listed.items, (i) => i.title) };
        // A search shows the product after the one TCGplayer's turn shows, so the pair is never the same box twice.
        const ebay = mine.items.length
          ? mine.items.map((i) => ({ key: `ebay-${i.id}`, href: i.href, image: shrinkImage(i.imageUrl), name: i.title, price: usd(formatPrice(i.price)) as string | null }))
          : sealed.items.slice(1).map((t) => ({ key: t.slug, href: ebaySearchUrl(t.name, region, "ebay-suggest"), image: thumb(t.imageUrl, 400) ?? t.imageUrl, name: t.name, price: null }));
        // A real listing under the shops' prices goes first, what this browser opened before anything else (lib/cheaper-find.ts).
        const usual: SuggestItem[] = mixStores(tcg, ebay);
        const led = withFinds(orderFinds(finds, s.seen, path, Date.now()), usual, (f) => ({
          key: f.slug,
          href: f.href,
          image: thumb(f.imageUrl, 400) ?? f.imageUrl,
          name: f.name,
          store: f.venue,
          price: usd(formatMoney((f.totalCents / 100).toFixed(2), f.currency)),
          find: findLine(f),
        }));
        return { ...led, personal: sealed.personal || mine.personal };
      }}
      renderLink={(t, i, className, children) => {
        const ebay = t.store === "ebay";
        return (
          <OutboundLink
            href={t.href}
            rel={REL_SPONSORED}
            retailer={ebay ? ebayRetailerForHref(t.href, region) : TCGPLAYER_RETAILER}
            placement={ebay ? "ebay-suggest" : isSingleSlug(t.key) ? "tcg-suggest-single" : "tcg-suggest"}
            item={{ product: t.key, store: ebay ? "ebay" : "tcgplayer", position: i + 1 }}
            title={t.price ? `${t.name} · ${t.price}` : `${t.name} on eBay`}
            className={className}
          >
            {children}
          </OutboundLink>
        );
      }}
      onEvent={(k, v) => {
        try {
          track("suggest", { k, v });
        } catch {
          /* analytics never gets in the way */
        }
      }}
    />
  );
}

/** Never for Premium members (owner, 2026-12-13): see NoPopupsForPremium. */
export function SuggestedForYou() {
  return (
    <NoPopupsForPremium>
      <Suggested />
    </NoPopupsForPremium>
  );
}
