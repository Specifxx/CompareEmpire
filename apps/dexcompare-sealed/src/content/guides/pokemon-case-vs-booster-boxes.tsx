// Guide: is a sealed Pokémon case cheaper than the same number of single boxes? (2026-12-22). What a case of each product holds, then
// the sum with today's prices: the cheapest open case against its count of the cheapest open single, set by set. Case counts are the
// ones stores print on their own listings (DA Card World, Blackwolf Collectibles, Burbank Cards, read 22 December 2026) and the ones
// sealed-title.ts holds a case listing to.
import Link from "next/link";
import type { ProductCardData } from "@/lib/data";
import { money, plural } from "@/lib/format";
import { packsFor } from "@/lib/packs";
import type { RegionInfo } from "@/lib/regions";
import type { GuideData } from "./data";
import { GUIDE_BY_SLUG } from "./index";
import { Checklist, Decisions, GuideBody, guideHref, Lede, LiveBlock, Note, OnDay, productHref, Prose, setOf, StackTable, typeHref, whereToBuy, type BodyProps, type GuideOutline, type GuideSection } from "./kit";

const GUIDE = GUIDE_BY_SLUG.get("pokemon-case-vs-booster-boxes")!;

/** The three cases with a fixed count: the case's type, its single product, and how many it holds. */
export const CASES = [
  { type: "Booster Box Case", single: "Booster Box", units: 6, key: "booster-box-case", singleKey: "booster-box", many: "booster boxes" },
  { type: "Elite Trainer Box Case", single: "Elite Trainer Box", units: 10, key: "etb-case", singleKey: "etb", many: "Elite Trainer Boxes" },
  { type: "Booster Bundle Case", single: "Booster Bundle", units: 25, key: "booster-bundle-case", singleKey: "booster-bundle", many: "booster bundles" },
] as const;

export interface CaseSum {
  code: string;
  units: number;
  casePrice: number;
  caseProduct: ProductCardData;
  single: ProductCardData;
  /** The single's price times the count, minus the case: above zero, the case is cheaper. */
  saves: number;
}

/** The sums we can do today for one kind of case: only sets with both the case and the single open. */
export function caseSums(data: Pick<GuideData, "sets" | "bySet">, c: (typeof CASES)[number]): CaseSum[] {
  return data.sets.flatMap((code) => {
    const caseProduct = data.bySet[code]?.find((p) => p.productType === c.type && p.lowestPriceCents);
    const single = data.bySet[code]?.find((p) => p.productType === c.single && p.lowestPriceCents);
    if (!caseProduct || !single) return [];
    const casePrice = caseProduct.lowestPriceCents!;
    return [{ code, units: c.units, casePrice, caseProduct, single, saves: single.lowestPriceCents! * c.units - casePrice }];
  });
}

/** Today's answer in a sentence, from the sums alone. */
export function caseVerdict(sums: readonly CaseSum[], r: Pick<RegionInfo, "inName">): string {
  if (!sums.length) return `No set has both a case and its single box in stock in ${r.inName} right now, so there is no sum to do today.`;
  const cheaper = sums.filter((s) => s.saves > 0).length;
  const n = `${sums.length} ${sums.length === 1 ? "case" : "cases"} we can compare in ${r.inName} today`;
  if (cheaper === 0) return sums.length === 1 ? `The one case we can compare in ${r.inName} today is no cheaper than buying the same boxes one by one.` : `None of the ${n} is cheaper than buying the same boxes one by one.`;
  if (cheaper === sums.length) return sums.length === 1 ? `The one case we can compare in ${r.inName} today is cheaper than buying the same boxes one by one.` : `All ${n} are cheaper than buying the same boxes one by one.`;
  return `${cheaper} of the ${n} ${cheaper === 1 ? "is" : "are"} cheaper than buying the same boxes one by one.`;
}

