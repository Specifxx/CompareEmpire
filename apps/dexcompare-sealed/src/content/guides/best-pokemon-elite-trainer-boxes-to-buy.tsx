// Best Pokémon Elite Trainer Boxes to Buy Right Now (2026-12-23): the Elite Trainer Boxes several of the country's stores have in stock,
// ranked by today's price per pack (ranked.ts), because their pack count differs from set to set, and a pick for each reason people buy
// one. The booster box guide's twin; what is inside the box is whats-in-a-pokemon-elite-trainer-box's subject.
import Link from "next/link";
import { bestAnswer } from "@/lib/answer-lines";
import { money, plural } from "@/lib/format";
import type { RegionInfo } from "@/lib/regions";
import { formatRelease } from "@/lib/release";
import { usMsrpCents } from "@/lib/rrp";
import type { GuideData } from "./data";
import { andList, newestReleased, packsBySeries, specialEtbSets } from "./facts";
import { GUIDE_BY_SLUG } from "./index";
import { Decisions, GuideBody, guideHref, Lede, LiveBlock, Prose, productHref, whereToBuy, type BodyProps, type GuideOutline } from "./kit";
import { bestFacts, rankedPlan, TOP } from "./ranked";
import { firstCost, howSection, priceAt, questionsSection, RankTable, rule, topSections, typicalSection, type Ctx } from "./ranked-kit";

const GUIDE = GUIDE_BY_SLUG.get("best-pokemon-elite-trainer-boxes-to-buy")!;

