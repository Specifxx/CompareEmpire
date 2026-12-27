"use client";
// DexCompare's tiles for "Suggested for you" (components/SuggestPanel.tsx; rules and test sg1 in lib/suggest-panel.ts, owner 2026-12-27).
// The site's own ad pool (/api/ad-tiles, CDN-held, 1 single card to 2 sealed), the sets this visitor opened first, never the product
// whose page this is. US: TCGplayer's own price through the usual tagged link. Elsewhere: a tagged search of the visitor's own eBay
// for the same product, with no price of ours.
import { usePathname } from "next/navigation";
import { track } from "@vercel/analytics";
import { REL_SPONSORED, TCGPLAYER_RETAILER, ebayRetailer, ebaySearchUrl, tcgplayerAffiliateUrl, tilePlacement } from "@/lib/affiliate";
import { isSingleSlug, remix } from "@/lib/ad-singles";
import { tcgAdPrice } from "@/lib/ad-price";
import type { TcgplayerTile } from "@/lib/data";
import { thumb } from "@/lib/images";
import { claimPromptSlot } from "@/lib/prompt-slot";
import { isRegion, type Region } from "@/lib/regions";
import { suggestOrder, withoutThisPage } from "@/lib/suggest-panel";
import { xpArm, xpSeen } from "@/lib/xp";
import { NoPopupsForPremium } from "@/components/premium/NoPopupsForPremium";
import { OutboundLink } from "./OutboundLink";
import { useSoftRegion } from "./RegionSuggest";
import { SuggestPanel, useSuggest } from "./SuggestPanel";

let pool: Promise<TcgplayerTile[]> | null = null;
function loadPool(): Promise<TcgplayerTile[]> {
  pool ??= fetch("/api/ad-tiles")
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { pool?: TcgplayerTile[]; rail?: TcgplayerTile[] } | null) => (j?.pool?.length ? j.pool : j?.rail ?? []).filter((t) => t.imageUrl && t.url))
    .catch(() => []);
  return pool;
}

const TEST = { arm: (id: string) => xpArm(id), seen: (id: string) => xpSeen(id, Date.now(), true) };
// The region boot script may be about to move this visitor to their own region's page: that page is the landing.
const settled = () => document.documentElement.getAttribute("data-geo") !== "pending";

function Suggested() {
  const path = usePathname() || "/";
  const seg = path.split("/")[1] ?? "";
  const soft = useSoftRegion();
  const region: Region = isRegion(seg) ? seg : soft;
  const s = useSuggest(path, TEST, settled);
  if (!s) return null;
  const ebay = region !== "us";
  const P = ebay ? "ebay-suggest" : "tcg-suggest";
  return (
    <SuggestPanel
      key={path}
      site="dex"
      store={ebay ? "ebay" : "tcgplayer"}
      path={path}
      view={s.view}
      claim={() => claimPromptSlot("suggest")}
      load={async () => {
        const rows = withoutThisPage(await loadPool(), path).map((t) => ({ ...t, set: t.setSlug }));
        const sealed = suggestOrder(rows.filter((t) => t.kind !== "single"), s.seen);
        // eBay's half is sealed only, as every eBay strip is (lib/ad-singles.ts).
        const tiles = ebay ? sealed.items : remix(rows, () => sealed.items);
        return {
          personal: sealed.personal,
          items: tiles.map((t) => ({
            key: t.slug,
            href: ebay ? ebaySearchUrl(t.name, region, P) : tcgplayerAffiliateUrl(t.url, region, tilePlacement(P, t)),
            image: thumb(t.imageUrl, 200) ?? t.imageUrl,
            name: t.name,
            price: ebay ? null : tcgAdPrice(t.priceCents, region),
          })),
        };
      }}
      renderLink={(t, i, className, children) => (
        <OutboundLink
          href={t.href}
          rel={REL_SPONSORED}
          retailer={ebay ? ebayRetailer(region) : TCGPLAYER_RETAILER}
          placement={!ebay && isSingleSlug(t.key) ? "tcg-suggest-single" : P}
          item={{ product: t.key, store: ebay ? "ebay" : "tcgplayer", position: i + 1 }}
          title={t.price ? `${t.name} · ${t.price}` : `${t.name} on eBay`}
          className={className}
        >
          {children}
        </OutboundLink>
      )}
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
