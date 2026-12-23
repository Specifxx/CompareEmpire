// Best Pokémon Booster Boxes to Buy Right Now (2026-12-23): the booster boxes several of the country's stores have in stock, ranked by
// today's price per pack (ranked.ts), and a pick for each reason people buy one. The list is redone from the prices at every read; the
// words around it are ours. "Cheapest Pokémon booster box" (its neighbour) answers the lowest price set by set and what a box costs.
import Link from "next/link";
import { bestAnswer } from "@/lib/answer-lines";
import { money, plural } from "@/lib/format";
import type { RegionInfo } from "@/lib/regions";
import { formatRelease } from "@/lib/release";
import { usMsrpCents } from "@/lib/rrp";
import type { GuideData } from "./data";
import { andList, fixedPacks, newestReleased, setsWithoutBox } from "./facts";
import { GUIDE_BY_SLUG, guideFor } from "./index";
import { Decisions, GuideBody, guideHref, Lede, Prose, productHref, typeHref, whereToBuy, type BodyProps, type GuideOutline } from "./kit";
import { bestFacts, rankedPlan } from "./ranked";
import { firstCost, howSection, priceAt, questionsSection, rule, topSections, typicalSection, type Ctx } from "./ranked-kit";

const GUIDE = GUIDE_BY_SLUG.get("best-pokemon-booster-boxes-to-buy")!;

export function outline(r: RegionInfo, data: GuideData): GuideOutline {
  const plan = rankedPlan("box", data);
  const ctx: Ctx = { r, data, plan };
  const packs = fixedPacks("booster-box") ?? 36;
  const [best] = plan.ranking;
  const next = plan.preorders[0];
  const chase = plan.picks.find((k) => k.key === "chase")?.x;
  const etb = rankedPlan("etb", data).ranking[0];
  const each = (cents: number) => money(Math.round(cents), r.market);
  const five = plan.ranking.slice(0, 5).map((x) => x.cents);
  const last = plan.ranking[plan.ranking.length - 1];
  const current = newestReleased(data.today, 1, (s) => !s.noBoosterBox)[0];
  const msrp = r.market === "US" && current ? usMsrpCents("booster-box", current.code) : null;
  const etbGuide = guideFor("best-pokemon-elite-trainer-boxes-to-buy", r.region) ?? guideFor("best-pokemon-elite-trainer-boxes-australia", r.region);

  return {
    answer: bestAnswer("booster box", r, bestFacts(plan, data, r.market), data.checked),
    ranking: plan.ranking.map((x) => x.p),
    products: [],
    intro: <Lede>{rule(ctx, `Every booster box here holds ${packs} packs of one set, so we rank them by the price of one pack.`)}</Lede>,
    sections: [
      ...topSections(ctx),
      {
        id: "which-one",
        title: "Which box is right for you?",
        body: (
          <Decisions
            rows={[
              {
                when: "You want the most packs for your money",
                then: best ? (
                  <>
                    The top of the list:{" "}
                    <Link href={productHref(r, best.p)} prefetch={false}>
                      {best.p.name}
                    </Link>
                    , {each(best.each)} a pack today.
                  </>
                ) : (
                  <>
                    <Link href={`/${r.region}/cheapest-packs`} prefetch={false}>
                      Today&rsquo;s cheapest packs
                    </Link>
                    , whatever they come in.
                  </>
                ),
              },
              {
                when: "You want one particular card",
                then: (
                  <>
                    Buy that card. A box is {packs} random packs and promises none of them.{" "}
                    <Link href={`/${r.region}/chase-cards`} prefetch={false}>
                      The dearest cards of each set
                    </Link>{" "}
                    shows what they go for on their own.
                  </>
                ),
              },
              {
                when: "It’s a present, or a first box",
                then: (
                  <>
                    An Elite Trainer Box. It has fewer packs, but sleeves, dice, energy cards and a storage box come with them.{" "}
                    <Link href={etbGuide ? guideHref(r, etbGuide.slug) : typeHref(r, "etb")} prefetch={false}>
                      {etbGuide ? "The best Elite Trainer Boxes" : "Elite Trainer Boxes today"}
                    </Link>
                    .
                  </>
                ),
              },
              {
                when: "You only want a few packs",
                then: (
                  <>
                    A bundle or loose packs.{" "}
                    <Link href={guideHref(r, "cheapest-way-to-buy-pokemon-packs")} prefetch={false}>
                      Which product has the cheapest pack today
                    </Link>
                    .
                  </>
                ),
              },
              {
                when: "You want several boxes of one set",
                then: (
                  <>
                    A sealed case holds six.{" "}
                    <Link href={guideHref(r, "pokemon-case-vs-booster-boxes")} prefetch={false}>
                      A case against six single boxes
                    </Link>
                    , set by set.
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
                            Its booster box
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
                q: "What is the best Pokémon booster box to buy right now?",
                a: `By price per pack, ${best.p.name}: ${priceAt(ctx, best)}, or ${each(best.each)} a pack, in stock at ${plural(best.p.inStockStores, `${r.adjective} store`)}.${
                  chase ? ` For a bigger chase card, ${chase.p.name} is ${each(chase.cents)}.` : ""
                }`,
              },
              {
                q: "What should a Pokémon booster box cost?",
                a: `${msrp ? `The US MSRP of a box from a current set is ${each(msrp)}. ` : ""}${firstCost(ctx, five)} ${last !== best ? `The dearest one ranked, ${last.p.name}, is ${each(last.cents)}.` : ""}`.trim(),
              },
            ]
          : []),
        {
          q: "How many packs are in a booster box?",
          a: (
            <>
              {packs}, all from the same set. Some sets never had one: {andList(setsWithoutBox().slice(0, 5).map((s) => s.name))} are the newest of those.{" "}
              <Link href={guideHref(r, "how-many-packs-in-pokemon-products")} prefetch={false}>
                How many packs every product holds
              </Link>
              .
            </>
          ),
        },
        {
          q: "Is a booster box better value than an Elite Trainer Box?",
          a: (
            <>
              {best && etb
                ? `For packs alone, ${best.each < etb.each ? "yes" : "not today"}: the best box comes to ${each(best.each)} a pack and the best Elite Trainer Box to ${each(etb.each)}. `
                : "For packs alone, compare the price per pack. "}
              An Elite Trainer Box adds sleeves, dice, energy cards and a storage box.{" "}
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
                a: `It comes out on ${formatRelease(next.set.releaseDate)}, and its booster box is ${each(next.cents)} on pre-order today${best ? `, against ${each(best.cents)} for the box at the top of this list` : ""}. To open packs now, buy a box that is in stock. For the new cards, pre-order, and check first whether the store charges you now or when it ships.`,
              },
            ]
          : []),
        {
          q: "Do these prices include shipping?",
          a: "No. They are the sellers’ own listed prices. On a box’s own page you can compare the price with shipping added, for every store whose rates we know.",
        },
      ]),
      whereToBuy(r, {
        tcg: { query: "Booster Box", label: "Pokémon booster boxes" },
        links: [
          { href: guideHref(r, "cheapest-pokemon-booster-box"), label: "Cheapest booster box of every set" },
          { href: guideHref(r, "how-to-avoid-resealed-pokemon-products"), label: "How to spot a resealed box" },
        ],
      }),
    ],
  };
}

export function Body({ r, data }: BodyProps) {
  return <GuideBody data={data} guide={GUIDE} r={r} outline={outline(r, data)} />;
}
