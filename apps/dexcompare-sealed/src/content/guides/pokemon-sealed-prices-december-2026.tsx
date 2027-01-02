// Dated post: what sealed Pokémon prices did in December 2026. Every number is a fixed record worked out once on 2 Jan 2027 from
// data/public/price-history.json: the cheapest in-stock US store price on 2 December 2026 against 2 January 2027, booster boxes with
// three or more stores in stock on both days (30 English, 42 Japanese). "Up" and "down" mean by more than 1%; the change is the middle
// box's. Left out: Lost Origin, whose cheapest shop sold out, so its figure is a different shop's, not a price move. Nothing here says what prices will do.
import Link from "next/link";
import { money } from "@/lib/format";
import type { RegionInfo } from "@/lib/regions";
import { TYPE_BY_LABEL } from "@/lib/sealed-title";
import type { GuideData } from "./data";
import { newestReleased } from "./facts";
import { GUIDE_BY_SLUG } from "./index";
import { Decisions, GuideBody, guideHref, Lede, LiveBlock, NextLinks, Note, perPackOf, ProductTh, Prose, SetChips, StackTable, typeHref, whereToBuy, type BodyProps, type GuideOutline } from "./kit";

const GUIDE = GUIDE_BY_SLUG.get("pokemon-sealed-prices-december-2026")!;

interface Move {
  name: string;
  slug?: string;
  /** US dollars, 2 December 2026 and 2 January 2027. */
  from: number;
  to: number;
}
export const JAPANESE: readonly Move[] = [
  { name: "Mega Symphonia", slug: "mega-symphonia-m1s-japanese-booster-box", from: 73.99, to: 54.99 },
  { name: "Storm Emeralda", slug: "storm-emeralda-m6-japanese-booster-box", from: 79.95, to: 63 },
  { name: "30th Celebration (Japanese)", slug: "30th-celebration-m6a-japanese-booster-box", from: 144.99, to: 123.99 },
  { name: "Crimson Haze", slug: "crimson-haze-sv5a-japanese-booster-box", from: 109.95, to: 94.95 },
  { name: "VSTAR Universe", slug: "vstar-universe-s12a-japanese-booster-box", from: 199.99, to: 175 },
  { name: "Shiny Treasure ex", slug: "shiny-treasure-ex-sv4a-japanese-booster-box", from: 134.95, to: 119.95 },
  { name: "Inferno X", slug: "inferno-x-m2-japanese-booster-box", from: 104.99, to: 99.99 },
  { name: "Glory of Team Rocket", slug: "glory-of-team-rocket-sv10-japanese-booster-box", from: 94.99, to: 149.95 },
];
export const ENGLISH: readonly Move[] = [
  { name: "Twilight Masquerade", from: 300, to: 360 },
  { name: "Silver Tempest", from: 490, to: 549.99 },
  { name: "Paldea Evolved", from: 419.99, to: 465 },
  { name: "Perfect Order", from: 144.64, to: 159.99 },
  { name: "Pitch Black", from: 149.99, to: 164.99 },
  { name: "Journey Together", from: 179.99, to: 189.95 },
  { name: "Chaos Rising", from: 154.99, to: 159.99 },
  { name: "Destined Rivals", from: 359.99, to: 359.99 },
  { name: "Phantasmal Flames", from: 361.99, to: 338.91 },
  { name: "Delta Reign", from: 179.95, to: 159.98 },
  { name: "Flowing Fists (pre-order)", from: 179.95, to: 159.99 },
];
const usd = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
const change = (m: Move) => {
  const p = Math.round((m.to / m.from - 1) * 100);
  return p === 0 ? "No change" : `${p > 0 ? "Up" : "Down"} ${Math.abs(p)}%`;
};

function Moves({ r, rows, caption }: { r: RegionInfo; rows: readonly Move[]; caption: string }) {
  return (
    <div className="card my-6 overflow-hidden p-4 sm:p-5">
      <StackTable
        caption={caption}
        head={["Booster box", "2 December", "2 January", "Change"]}
        rows={rows.map((m) => ({
          key: m.name,
          // The pages are linked where the US numbers are: another region may not list the same box.
          th: m.slug && r.region === "us" ? <Link href={`/us/p/${m.slug}`} prefetch={false} className="font-semibold hover:text-brand hover:underline">{m.name}</Link> : <span className="font-semibold">{m.name}</span>,
          cells: [<span key="f">{usd(m.from)}</span>, <span key="t">{usd(m.to)}</span>, <span key="c" className="font-semibold">{change(m)}</span>],
        }))}
      />
      <p className="mt-3 text-xs leading-5 text-muted">US dollars. The cheapest in-stock price at a US store on each day, before postage. Source: DexCompare’s daily price record.</p>
    </div>
  );
}

