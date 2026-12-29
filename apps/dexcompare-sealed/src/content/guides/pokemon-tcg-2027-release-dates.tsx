// Guide: what is dated for the Pokémon TCG in 2027, and what waiting did to the price of the last set (owner, 2026-12-29: "2026 in
// review, what to look for in 2027 ... have some scroll animations on the actual blog posts"). US only: the comparison is US shops'
// prices and the list prices are US ones. `pokemon-tcg-2026-in-sets` lists last year's sets; this one answers "what comes out when, and
// do I preorder?".
//
// Dates, contents and list prices: lib/product-releases.ts (ICv2's calendar and PHD Games, each with its link) and sets.ts, read live, so
// a changed date changes here too. Frozen prices: the cheapest independent US shop in data/public/store-history.json (no eBay, no
// TCGplayer) on the day named. Left out: 12, 15-16 and 22 November, when a single shop asked about half of every other shop's price for
// Delta Reign's box. No forecast.
import Link from "next/link";
import { CALENDAR_TYPES } from "@/lib/data";
import { money } from "@/lib/format";
import { PRODUCT_RELEASES } from "@/lib/product-releases";
import type { RegionInfo } from "@/lib/regions";
import { formatRelease } from "@/lib/release";
import { storyBars, storyFigures, storyShelf, storyTimeline, type StoryStop } from "@/lib/story";
import type { GuideData } from "./data";
import { GUIDE_BY_SLUG } from "./index";
import { Decisions, GuideBody, guideHref, Lede, linesFor, LiveBlock, NextLinks, OnDay, PriceTable, Prose, setHref, setOf, whereToBuy, type BodyProps, type GuideOutline } from "./kit";

const GUIDE = GUIDE_BY_SLUG.get("pokemon-tcg-2027-release-dates")!;
const LINK = "font-semibold text-brand hover:underline";

/** Product photos (TCGplayer's own ids) and what we add to a dated product's line. */
const EXTRA: Readonly<Record<string, { photo?: number; note?: string }>> = {
  "valentines-box-2027": { photo: 735297, note: "Shops took orders and closed them again weeks ago, so look for a restock rather than a preorder." },
  "pokemon-day-2027-collection": { note: "Made for Pokémon Day on 27 February, and in shops four weeks before it." },
};

/** Delta Reign's cheapest US shop price in cents, around its release on 6 November 2026. */
export const DELTA_REIGN_BOX = [
  { day: "31 October", cents: 19990, note: "6 days before release, 23 shops" },
  { day: "6 November", cents: 17999, note: "release day, 48 shops" },
  { day: "20 November", cents: 16997, note: "2 weeks after, 76 shops" },
  { day: "12 December", cents: 14999, note: "5 weeks after, 80 shops" },
  { day: "29 December", cents: 15999, note: "7 weeks after, 91 shops" },
];

/** The cheapest US shop price of the year's main-set boxes: 31 October and 29 December 2026. */
export const YEAR_BOXES = [
  { code: "me5", then: 16499, now: 16995, shops: 82 },
  { code: "me4", then: 16164, now: 15999, shops: 62 },
  { code: "me6", then: 19990, now: 15999, shops: 91 },
  { code: "me3", then: 16499, now: 15995, shops: 74 },
];

