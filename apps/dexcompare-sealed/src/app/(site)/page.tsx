import { AppStoreBadge } from "@/components/AppStoreBadge";
import { SinceHome } from "@/components/account/SinceHome";
import { DayBar } from "@/components/plans/DayBar";
import { heroTries, homePics, HomeStory, homeStories } from "@/components/home/HomeStory";
import { SearchTries } from "@/components/home/SearchTries";
import { HomeCards } from "@/components/home/HomeCards";
import { HomeMoving } from "@/components/home/HomeMoving";
import { homeCases } from "@/lib/home-cases";
import { CompareTag } from "@/components/home/CompareTag";
import type { Metadata } from "next";
import { RailTilesProvider } from "@/components/RailTiles";
import { GiveawaySign } from "@/components/giveaway/GiveawaySign";
import { SoftBrowseAds, SoftHeroAd } from "@/components/HomeAds";
import { BROWSE_MAX } from "@/lib/home-ads";
import { thumb } from "@/lib/images";
import { SoftSideAds } from "@/components/SideAds";
import { SoftInlineAds } from "@/components/InlineAds";
import { SoftGutterAds } from "@/components/GutterAds";
import { FEATURE_MIN_USD_CENTS, featureWorthy, priciestFirst } from "@/lib/feature-floor";
import { dealsInMarket } from "@/lib/deals";
import { rankCards } from "@/lib/home-demand";
import { boxingPush } from "@/lib/boxing-push";
import { BoxingDayDeals } from "@/components/BoxingDayDeals";
import { SoftRegionSlot } from "@/components/SoftRegionSlot";
import { homeAdTiles, boxFirstTiles, hotSingleTiles, railTcgplayerTiles, tcgplayerTiles, withSingles, type TcgplayerTile } from "@/lib/data";
import { HomeRegionGrid } from "@/components/HomeRegionGrid";
import { RegionChips } from "@/components/RegionChips";
import { regionPicks } from "@/lib/picks";
import { pathInGoogleCore } from "@/lib/google-core";
import { OWN_PRICE_REGIONS, REGION_LIST, X_DEFAULT_REGION } from "@/lib/regions";
import { DEFAULT_OG_IMAGE } from "@/lib/seo";
import { regionIndexed } from "@/lib/index-tiers";
import { SITE_NAME, SITE_URL, sectionHref } from "@/lib/site";
import { STORES } from "@/lib/stores";
import { ChristmasGifts } from "@/components/season/ChristmasGifts";
import { FlagshipSisters } from "@/components/FlagshipSisters";
import { Hero, RAIN, riseAt, type Way } from "@/components/home/Hero";
import { HAND } from "@/components/home/HeroHand";
import { SoftHeroHand } from "@/components/home/SoftHeroHand";
import { HomeLine } from "@/components/home/HomeLine";
import { SoftWaysIn } from "@/components/home/SoftWaysIn";
import { SoftHeroSearchBox } from "@/components/HeaderNav";
import { MsrpLink } from "@/components/home/MsrpLink";
import { PopularPages } from "@/components/home/PopularPages";
import { HubFaqSection, HubSummaryText } from "@/components/HubSummary";
import { RegionsCompared } from "@/components/MarketReport";
import { Fold, Folds } from "@/components/Fold";
import { homeRails, regionOverview } from "@/lib/data";
import { homeLine } from "@/lib/home-line";
import { hubSummary } from "@/lib/hub-summary";
import { loadMarketReport } from "@/lib/market-report";
import { REGIONS } from "@/lib/regions";
import { storesInMarket } from "@/lib/stores";

// Rendered per request and kept by Vercel's CDN for a day (next.config.js CDN_PAGES), never at build: the page carries
// the default region's ten most-stocked products (lib/picks.ts), read from the public data files, so a crawler's first fetch has them. It reads no cookie, header or session: one copy for all.
export const dynamic = "force-dynamic";