export function outline(r: RegionInfo, data: GuideData): GuideOutline {
  const m = (c: number) => money(c, r.market);
  const groups = CASES.map((c) => ({ c, sums: caseSums(data, c) }));
  const all = groups.flatMap((g) => g.sums);
  // The saving the opening names: only a case two sellers have. One shop's lone price is the likeliest to be wrong.
  const backed = all.filter((s) => s.caseProduct.inStockStores + (s.caseProduct.marketplaceOpen ? 1 : 0) > 1);
  const best = backed.length ? backed.reduce((a, b) => (b.saves > a.saves ? b : a)) : null;
  const packs = (c: (typeof CASES)[number]) => (packsFor(c.singleKey, "me6") ?? 0) * c.units;
  const ex = groups[0].sums[0] ?? all[0] ?? null;
  const exMany = ex ? CASES.find((c) => c.type === ex.caseProduct.productType)!.many : "";

  const sections: GuideSection[] = [
    {
      id: "how-many",
      title: "How many boxes are in a Pokémon case?",
      body: (
        <>
          <Prose>
            <p>A case is the sealed carton a store receives from its distributor. For recent Pokémon sets, the counts are:</p>
          </Prose>
          <div className="card my-6 px-4 py-2 sm:px-5 sm:py-3">
            <StackTable
              caption="What a sealed Pokémon case holds, by product"
              head={["Case", "Holds", "Packs in all"]}
              rows={CASES.map((c) => ({
                key: c.key,
                type: c.key,
                th: (
                  <Link href={typeHref(r, c.key)} prefetch={false} className="font-semibold text-ink hover:text-brand hover:underline">
                    {c.type}
                  </Link>
                ),
                cells: [<span key="u">{c.units} {c.many}</span>, <span key="p">{packs(c)}</span>],
              }))}
            />
          </div>
          <Prose>
            <p>
              Pack counts are for Mega Evolution sets, where an Elite Trainer Box holds {packsFor("etb", "me6")} packs. Some stores also sell a smaller, 10-bundle carton as “a case”, so read the
              count in the listing before you pay. If it doesn’t give one, ask.
            </p>
          </Prose>
          <Note>Counts are from stores’ own case listings, read on 22 December 2026: DA Card World, Blackwolf Collectibles and Burbank Cards.</Note>
        </>
      ),
    },
    {
      id: "case-vs-singles",
      title: `Case price against single boxes in ${r.inName} today`,
      live: true,
      body: (
        <>
          <Prose>
            <p>
              For each set, we take the cheapest case in stock or on pre-order and set it against the same number of single boxes at the cheapest store. <strong>{caseVerdict(all, r)}</strong>
            </p>
          </Prose>
          <LiveBlock r={r} checked={data.checked}>
            {groups.map(({ c, sums }) => (
              <div key={c.key} className="py-3">
                <h3 className="mb-2 font-semibold text-ink">
                  {c.type} ({c.units})
                </h3>
                {sums.length ? (
                  <StackTable
                    caption={`${c.type} against ${c.units} single ${c.many} in ${r.inName} today, by set`}
                    head={["Set", "Case", `${c.units} singles`, "Cheaper"]}
                    rows={sums.map((s) => ({
                      key: s.code,
                      th: (
                        <Link href={productHref(r, s.caseProduct)} prefetch={false} className="font-semibold text-ink hover:text-brand hover:underline">
                          {setOf(s.code)?.name ?? s.code}
                        </Link>
                      ),
                      cells: [
                        <span key="c">{m(s.casePrice)}</span>,
                        <span key="s" className="flex flex-col">
                          <span>{m(s.single.lowestPriceCents! * s.units)}</span>
                          <span className="text-xs text-muted">{m(s.single.lowestPriceCents!)} each</span>
                        </span>,
                        <span key="d" className="font-semibold">{s.saves > 0 ? `Case, by ${m(s.saves)}` : s.saves === 0 ? "Same price" : `Singles, by ${m(-s.saves)}`}</span>,
                      ],
                    }))}
                  />
                ) : (
                  <p className="text-sm leading-6 text-muted">No set has both this case and its single product in stock in {r.inName} right now.</p>
                )}
              </div>
            ))}
          </LiveBlock>
          <p className="text-xs leading-5 text-muted">
            Listed prices, before shipping.
            {r.market === "US" && <> One US store’s cases are left out of this comparison: they are listed far below every other store’s, and we are still checking them.</>}
          </p>
          <Prose>
            <p>
              Two things can change the answer. The cheapest store may limit how many you can buy, so {ex ? `${ex.units} at that price` : "a full case’s worth"} might mean two or three stores. And
              delivery adds up: one heavy carton from one store can cost less to send than several parcels.
            </p>
          </Prose>
        </>
      ),
    },
    {
      id: "the-sum",
      title: "How to do the sum yourself",
      body: (
        <Prose>
          <ol>
            <li>Divide the case price by the number of boxes in it.</li>
            <li>Compare that with the cheapest single box you can really buy, not the first one you see.</li>
            <li>Add delivery to both sides.</li>
          </ol>
          {ex && (
            <p>
              Take {setOf(ex.code)?.name}. The cheapest case is {m(ex.casePrice)}, which is {m(Math.round(ex.casePrice / ex.units))} for each of its {ex.units} {exMany}. The cheapest single is{" "}
              {m(ex.single.lowestPriceCents!)}, at {plural(ex.single.inStockStores, "store")} with it in stock. {ex.saves > 0 ? "Today the case wins." : ex.saves === 0 ? "Today they cost the same." : "Today the singles win."}
            </p>
          )}
          <p>
            One likely reason is competition. Many stores sell the single box and undercut each other on it, while only a few sell the case.
          </p>
        </Prose>
      ),
    },
    {
      id: "when-a-case-makes-sense",
      title: "When a case makes sense",
      body: (
        <Decisions
          rows={[
            { when: "You are splitting it", then: <>Six friends and a booster box case works well: one order, one delivery, a box each.</> },
            { when: "You want it unopened", then: <>A factory-sealed carton is harder to tamper with than a loose box, and it protects the boxes on the way to you.</> },
            { when: "Your store has the best single price too", then: <>Ask for a case price. Some stores will do one that isn’t on the website.</> },
            {
              when: "You are after one card",
              then: (
                <>
                  <strong>Don’t buy a case.</strong> Buy that card on its own. Neither a box nor a case comes with a promise about which cards are inside.
                </>
              ),
            },
            {
              when: "You want to open a few packs",
              then: (
                <>
                  A <Link href={typeHref(r, "booster-bundle")}>booster bundle</Link> or one box is plenty. See <Link href={guideHref(r, "booster-box-vs-etb-vs-booster-bundle")}>box vs ETB vs bundle</Link>.
                </>
              ),
            },
          ]}
        />
      ),
    },
    {
      id: "before-you-buy",
      title: "Before you buy a case",
      body: (
        <>
          <Checklist
            items={[
              <>
                <strong>Check the word “sealed”.</strong> A “case” can also be loose boxes sent together. If you want the factory carton, make sure that the listing says so.
              </>,
              <>
                <strong>Check the count.</strong> 6 booster boxes, 10 Elite Trainer Boxes or 25 booster bundles. Another number is another product.
              </>,
              <>
                <strong>Be careful with a price far below the rest.</strong> This is a lot of money to send to a store you don’t know. Read{" "}
                <Link href={guideHref(r, "how-to-avoid-resealed-pokemon-products")}>how to avoid resealed products</Link> first.
              </>,
              <>
                <strong>Pay in a way that protects you,</strong> such as a credit card, and film yourself opening the carton.
              </>,
              <>
                <strong>Know the return policy.</strong> Many stores won’t take back sealed cards once the carton is open.
              </>,
            ]}
          />
          <Prose>
            <p>
              Choosing between the two newest sets? <Link href={guideHref(r, "flowing-fists-vs-delta-reign")}>Flowing Fists vs Delta Reign</Link> compares them product by product.
            </p>
          </Prose>
        </>
      ),
    },
    whereToBuy(r, {
      tcg: { query: "Pokemon booster box case", label: "Pokémon cases" },
      links: [
        { href: typeHref(r, "booster-box-case"), label: "Booster box cases" },
        { href: typeHref(r, "booster-box"), label: "Single booster boxes" },
      ],
    }),
  ];

  return {
    intro: (
      <Lede>
        A Pokémon booster box case holds <strong>6 boxes</strong>, an ETB case <strong>10</strong> and a bundle case <strong>25</strong>.{" "}
        {best && best.saves > 0 && (
          <>
            The biggest saving in {r.inName}
            <OnDay iso={data.checked} /> is <strong>{m(best.saves)}</strong>, on the {best.caseProduct.name} against {best.units} singles.{" "}
          </>
        )}
        But a case isn’t always a bulk discount. {caseVerdict(all, r)}
      </Lede>
    ),
    sections,
    products: all.slice(0, 2).flatMap((s) => [s.caseProduct, s.single]).filter((p, i, a) => p.imageUrl && a.findIndex((x) => x.slug === p.slug) === i),
  };
}

export function Body({ r, data }: BodyProps) {
  return <GuideBody data={data} guide={GUIDE} r={r} outline={outline(r, data)} />;
}
