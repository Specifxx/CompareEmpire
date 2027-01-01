// The front door: "what should I buy a Pokémon fan today?" Not a price-comparison grid: today's gift picks, budgets, ages, and
// eBay finds, each in the visitor's own region and currency.
import type { Metadata } from "next";
import type { CSSProperties } from "react";
import HeroHand from "@/components/HeroHand";
import EbayFinds from "@/components/EbayFinds";
import PerRegion from "@/components/PerRegion";
import { TileGrid } from "@/components/ProductTile";
import { catalogue } from "@/lib/data";
import { GUIDES, guidePicks, picksFor, tierRange, type Guide } from "@/lib/gifts";
import { money, REGION_LIST, type Region } from "@/lib/regions";
import { ARTICLES } from "@/lib/articles";
import GuidePhoto from "@/components/GuidePhoto";
import ArticleThumb from "@/components/ArticleThumb";
import { RegionStrip } from "@/components/RegionStrip";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const NOW = Date.now();

function byRegion(f: (r: Region) => ReturnType<typeof picksFor>) {
  return Object.fromEntries(REGION_LIST.map((r) => [r, f(r)])) as Record<Region, ReturnType<typeof picksFor>>;
}

function tierLabel(g: Guide, r: Region): string {
  const [lo, hi] = tierRange(g.tier!, r);
  return hi == null ? `${money(lo, r)}+` : lo === 0 ? `Under ${money(hi, r)}` : `${money(lo, r)} to ${money(hi, r)}`;
}

export default function Home() {
  const { products } = catalogue();
  // The best five picks with a photo stand in the hero; the grid below carries on from there.
  const picks = byRegion((r) => picksFor(products, r, NOW, () => true, 13, 3));
  const hand = byRegion((r) => picks[r].filter((p) => p.image).slice(0, 5));
  const today = byRegion((r) => picks[r].filter((p) => !hand[r].includes(p)).slice(0, 8));
  const budget = GUIDES.filter((g) => g.kind === "budget");
  const ages = GUIDES.filter((g) => g.kind === "age");
  const stockers = byRegion((r) => guidePicks(budget[0], products, r, NOW, 4));
  const finds = products.slice(0, 120);
  return (
    <>
      {/* One full screen (owner, 2026-12-25; DECISIONS.md): the question, five of today's gifts as a hand of cards that opens as you
          scroll, and the budgets. The light and the motion are globals.css `show:start`. */}
      <section className="hero-full">
        <div className="show-stage" aria-hidden="true">
          <div className="show-beam" />
          <div className="show-table" />
        </div>
        <div className="hero-in">
          <p className="hero-pill">Pokémon card gifts · prices checked today</p>
          <h1 className="hero-h1">
            What should I buy <span className="show-ink">a Pokémon fan?</span>
          </h1>
          <p className="lede">
            Pick a budget or an age. We show the gifts kids actually want, with today&apos;s cheapest in-stock price from real stores near
            you, plus eBay, TCGplayer and Amazon.
          </p>
          {/* The region row, phones only (owner, 2027-01-01): one line under the search, globals.css `region-strip`. */}
          <RegionStrip />
          <div className="hero-cta">
            <a className="btn" href="/find">
              Open the gift finder
            </a>
            <a className="btn ghost" href="/guides/pokemon-cards-for-parents">
              New to Pokémon cards?
            </a>
          </div>
        </div>
        <HeroHand byRegion={hand} />
        <nav className="ways" aria-label="Budgets" style={{ "--n": budget.length } as CSSProperties}>
          {budget.map((g) => (
            <a key={g.slug} className="way" href={`/gifts/${g.slug}`}>
              <PerRegion as="span">{(r) => tierLabel(g, r)}</PerRegion>
              <span className="way-line">{g.title}</span>
            </a>
          ))}
        </nav>
      </section>

      <div className="home-flow">
      <section>
        <h2>What to buy today</h2>
        <p className="sub">Popular gifts that are in stock at several stores and well priced right now.</p>
        <TileGrid byRegion={today} />
      </section>

      <section id="budget">
        <h2>Shop by budget</h2>
        <div className="cards five">
          {budget.map((g) => (
            <a key={g.slug} className="card" href={`/gifts/${g.slug}`}>
              <GuidePhoto slug={g.slug} />
              <b>
                <PerRegion as="span">{(r) => tierLabel(g, r)}</PerRegion>
              </b>
              <span>{g.title}</span>
            </a>
          ))}
        </div>
      </section>

      <section id="age">
        <h2>Shop by age</h2>
        <div className="cards four">
          {ages.map((g) => (
            <a key={g.slug} className="card" href={`/gifts/${g.slug}`}>
              <GuidePhoto slug={g.slug} />
              <b>{g.title}</b>
              <span>{g.lede}</span>
            </a>
          ))}
        </div>
      </section>

      <section>
        <h2>Stocking stuffers</h2>
        <p className="sub">
          Small things to open on the morning. <a href="/gifts/stocking-stuffers">See them all</a>
        </p>
        <TileGrid byRegion={stockers} />
      </section>

      <EbayFinds products={finds} placement="home-ebay" title="eBay finds for Pokémon fans" searches={["Pokemon elite trainer box", "Pokemon mini tin", "Pokemon booster bundle"]} />

      <section>
        <h2>Guides for parents and gift-givers</h2>
        <div className="cards five guides">
          {ARTICLES.map((a) => (
            <a key={a.slug} className="card article" href={`/guides/${a.slug}`}>
              <ArticleThumb slug={a.slug} />
              <b>{a.title}</b>
              <span>{a.summary}</span>
            </a>
          ))}
        </div>
      </section>
      </div>
    </>
  );
}