const TITLE = `${SITE_NAME} — Pokémon card & sealed prices from ${STORES.length} stores`;
const DESCRIPTION = `Compare Pokémon booster box and ETB prices across ${STORES.length} stores in ${REGION_LIST.length} regions, and look up the price of any English Pokémon card.`;

/**
 * The landing page's metadata. hreflang: the seven region homes, and x-default this page, the region chooser that every region
 * home names as its own x-default (seo.ts regionAlternates): the return links. `absolute`: the layout's "%s | DexCompare" template
 * would brand it twice. The share card is the site's (app/opengraph-image.tsx).
 */
export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: {
    canonical: SITE_URL,
    languages: { ...Object.fromEntries(REGION_LIST.filter((r) => regionIndexed(storesInMarket(r.market).length) && pathInGoogleCore(`/${r.region}`)).map((r) => [r.hreflang, `${SITE_URL}/${r.region}`])), "x-default": `${SITE_URL}/` },
  },
  openGraph: { url: SITE_URL, siteName: SITE_NAME, type: "website", title: TITLE, description: DESCRIPTION, images: [DEFAULT_OG_IMAGE] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

// The hero's ways in, built for the default region (SoftWaysIn moves them to the visitor's): six tiles, never products.
const HERO_LINKS: Way[] = [
  { href: sectionHref(X_DEFAULT_REGION, "boosterBoxes"), label: "Booster boxes", icon: "box" },
  { href: sectionHref(X_DEFAULT_REGION, "cases"), label: "Cases", icon: "sets" },
  { href: sectionHref(X_DEFAULT_REGION, "etbs"), label: "Elite Trainer Boxes", icon: "etb" },
  { href: sectionHref(X_DEFAULT_REGION, "bundles"), label: "Booster bundles", icon: "bundle" },
  { href: "/card-prices", label: "Single cards", icon: "card" },
  { href: sectionHref(X_DEFAULT_REGION, "deals"), label: "Deals", icon: "tag" },
];

export default async function Landing() {
  // The phone dock's TCGplayer tiles, as on the region pages (this page is force-dynamic: read per request, never at build).
  // One tile in three a hot single card (owner, 2026-12-19; lib/ad-singles.ts).
  const adTiles = await homeAdTiles().catch(() => []);
  const [railTiles, gutterTiles] = await Promise.all([
    tcgplayerTiles({ minCents: FEATURE_MIN_USD_CENTS }).then((t) => withSingles(t, hotSingleTiles([]))).catch((): TcgplayerTile[] => []),
    railTcgplayerTiles(30).then((t) => withSingles(boxFirstTiles(t, 20), hotSingleTiles(t))).catch((): TcgplayerTile[] => []),
  ]);
  // The default region's ten, from the public data files: the server HTML is already filled. A failed read renders the page without them.
  const picks = await regionPicks(X_DEFAULT_REGION).catch((e) => {
    console.error("[landing] data read failed", e);
    return [];
  });
  // The front page is what US searchers land on (x-default), so it carries the same server-rendered reading as a region home
  // (review of 19 Nov 2026: "/" was thin beside /au/): the US summary and FAQ (with its structured data) and the seven regions side
  // by side. Each read failing on its own leaves its block out, never the page.
  const us = REGIONS[X_DEFAULT_REGION];
  const [tries, stories, pics] = await Promise.all([heroTries(X_DEFAULT_REGION), homeStories(REGION_LIST.map((x) => x.region)), homePics(X_DEFAULT_REGION)]);
  // Boxing Day (owner, 2026-12-25: "more fancy and more ads"): the same red band as the region homes, in the US.
  const push = boxingPush();
  const cases = await Promise.all(REGION_LIST.map((x) => homeCases(x.market).catch(() => [])));
  const [line, rails, overview, reports, regionDeals] = await Promise.all([
    homeLine(us).catch(() => []),
    homeRails(us.market).catch(() => null),
    regionOverview(us.market).catch(() => null),
    Promise.all(OWN_PRICE_REGIONS.map((x) => loadMarketReport(x.market))).catch(() => []),
    Promise.all(REGION_LIST.map((x) => dealsInMarket(x.market, { take: 24 }).catch(() => []))),
  ]);
  // Boxing Day per region (owner, 2026-12-25: "the boxing day deals should also be region agnostic ... right now it says US for all
  // regions"): one band per region from its own stores, and the visitor's is shown (SoftRegionSlot). The dearer deals first; when fewer
  // than three clear the feature floor, the rest follow, so the band still shows.
  const boxingBy = REGION_LIST.map((x, i) => {
    const all = regionDeals[i] ?? [];
    const worthy = all.filter((p) => featureWorthy(p.lowestPriceCents, x.market));
    const top = rankCards(priciestFirst(worthy.length >= 3 ? worthy : [...worthy, ...all.filter((p) => !worthy.includes(p))], x.market, (p) => (p.medianOpenCents ?? 0) - (p.lowestPriceCents ?? 0))).slice(0, 8);
    return { r: x, all, top };
  });
  const boxingSlots = (part: "band" | "rest", className?: string) =>
    Object.fromEntries(
      boxingBy.map(({ r, all, top }) => [r.region, push ? <BoxingDayDeals part={part} r={r} push={push} deals={top} total={all.length} capped={all.length >= 24} tiles={railTiles} href={`/${r.region}/boxing-day`} className={className} /> : null]),
    );
  const summary =
    rails && overview
      ? hubSummary({
          r: us,
          subject: "newest booster boxes and Elite Trainer Boxes",
          countSubject: "Pokémon sealed products",
          products: [...rails.boxes, ...rails.etbs],
          complete: false,
          openTotal: overview.inStock,
          storeCount: storesInMarket(us.market).length,
          tcgplayer: true,
        })
      : null;
  return (
    <div className="home-flow">
      {/* The hero (owner, 2026-11-13: "get rid of the products on the hero"; it reverses the 2026-11-08 featured cards): the words,
          the search, the region row and six ways in, centred. Same h1, same search form. Nothing else lives here: no creators badge,
          no stat chips, no product. The Christmas gift guide is its one small line, in season. */}
      {/* Boxing Day at the very top (owner, 2026-12-25: "the Boxing Day stuff, it should go at the top"); its deals and ad tiles stay under the hero. */}
      {push && <SoftRegionSlot slots={boxingSlots("band", "page mt-3")} />}
      <Hero
        art={hotSingleTiles([]).slice(0, RAIN).map((t) => thumb(t.imageUrl, 400))}
        sign={<GiveawaySign />}
        ad={<SoftHeroAd tiles={adTiles} />}
        hand={<SoftHeroHand initial={picks.slice(0, HAND)} />}
        ways={<SoftWaysIn links={HERO_LINKS} />}
        foot={<MsrpLink />}
      >
        <div className="max-md:hidden">
          <ChristmasGifts />
        </div>
        <CompareTag>Price comparison site · {STORES.length} stores</CompareTag>
        <h1 className="hero-h1 hero-h1-long rise-solid">
          Compare Pokémon card and box prices, <span className="text-brand">cheapest first.</span>
        </h1>
        {/* Today's price first (lib/home-line.ts, 2026-12-22): the page an assistant opens most said how many stores, never a price. */}
        <HomeLine initial={line}>
          {SITE_NAME} reads {STORES.length} stores in {REGION_LIST.length} regions. Free, no sign-up.
        </HomeLine>
        {/* The header's search with its suggestions, big, for the visitor's region (owner, 2026-12-28). Without script it is a plain GET form. */}
        <div className="hero-search rise" style={riseAt(2)}>
          <SoftHeroSearchBox />
          <SearchTries words={tries} />
        </div>
        {/* The region row, with flags (owner, 2026-11-02): picks in place, like the header's switcher. On phones it is
            one line (owner, 2027-01-01), globals.css `region-strip`; Penny stays md and up. */}
        <div className="region-strip">
          <RegionChips className="hero-regions rise mt-6 justify-center" style={riseAt(3)} />
        </div>
        <AppStoreBadge place="hero" className="mt-4 text-center" />
      </Hero>
      {/* The ads right under the hero, the page's full width (owner, 2026-12-28: "the very, very top … right under the hero"). */}
      <SoftBrowseAds tiles={adTiles} />
      {/* Our other flagship card sites, one thin row (owner, 2026-12-17; components/FlagshipSisters.tsx). */}
      <FlagshipSisters className="mt-4 max-md:hidden" />

      {/* A free day of Premium for coming back (owner, 2026-12-30; components/plans/DayBar.tsx): one slim row, as tall in every state. */}
      <div className="page"><DayBar place="home" className="pl-daily-home pl-daily-gap" /></div>
      {/* What got cheaper or came back since a member's last visit (owner, 2027-01-01; components/account/SinceHome.tsx): browser only. */}
      <SinceHome className="page mb-7" />
      {/* The one section of moving prices, in the visitor's region (owner, 2026-12-28: "have all of that inside the see what's moving before you
          buy"), in the place of the boxes grid (now below the ads) and the Premium block. */}
      <HomeMoving data={Object.fromEntries(REGION_LIST.map((x, i) => [x.region, { cases: cases[i], deals: rankCards(regionDeals[i] ?? []) }]))} className="page mb-16 mt-8 sm:mt-10" />
      <HomeCards className="page mb-16" />
      {push && (
        <div className="page mb-16">
          <SoftRegionSlot slots={boxingSlots("rest")} />
        </div>
      )}

      {/* The two ad banners mid-page (owner, 2026-11-25: "why are the display ads at the very bottom of the site?"): after the products
          the visitor came for, before the reading matter and the FAQ; never under the hero. Browser only, height reserved; labelled Ad. */}
      <div className="page mb-16">
        <RailTilesProvider tiles={gutterTiles}>
          <SoftInlineAds tiles={[...railTiles.slice(BROWSE_MAX), ...railTiles.slice(0, BROWSE_MAX)]} home={!push} />
        </RailTilesProvider>
      </div>

      {/* The owner's trim (2026-11-13): no Premium promo, no explainer paragraph and no guides list here; the space goes to
          products, ten of the region's most stocked. The explanation is on /about, Premium on /premium, the guides on
          each region's guides index. Everything here is server-rendered. */}
      <div className="home-shelf reveal mb-16">
        <HomeRegionGrid initial={picks} />
      </div>

      {/* What the site does, shown while the page scrolls: after the ads, the prices and the guides, which stay the page's
          main focus (owner, 2026-12-29). */}
      <HomeStory stories={stories} pics={pics} className="page mb-16 mt-10 sm:mt-24" />

      <PopularPages />

      <div className="page">
        <Folds label={`Pokémon sealed prices in ${us.inName} and around the world`}>
          {summary && summary.paragraphs.length > 0 && (
            <Fold id="today-h" title={`Pokémon sealed prices in ${us.inName} today`} open>
              <HubSummaryText title={`Pokémon sealed prices in ${us.inName} today`} paragraphs={summary.paragraphs} />
            </Fold>
          )}
          {reports.length > 1 && <RegionsCompared reports={reports} />}
        </Folds>
        {summary && <HubFaqSection faq={summary.faq} />}
      </div>


      {/* The phone dock (below 1280px, after a scroll), browser-only, in the visitor's region (components/SideAds.tsx; the side rails
          that shared the file were removed 2026-11-13; owner 2026-11-06: "the home page must have this as well"). */}
      <SoftSideAds tiles={railTiles} />
      {/* The gutter ads (owner, 2026-11-25): a labelled column in each empty side of a wide window, from 1440px. */}
      <SoftGutterAds tiles={gutterTiles} sides="both" />
    </div>
  );
}
