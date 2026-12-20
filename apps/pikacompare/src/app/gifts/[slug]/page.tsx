import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EbayFinds from "@/components/EbayFinds";
import PerRegion from "@/components/PerRegion";
import { TileGrid } from "@/components/ProductTile";
import OutboundLink from "@/components/OutboundLink";
import { catalogue } from "@/lib/data";
import { GUIDE_BY_SLUG, GUIDES, guidePicks, tierRange } from "@/lib/gifts";
import { tcgplayerSearchUrl } from "@/lib/links";
import { money, REGION_LIST, type Region } from "@/lib/regions";

export const dynamicParams = false;
export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const g = GUIDE_BY_SLUG.get(params.slug);
  if (!g) return {};
  return { title: g.title, description: g.lede, alternates: { canonical: `/gifts/${g.slug}` } };
}

const NOW = Date.now();

export default function GiftGuide({ params }: { params: { slug: string } }) {
  const g = GUIDE_BY_SLUG.get(params.slug);
  if (!g) notFound();
  const { products } = catalogue();
  const picks = Object.fromEntries(REGION_LIST.map((r) => [r, guidePicks(g, products, r, NOW)])) as Record<Region, ReturnType<typeof guidePicks>>;
  const findPool = [...new Set(REGION_LIST.flatMap((r) => picks[r]))];
  const others = GUIDES.filter((x) => x.kind === g.kind && x.slug !== g.slug);
  return (
    <>
      <nav className="crumbs">
        <a href="/">Home</a> › <span>{g.title}</span>
      </nav>
      <section className="guide-head">
        <span className="emoji big">{g.emoji}</span>
        <div>
          <h1>{g.title}</h1>
          {g.tier ? (
            <p className="kicker">
              <PerRegion as="span">
                {(r) => {
                  const [lo, hi] = tierRange(g.tier!, r);
                  return hi == null ? `Over ${money(lo, r)}` : lo === 0 ? `Under ${money(hi, r)}` : `${money(lo, r)} to ${money(hi, r)}`;
                }}
              </PerRegion>{" "}
              · cheapest in-stock store price today
            </p>
          ) : null}
          <p className="lede">{g.lede}</p>
        </div>
      </section>
      <section>
        <h2>Our picks today</h2>
        <TileGrid byRegion={picks} />
      </section>
      <section className="tips">
        <h2>Gift tips</h2>
        <ul>
          {g.tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
      <EbayFinds products={findPool} placement="guide-ebay" title="On eBay right now" searches={[g.title.replace(/\s*\(.*\)$/, "")]} />
      <section className="more-search">
        <PerRegion>
          {(r) => (
            <OutboundLink href={tcgplayerSearchUrl("", r, "guide-search")} retailer="tcgplayer" placement="guide-search" paid className="chip">
              Browse Pokémon sealed on TCGplayer <span className="ad">Ad</span>
            </OutboundLink>
          )}
        </PerRegion>
      </section>
      <section>
        <h2>{g.kind === "budget" ? "Other budgets" : "Other ages"}</h2>
        <div className="cards">
          {others.map((o) => (
            <a key={o.slug} className="card" href={`/gifts/${o.slug}`}>
              <span className="emoji">{o.emoji}</span>
              <b>{o.title}</b>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