export function outline(r: RegionInfo, data: GuideData): GuideOutline {
  const plan = rankedPlan("etb", data);
  const ctx: Ctx = { r, data, plan };
  const [best] = plan.ranking;
  const next = plan.preorders[0];
  const center = plan.center[0];
  const noBox = plan.ranking.filter((x) => x.set.noBoosterBox).slice(0, TOP);
  const box = rankedPlan("box", data).ranking[0];
  const each = (cents: number) => money(Math.round(cents), r.market);
  const counts = plan.ranking.map((x) => x.packs);
  const [few, many] = [Math.min(...counts), Math.max(...counts)];
  const five = plan.ranking.slice(0, 5).map((x) => x.cents);
  const current = newestReleased(data.today, 1, (s) => !s.noBoosterBox)[0];
  const msrp = r.market === "US" && current ? { etb: usMsrpCents("etb", current.code), center: usMsrpCents("pc-etb", current.code) } : null;
  const [series, before] = packsBySeries("etb");
  const special = specialEtbSets().filter((x) => x.packs != null);

  return {
    answer: bestAnswer("Elite Trainer Box", r, bestFacts(plan, data, r.market), data.checked),
    ranking: plan.ranking.map((x) => x.p),
    products: [],
    intro: (
      <Lede>
        {rule(ctx, `An Elite Trainer Box holds ${counts.length && few < many ? `${few} ${many - few === 1 ? "or" : "to"} ${many} packs depending on the set` : "a different number of packs in some sets"}, so we rank them by the price of one pack.`)}
      </Lede>
    ),
    sections: [
      ...topSections(ctx),
      ...(noBox.length > 1
        ? [
            {
              id: "no-booster-box",
              title: "Sets you can’t buy as a booster box",
              live: true,
              body: (
                <>
                  <Prose>
                    <p>
                      Some sets were only ever sold in Elite Trainer Boxes, bundles, tins and collections. If you want one of those, start here: their Elite Trainer Boxes in stock at {plan.need} or more{" "}
                      {r.adjective} stores today, cheapest per pack first.
                    </p>
                  </Prose>
                  <LiveBlock r={r} checked={data.checked}>
                    <RankTable r={r} rows={noBox} kind="etb" places={false} caption={`Elite Trainer Boxes of Pokémon sets without a booster box in ${r.inName} today`} />
                  </LiveBlock>
                </>
              ),
            },
          ]
        : []),
      {
        id: "which-one",
        title: "Which Elite Trainer Box is right for you?",
        body: (
          <Decisions
            rows={[
              {
                when: "You only care about the packs",
                then: (
                  <>
                    {best && box && box.each < best.each ? `A booster box costs less per pack: ${each(box.each)} against ${each(best.each)} today. ` : "Compare the price per pack with a booster box first. "}
                    <Link href={guideHref(r, "best-pokemon-booster-boxes-to-buy")} prefetch={false}>
                      The best booster boxes
                    </Link>
                    .
                  </>
                ),
              },
              {
                when: "It’s a present",
                then: (
                  <>
                    Any of the first few on the list. Packs, sleeves, dice, energy cards, condition markers and a box to keep cards in come together.{" "}
                    <Link href={guideHref(r, "whats-in-a-pokemon-elite-trainer-box")} prefetch={false}>
                      Everything inside one
                    </Link>
                    .
                  </>
                ),
              },
              {
                when: "You want the stamped promo card",
                then: (
                  <>
                    The Pokémon Center version, which also has extra packs
                    {center ? (
                      <>
                        :{" "}
                        <Link href={productHref(r, center.p)} prefetch={false}>
                          {center.set.name}
                        </Link>{" "}
                        is {each(center.cents)} today
                      </>
                    ) : null}
                    .{" "}
                    <Link href={guideHref(r, "pokemon-center-etb-vs-elite-trainer-box")} prefetch={false}>
                      What the extra money buys
                    </Link>
                    .
                  </>
                ),
              },
              {
                when: "You want one particular card",
                then: (
                  <>
                    Buy that card. The packs inside are random and promise none of them.{" "}
                    <Link href={`/${r.region}/chase-cards`} prefetch={false}>
                      The dearest cards of each set
                    </Link>{" "}
                    shows what they go for on their own.
                  </>
                ),
              },
              ...(next
                ? [
                    {
                      when: "You’d rather have the next set",
                      then: (
                        <>
                          {next.set.name} comes out on {formatRelease(next.set.releaseDate)}.{" "}
                          <Link href={productHref(r, next.p)} prefetch={false}>
                            Its Elite Trainer Box
                          </Link>{" "}
                          is {each(next.cents)} on pre-order today.
                        </>
                      ),
                    },
                  ]
                : []),
            ]}
          />
        ),
      },
      ...typicalSection(ctx),
      howSection(ctx),
      questionsSection([
        ...(best
          ? [
              {
                q: "What is the best Pokémon Elite Trainer Box to buy right now?",
                a: `By price per pack, ${best.p.name}: ${priceAt(ctx, best)}, or ${each(best.each)} for each of its ${best.packs} packs, in stock at ${plural(best.p.inStockStores, `${r.adjective} store`)}.`,
              },
              {
                q: "What should an Elite Trainer Box cost?",
                a: `${msrp?.etb ? `The US MSRP is ${each(msrp.etb)} for a current set${msrp.center ? `, and ${each(msrp.center)} for the Pokémon Center version` : ""}. ` : ""}${firstCost(ctx, five)}`,
              },
            ]
          : []),
        {
          q: "How many packs are in an Elite Trainer Box?",
          a: (
            <>
              {series ? `${series.packs} in ${andList(series.series)} sets${before ? `, ${before.packs} in ${andList(before.series.slice(0, 3))} ones` : ""}. ` : ""}
              {special.length > 0 && `A few sets are different: ${andList(special.slice(0, 3).map((x) => `${x.set.name} has ${x.packs}`))}. `}
              <Link href={guideHref(r, "how-many-packs-in-pokemon-products")} prefetch={false}>
                How many packs every product holds
              </Link>
              .
            </>
          ),
        },
        {
          q: "Is an Elite Trainer Box or a booster box better?",
          a: (
            <>
              {best && box
                ? `For packs, ${box.each < best.each ? "a booster box" : "an Elite Trainer Box today"}: the best booster box comes to ${each(box.each)} a pack and the best Elite Trainer Box to ${each(best.each)}. `
                : "For packs alone, compare the price per pack. "}
              The Elite Trainer Box costs less in all and adds sleeves, dice, energy cards and a storage box.{" "}
              <Link href={guideHref(r, "pokemon-booster-box-vs-etb-value")} prefetch={false}>
                The two side by side, set by set
              </Link>
              .
            </>
          ),
        },
        ...(next
          ? [
              {
                q: `Should I wait for ${next.set.name}?`,
                a: `It comes out on ${formatRelease(next.set.releaseDate)}, and its Elite Trainer Box is ${each(next.cents)} on pre-order today${best ? `, against ${each(best.cents)} for the one at the top of this list` : ""}. To open packs now, buy one that is in stock. For the new cards, pre-order, and check first whether the store charges you now or when it ships.`,
              },
            ]
          : []),
        {
          q: "Do these prices include shipping?",
          a: "No. They are the sellers’ own listed prices. On a box’s own page you can compare the price with shipping added, for every store whose rates we know.",
        },
      ]),
      whereToBuy(r, {
        tcg: { query: "Elite Trainer Box", label: "Pokémon Elite Trainer Boxes" },
        links: [
          { href: guideHref(r, "best-pokemon-booster-boxes-to-buy"), label: "Best booster boxes to buy" },
          { href: guideHref(r, "how-to-avoid-resealed-pokemon-products"), label: "How to spot a resealed box" },
        ],
      }),
    ],
  };
}

export function Body({ r, data }: BodyProps) {
  return <GuideBody data={data} guide={GUIDE} r={r} outline={outline(r, data)} />;
}
