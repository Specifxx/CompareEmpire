// The front door: "what should I buy a Pokémon fan today?" Not a price-comparison grid: today's gift picks, budgets, ages, and
// eBay finds, each in the visitor's own region and currency.
import type { Metadata } from "next";
import EbayFinds from "@/components/EbayFinds";
import PerRegion from "@/components/PerRegion";
import { TileGrid } from "@/components/ProductTile";
import { catalogue } from "@/lib/data";
import { GUIDES, guidePicks, picksFor, tierRange, type Guide } from "@/lib/gifts";
import { money, REGION_LIST, type Region } from "@/lib/regions";
import { ARTICLES } from "@/lib/articles";
import GuidePhoto, { guidePhotos } from "@/components/GuidePhoto";
import ArticleThumb from "@/components/ArticleThumb";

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
  const today = byRegion((r) => picksFor(products, r, NOW, () => true, 8, 2));
  const budget = GUIDES.filter((g) => g.kind === "budget");
  const ages = GUIDES.filter((g) => g.kind === "age");
  const stockers = byRegion((r) => guidePicks(budget[0], products, r, NOW, 4));
  // Three of today's picks at different sizes of gift.
  const photos = guidePhotos();
  const heroPhotos = ["small-gifts", "medium-gifts", "first-pokemon-cards"].flatMap((s) => photos.get(s) ?? []);
  const finds = products.slice(0, 120);
  return (
    <>
      <section className="hero">
        <div>
          <p className="kicker">Pokémon card gifts · prices checked today</p>
          <h1>What should I buy a Pokémon fan?</h1>
          <p className="lede">
            Pick a budget or an age. We show the gifts kids actually want, with today&apos;s cheapest in-stock price from real stores near
            you, plus eBay, TCGplayer and Amazon.
          </p>
          <div className="hero-cta">
            <a className="btn" href="/find">
              Open the gift finder
            </a>
            <a className="btn ghost" href="/guides/pokemon-cards-for-parents">
              New to Pokémon cards?
            </a>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          {heroPhotos.map((src) => (
            <img key={src} src={src} alt="" width={220} height={220} />
          ))}
        </div>
      </section>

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
    </>
  );
}