export function outline(r: RegionInfo, data: GuideData): GuideOutline {
  const packs = data.cards
    .flatMap((p) => {
      const { perPack } = perPackOf(p);
      return perPack == null ? [] : [{ p, perPack }];
    })
    .sort((a, b) => a.perPack - b.perPack);
  return {
    intro: (
      <Lede>
        <strong>Japanese booster boxes got cheaper in December 2026 and English ones got dearer.</strong> The middle Japanese box fell 5% in US stores between 2 December and 2 January, and 29 of 42
        went down. The middle English box rose 3%, and 17 of 30 went up.
      </Lede>
    ),
    sections: [
      {
        id: "the-split",
        title: "Two markets, going opposite ways",
        body: (
          <>
            <Prose>
              <p>
                We write down the cheapest in-stock price of every sealed Pokémon product every day. For this post we took every booster box that at least three US stores had in stock on both 2
                December and 2 January, and compared the two days.
              </p>
            </Prose>
            <div className="card my-6 overflow-hidden p-4 sm:p-5">
              <StackTable
                caption="US booster box prices, 2 December 2026 to 2 January 2027"
                head={["Boxes", "Compared", "Down", "Flat", "Up", "Middle box"]}
                rows={[
                  { key: "ja", th: <span className="font-semibold">Japanese</span>, cells: ["42", "29", "7", "6", "Down 5%"].map((c, i) => <span key={i}>{c}</span>) },
                  { key: "en", th: <span className="font-semibold">English</span>, cells: ["30", "5", "8", "17", "Up 3%"].map((c, i) => <span key={i}>{c}</span>) },
                ]}
              />
            </div>
            <Prose>
              <p>
                That is a tidy split for one month. TCGplayer’s own market price, which comes from sales and not from shop listings, leans the same way but more gently: 33 of 57 Japanese boxes
                went down, and 30 of 49 English ones went up.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "japanese",
        title: "Japanese boxes: what fell, and the one that didn’t",
        body: (
          <>
            <Moves r={r} rows={JAPANESE} caption="Japanese Pokémon booster boxes in US stores, 2 December 2026 and 2 January 2027" />
            <Prose>
              <p>
                Mega Symphonia lost a quarter of its price and is now one of the cheaper ways to open a full box of anything. It isn’t only the new sets, either. VSTAR Universe and Shiny Treasure
                ex are years old, and both fell by more than a tenth.
              </p>
              <p>
                Glory of Team Rocket is the odd one out. It rose by more than half, the biggest move in either table. One box going the other way from 29 others is a good reason to look at the
                box you want and not at the average.
              </p>
              <p>
                A Japanese box holds fewer packs than an English one and the packs hold fewer cards, so don’t compare the prices side by side. Our{" "}
                <Link href={`/${r.region}/japanese`}>Japanese page</Link> lists what each box is and what it costs in {r.inName} today.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "english",
        title: "English boxes: older sets climbed, the newest two fell",
        body: (
          <>
            <Moves r={r} rows={ENGLISH} caption="English Pokémon booster boxes in US stores, 2 December 2026 and 2 January 2027" />
            <Prose>
              <p>
                The big rises are in sets that have been out for two years or more. Twilight Masquerade went from $300 to $360. Silver Tempest and Paldea Evolved each put on more than $40. When
                the cheapest shop sells its last box, the next shop’s price becomes the cheapest, and for older sets there are fewer shops left to choose from.
              </p>
              <p>
                Delta Reign, the newest set on the shelves, went the other way and is $20 cheaper than it was a month ago. Flowing Fists isn’t out yet and its pre-order price came down by the same
                amount. Shops compete hardest on the set everybody is asking for.
              </p>
              <p>
                Destined Rivals did nothing at all. It cost $359.99 on both days.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "other-countries",
        title: "Was it the same outside the US?",
        body: (
          <>
            <Prose>
              <p>
                Partly. Australia saw the same slide in Japanese boxes: 20 of the 35 we could compare went down and 2 went up, and the middle one fell 3%. In the UK 15 of 36 went down and 5 went
                up, though the middle box didn’t move. Canada was flat.
              </p>
              <p>
                The rise in English boxes looks American. The middle English box was unchanged in Australia and Canada. In the UK it fell 3%, from only eight boxes, so don’t lean on that one.
              </p>
            </Prose>
            <Note>
              Each country was compared in its own currency, with its own shops. We never convert a price to compare it with another country’s.
            </Note>
          </>
        ),
      },
      {
        id: "what-to-do",
        title: "What we’d do with this",
        body: (
          <>
            <Decisions
              rows={[
                { when: "You want a Japanese box to open", then: <>December was kind to you. Check the box you want against its chart, then buy when you’re ready. There’s no sign of a rush.</> },
                { when: "You want an older English set", then: <>Waiting cost money in December. If you have already decided, decide on a price too and set an alert at it.</> },
                { when: "You want Delta Reign", then: <>It is cheaper than a month ago and plenty of shops have it. Compare the price per pack before you choose between a box and a bundle.</> },
                { when: "You’re looking at a Flowing Fists pre-order", then: <>The early prices were the high ones this time. Pick a shop that lets you cancel.</> },
              ]}
            />
            <Prose>
              <p>
                One month is one month. Prices that rose in December can fall in January, and we can’t tell you which ones will. What we can do is show you today’s, which are on the{" "}
                <Link href={typeHref(r, "booster-box")}>booster box page</Link>, and what moved this week, which is on <Link href={`/${r.region}/price-moves`}>price moves</Link>. The <Link href={`/${r.region}/tools/value-checker`}>value checker</Link> tells you whether a price you’ve been offered is a fair one.
              </p>
            </Prose>
            <NextLinks
              links={[
                { href: typeHref(r, "booster-box"), label: "Today’s booster box prices", icon: "tag" },
                { href: `/${r.region}/japanese`, label: "Japanese boxes", icon: "arrow-right" },
                { href: guideHref(r, "cheapest-pokemon-booster-box"), label: "The cheapest booster box", icon: "arrow-right" },
              ]}
            />
          </>
        ),
      },
      {
        id: "today",
        title: "What a pack costs today",
        live: true,
        body: (
          <>
            <Prose>
              <p>The tables above are a record of December and won’t change. This one is today’s: the cheapest way to buy each kind of product in {r.inName}, by price per pack, from any English set that’s out.</p>
            </Prose>
            <LiveBlock
              r={r}
              checked={data.checked}
              footer={
                <Link href={`/${r.region}/cheapest-packs`} prefetch={false} className="font-semibold text-brand hover:underline">
                  Every set, by price per pack →
                </Link>
              }
            >
              {packs.length ? (
                <StackTable
                  caption={`The lowest price per pack of each product type in ${r.inName} today`}
                  head={["Product", "Price", "Per pack"]}
                  rows={packs.map(({ p, perPack }) => ({
                    key: p.slug,
                    type: TYPE_BY_LABEL.get(p.productType)?.key,
                    th: <ProductTh r={r} label={p.name} p={p} />,
                    cells: [
                      <span key="p">{money(p.lowestPriceCents, r.market)}</span>,
                      <span key="pp" className="font-semibold">
                        {money(perPack, r.market)}
                      </span>,
                    ],
                  }))}
                />
              ) : (
                <p className="text-sm text-muted">No product with a fixed pack count is in stock at the stores we compare in {r.inName} right now.</p>
              )}
            </LiveBlock>
            <SetChips r={r} listed={data.listedSets} sets={newestReleased(data.today, 4)} />
          </>
        ),
      },
      {
        id: "method",
        title: "How we counted",
        body: (
          <Prose>
            <p>
              A box counts only if three or more US stores had it in stock on both days, so one shop’s odd price can’t swing it. Up and down mean by more than 1%. The middle box is the median: half
              did better and half did worse. Marketplaces and postage are left out.
            </p>
            <p>
              We left one box out by hand. Lost Origin’s cheapest price jumped from $229.99 to $799.99, because the cheap shop sold out and the next one asks far more. That says nothing about what
              the box is worth, and putting it in a table of price moves would mislead you.
            </p>
          </Prose>
        ),
      },
      whereToBuy(r, {
        tcg: { query: "Booster Box", label: "Pokémon booster boxes" },
        links: [{ href: `/${r.region}/cheapest-packs`, label: "Cheapest per pack" }],
      }),
    ],
  };
}

export function Body({ r, data }: BodyProps) {
  return <GuideBody data={data} guide={GUIDE} r={r} outline={outline(r, data)} />;
}
