"use client";
// The leaderboard's drawing (test lb1; what and where: lib/leaderboard.ts; look: leaderboard.css).
//   • One shop a visitor, by the coin in lib/xp.ts: "ebay", "tcg", or "off" (a third see no bar, and are counted the same way).
//   • The page's height never moves: the arm is stamped on <html> before the first paint and CSS holds the bar's box from then on.
//     Browser only, so no crawler reads an ad in the HTML. It scrolls away with the page: never sticky, no timer, nothing to close.
//   • TCGplayer's prices stay in US$; an eBay price is a held listing's own (the daily import's, never a call to eBay). Never Amazon, never
//     "the cheapest", never a store row. Every link is rel sponsored under leaderboard-tcg or leaderboard-ebay.
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { tcgAdPrice } from "@/lib/ad-price";
import { ebayRetailerForHref, ebaySearchUrl, REL_SPONSORED, TCGPLAYER_RETAILER, tcgplayerAffiliateUrl, tcgplayerSearchUrl } from "@/lib/affiliate";
import { CORE_QUIET } from "@/lib/core-quiet";
import { formatPrice } from "@/lib/ebay-context";
import { shrinkImage, thumb } from "@/lib/images";
import { leaderboardOn, leaderboardTiles } from "@/lib/leaderboard";
import type { Region } from "@/lib/regions";
import { xpArm, xpSeen } from "@/lib/xp";
import { CaseTag } from "./CaseTag";
import { OutboundLink } from "./OutboundLink";
import { loadListings, loadPool, titleSlug } from "./SuggestedForYou";

type Shop = "tcg" | "ebay";
interface Tile { key: string; href: string; image: string; name: string; price: string | null }

const NAME = { tcg: "TCGplayer", ebay: "eBay" } as const;

export function Leaderboard({ region }: { region: Region }) {
  const path = usePathname() || "/";
  if (CORE_QUIET || !leaderboardOn(path)) return null;
  return <Bar key={path} path={path} region={region} />;
}

async function tilesFor(shop: Shop, region: Region, path: string): Promise<{ tiles: Tile[]; near: boolean }> {
  const [pool, live] = await Promise.all([loadPool(), shop === "ebay" ? loadListings(region) : []]);
  if (live.length) {
    const { items, near } = leaderboardTiles(live.map((i) => ({ ...i, slug: titleSlug(i.title), name: i.title })), path, (i) => Math.round(Number(i.price.value) * 100) || null);
    const usd = (price: string) => (region === "us" ? price.replace(/^US\$/, "$") : price);
    return { near, tiles: items.map((i) => ({ key: i.id, href: i.href, image: shrinkImage(i.imageUrl), name: i.title, price: usd(formatPrice(i.price)) })) };
  }
  const { items, near } = leaderboardTiles(pool.filter((t) => t.kind !== "single").map((t) => ({ ...t, set: t.setSlug })), path, (t) => t.priceCents);
  return {
    near,
    tiles: items.map((t) => ({
      key: t.slug,
      // No listing held on the visitor's own eBay: a search there, with no price of ours.
      href: shop === "tcg" ? tcgplayerAffiliateUrl(t.url, region, "leaderboard-tcg") : ebaySearchUrl(t.name, region, "leaderboard-ebay"),
      image: thumb(t.imageUrl, 400) ?? t.imageUrl,
      name: t.name,
      price: shop === "tcg" ? tcgAdPrice(t.priceCents, region) : null,
    })),
  };
}

function Bar({ path, region }: { path: string; region: Region }) {
  const [shop, setShop] = useState<Shop | null>(null);
  const [got, setGot] = useState<{ tiles: Tile[]; near: boolean } | null>(null);

  useEffect(() => {
    if (document.documentElement.matches(".capacitor-native")) return;
    // Counted the same in all three arms, before anything is asked for or drawn.
    xpSeen("lb1");
    const arm = xpArm("lb1");
    if (arm !== "tcg" && arm !== "ebay") return;
    setShop(arm);
    let live = true;
    tilesFor(arm, region, path)
      .catch(() => ({ tiles: [], near: false }))
      .then((t) => live && setGot(t));
    return () => {
      live = false;
    };
  }, [path, region]);

  if (!shop) return <div className="page lb-page"><div className="lb" aria-hidden="true" /></div>;
  const placement = shop === "tcg" ? "leaderboard-tcg" : "leaderboard-ebay";
  const all = shop === "tcg" ? tcgplayerSearchUrl("", region, placement) : ebaySearchUrl("Pokemon TCG sealed booster box", region, placement);
  const retailer = (href: string) => (shop === "tcg" ? TCGPLAYER_RETAILER : ebayRetailerForHref(href, region));
  return (
    <div className="page lb-page">
      <aside className={`lb lb-${shop}`} data-ad="leaderboard" aria-label={`Ad: sealed Pokémon on ${NAME[shop]}`}>
        <div className="lb-say">
          <p className="lb-shop">
            {shop === "tcg" ? "TCGplayer" : <EbayWord />} <span className="lb-ad">Ad</span>
          </p>
          <p className="lb-sub">{got?.near ? "More from this set" : "Popular sealed today"}</p>
        </div>
        <ul className="lb-row">
          {(got?.tiles ?? []).map((t, i) => (
            <li key={t.key}>
              <OutboundLink
                href={t.href}
                rel={REL_SPONSORED}
                retailer={retailer(t.href)}
                placement={placement}
                item={{ product: t.key, store: shop === "tcg" ? "tcgplayer" : "ebay", position: i + 1 }}
                className="lb-tile"
                aria-label={`${t.name}${t.price ? `, ${t.price}` : ""}, on ${NAME[shop]}`}
              >
                <span className="lb-plate">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={t.image} alt={t.name} width={72} height={72} decoding="async" />
                  <CaseTag name={t.name} />
                </span>
                <span className="lb-words">
                  <span className="lb-on">
                    {NAME[shop]} <span className="lb-ad">Ad</span>
                  </span>
                  <span className="lb-name">{t.name}</span>
                  <span className="lb-price">{t.price ?? "See listings"}</span>
                </span>
                <span className="lb-go" aria-hidden="true">
                  View
                </span>
              </OutboundLink>
            </li>
          ))}
        </ul>
        <OutboundLink href={all} rel={REL_SPONSORED} retailer={retailer(all)} placement={placement} className={got && !got.tiles.length ? "lb-all lb-only" : "lb-all"}>
          Shop {NAME[shop]}
        </OutboundLink>
      </aside>
    </div>
  );
}

const EbayWord = () => (
  <span className="lb-ebay-word">
    <i>e</i>
    <i>b</i>
    <i>a</i>
    <i>y</i>
  </span>
);