const Story = ({ html }: { html: string }) => <div className="my-6" dangerouslySetInnerHTML={{ __html: html }} />;
const usd = (c: number) => money(c, "US");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function outline(r: RegionInfo, data: GuideData): GuideOutline {
  const fists = setOf("me7")!;
  const out = fists.releaseDate <= data.today;
  const lines = linesFor(data.bySet.me7, CALENDAR_TYPES, fists, !out);
  const box = lines.find((l) => l.label === "Booster Box")?.p ?? null;
  const own = PRODUCT_RELEASES.filter((p) => p.releaseDate.startsWith("2027-"));
  const stops: (StoryStop & { iso: string })[] = [
    ...own.map((p) => ({
      iso: p.releaseDate,
      when: formatRelease(p.releaseDate) ?? "",
      title: p.key === "valentines-box-2027" ? `<a href="${guideHref(r, "pokemon-valentines-box-where-to-buy")}">${esc(p.name)}</a>` : p.key === "pokemon-day-2027-collection" ? `<a href="${guideHref(r, "pokemon-day-2027-collection")}">${esc(p.name)}</a>` : esc(p.name),
      text: [p.contents ? `${esc(p.contents)}.` : "", p.msrpCents ? `US list price ${usd(p.msrpCents)}.` : "", EXTRA[p.key]?.note ?? "", `Source: <a href="${esc(p.source.url)}">${esc(p.source.label)}</a>.`].filter(Boolean).join(" "),
      photo: EXTRA[p.key]?.photo ? { src: EXTRA[p.key].photo!, alt: p.name } : undefined,
    })),
    {
      iso: fists.releaseDate,
      when: formatRelease(fists.releaseDate) ?? "",
      title: `<a href="${setHref(r, fists)}">Flowing Fists</a>, the first main set of 2027`,
      text: "Booster boxes, Elite Trainer Boxes and booster bundles. Prerelease events start on 23 January, two weeks earlier.",
      photo: { src: 735045, alt: "Flowing Fists booster box" },
    },
  ].sort((a, b) => a.iso.localeCompare(b.iso));

  return {
    intro: (
      <Lede>
        The first Pokémon TCG set of 2027 is <strong>Flowing Fists</strong>, out <strong>{formatRelease(fists.releaseDate)}</strong>.{" "}
        {box?.lowestPriceCents != null ? (
          <>
            Its cheapest booster box
            <OnDay iso={data.checked} /> is <strong>{money(box.lowestPriceCents, r.market)}</strong>.{" "}
          </>
        ) : null}
        Below are the {stops.length} releases with a date so far, and what happened to the last set’s price for people who waited.
      </Lede>
    ),
    sections: [
      {
        id: "dates",
        title: "Every 2027 release with a date",
        body: (
          <>
            <Story html={storyTimeline(stops)} />
            <Prose>
              <p>
                No English set after Flowing Fists had been announced on 29 December 2026. If a page gives you a name and a day for the summer or autumn sets, ask where it got
                them. Our <Link className={LINK} href={`/${r.region}/releases`}>release calendar</Link> adds each one when a distributor or the trade press prints it.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "flowing-fists",
        title: out ? "What Flowing Fists costs today" : "What a Flowing Fists preorder costs today",
        live: true,
        body: (
          <>
            <LiveBlock r={r} checked={data.checked}>
              <PriceTable r={r} caption={`Flowing Fists in ${r.inName} today: the cheapest booster box, Elite Trainer Box and booster bundle`} lines={lines} whereHead={out ? "In stock at" : "Open at"} />
            </LiveBlock>
            <Prose>
              <p>
                The first US shop listed the box on 19 November and by the next day two shops had it at {usd(19995)}. By 12 December thirteen shops had it, the cheapest at {usd(14997)}, and on
                29 December it stood at {usd(15995)} at 15 shops. The Elite Trainer Box went from {usd(10995)} on 20 November to {usd(5999)}. The set was still more than five weeks
                away.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "waiting",
        title: "Preorder or wait? What Delta Reign showed",
        body: (
          <>
            <Story
              html={storyFigures([
                { show: "$40", label: "less for a Delta Reign box on 29 December than six days before release" },
                { show: "$35", label: "less for its Elite Trainer Box over the same time" },
                { show: "23 → 91", label: "US shops with the box in stock" },
              ])}
            />
            <Story
              html={storyBars(
                "Delta Reign booster box, cheapest US shop on each day",
                DELTA_REIGN_BOX.map((x) => ({ label: x.day, value: x.cents, show: usd(x.cents), note: x.note })),
              )}
            />
            <Prose>
              <p>
                Delta Reign came out on 6 November 2026 and is the one set we have watched from preorder to shelf. A preordered box cost {usd(19990)} at the end of October. Five weeks after release you could have one for {usd(14999)}, and
                it stayed between that and {usd(15999)} for the rest of the month. The Elite Trainer Box fell further for its size, from {usd(8995)} to {usd(5499)}.
              </p>
              <p>
                The pattern in the numbers is shops, not time. Twenty-three shops had the box before release and ninety-one had it at the end of December. More shops with stock
                means more of them trying to be the cheapest. One set is not a rule, and a set that sells out behaves the other way, as the Valentine’s Box did.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "2026",
        title: "Where 2026’s booster boxes ended the year",
        body: (
          <>
            <Story html={storyShelf([
              { src: 692939, alt: "Pitch Black booster box", href: setHref(r, setOf("me5")!) },
              { src: 684444, alt: "Chaos Rising booster box", href: setHref(r, setOf("me4")!) },
              { src: 712094, alt: "Delta Reign booster box", href: setHref(r, setOf("me6")!) },
              { src: 672394, alt: "Perfect Order booster box", href: setHref(r, setOf("me3")!) },
              { src: 735045, alt: "Flowing Fists booster box", href: setHref(r, fists) },
            ])} />
            <Story
              html={storyBars(
                "Cheapest US shop price of a booster box on 29 December 2026",
                YEAR_BOXES.map((x) => ({ label: setOf(x.code)!.name, value: x.now, show: usd(x.now), before: x.then, beforeShow: `${usd(x.then)} on 31 October`, note: `${x.shops} shops in stock` })),
              )}
            />
            <Prose>
              <p>
                The four main sets of 2026 finished within ten dollars of each other. So if you are choosing between them, price is a poor tie-breaker: pick the set whose cards you
                want. Three of the four (all but Delta Reign) went as low as {usd(13999)} over Black Friday, and Perfect Order
                touched {usd(12294)} on 21 December. Neither price lasted the week.
              </p>
              <p>
                <Link className={LINK} href={guideHref(r, "pokemon-tcg-2026-in-sets")}>2026, set by set</Link> has today’s box, Elite Trainer Box and bundle for each, with 30th
                Celebration and Ascended Heroes, which never had a booster box.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "plan",
        title: "What we would do",
        body: (
          <>
            <Decisions
              rows={[
                { when: "You want to open Flowing Fists on day one", then: <>Preorder, from a shop that lets you cancel. Compare first: the cheapest preorder has moved between {usd(14997)} and {usd(19995)} in six weeks.</> },
                { when: "You do not mind waiting a month", then: "Set a price alert on the box and buy when more shops have it. That is what paid off with Delta Reign." },
                { when: "You want the Pokémon Day collection or the Valentine’s Box", then: "Do not wait for a lower price. Small seasonal boxes are made once and sell out; look for one at its list price." },
                { when: "A shop asks more than the list price", then: <>Check <Link className={LINK} href={guideHref(r, "pokemon-tcg-msrp")}>what it should cost</Link>. The US list prices in the dates above come from the source named beside each.</> },
              ]}
            />
            <NextLinks
              links={[
                { href: guideHref(r, "how-to-preorder-pokemon-tcg"), label: "How to preorder safely", icon: "arrow-right" },
                { href: guideHref(r, "flowing-fists-booster-box-vs-etb"), label: "Flowing Fists: box or ETB?", icon: "arrow-right" },
                { href: `/${r.region}/releases`, label: "Release calendar", icon: "calendar" },
              ]}
            />
          </>
        ),
      },
      {
        id: "faq",
        title: "Questions people ask",
        body: (
          <Prose>
            <h3>What is the first Pokémon set of 2027?</h3>
            <p>Flowing Fists, on 6 February 2027. Prerelease events start on 23 January.</p>
            <h3>What Pokémon set comes after Flowing Fists?</h3>
            <p>It had not been announced in English by 29 December 2026.</p>
            <h3>When does the Flowing Fists Build &amp; Battle Box come out?</h3>
            <p>On 20 February 2027, two weeks after the set. Players at a prerelease event get one earlier.</p>
            <h3>Is it cheaper to preorder Pokémon cards or wait?</h3>
            <p>
              With Delta Reign, waiting five weeks after release saved about {usd(5000)} on a booster box. Products made in small numbers can do the opposite and sell out.
            </p>
          </Prose>
        ),
      },
      whereToBuy(r, {
        tcg: { query: "Pokemon Flowing Fists", label: "Flowing Fists sealed" },
        links: [{ href: guideHref(r, "pokemon-day-2027-collection"), label: "Pokémon Day 2027 Collection" }],
      }),
    ],
  };
}

export function Body({ r, data }: BodyProps) {
  return <GuideBody data={data} guide={GUIDE} r={r} outline={outline(r, data)} />;
}
