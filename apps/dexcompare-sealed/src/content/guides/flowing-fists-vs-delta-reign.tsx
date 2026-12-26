// Guide: Flowing Fists (me7) against Delta Reign (me6), 2026-12-22. The shape of our best-read guide (Chaos Rising vs Perfect Order),
// asked as the buyer asks it: pre-order the next set, or buy the one that is out? Each set's cheapest open box, ETB and bundle in the
// region today per pack (packs.ts), the verdict computed from them, what is known about each set (set-reveal.tsx REVEALS, sourced
// there), and what a pre-order changes. The wording follows the release date: after it, neither set is a pre-order.
import Link from "next/link";
import { CALENDAR_TYPES } from "@/lib/data";
import { money, plural } from "@/lib/format";
import type { RegionInfo } from "@/lib/regions";
import { formatRelease } from "@/lib/release";
import type { GuideData } from "./data";
import { andList, seriesPacks } from "./facts";
import { GUIDE_BY_SLUG } from "./index";
import {
  Checklist,
  Decisions,
  GuideBody,
  guideHref,
  Lede,
  LiveBlock,
  Note,
  onDay,
  PACK_SOURCE,
  perPackOf,
  PriceTable,
  Prose,
  SetChips,
  SetGroup,
  SetTitle,
  setHref,
  setOf,
  StackTable,
  whereToBuy,
  type BodyProps,
  type GuideOutline,
  type GuideSection,
  type PriceLine,
} from "./kit";
import { cheaperOf, CLOSE_PCT, headToHeadTiles, sideOf, verdict } from "./pokemon-chaos-rising-vs-perfect-order";
import { REVEALS } from "./set-reveal";

const GUIDE = GUIDE_BY_SLUG.get("flowing-fists-vs-delta-reign")!;

export function outline(r: RegionInfo, data: GuideData): GuideOutline {
  const ff = setOf("me7")!;
  const dr = setOf("me6")!;
  const A = sideOf(ff, data);
  const B = sideOf(dr, data);
  const pre = ff.releaseDate > data.today;
  const when = `in ${r.inName} ${onDay(data.checked)}`;
  const known = { ff: REVEALS.me7, dr: REVEALS.me6 };
  const etb = seriesPacks("etb", ff.series) ?? 9;
  const m = (c: number | null | undefined) => (c == null ? "—" : money(c, r.market));
  const cell = (l: PriceLine) =>
    l.p ? (
      <span className="flex flex-col">
        <span className="font-semibold">{m(perPackOf(l.p).perPack)} a pack</span>
        <span className="text-xs text-muted">
          {m(l.p.lowestPriceCents)} · {plural(l.p.inStockStores, "store")}
        </span>
      </span>
    ) : (
      <span className="text-faint">{l.missing ?? "None right now"}</span>
    );
  const rows = CALENDAR_TYPES.map((label) => {
    const a = A.lines.find((l) => l.label === label)!;
    const b = B.lines.find((l) => l.label === label)!;
    const c = cheaperOf(a.p ? perPackOf(a.p).perPack : null, b.p ? perPackOf(b.p).perPack : null);
    const said = c === "a" ? ff.name : c === "b" ? dr.name : c === "close" ? "Too close to call" : a.p ? `Only ${ff.name} is open` : b.p ? `Only ${dr.name} is open` : "Neither is open";
    return { key: label, th: <span className="font-semibold text-ink">{label}</span>, cells: [cell(a), cell(b), <span key="c" className="font-semibold">{said}</span>] };
  });

  const sections: GuideSection[] = [
    {
      id: "prices",
      title: `Flowing Fists vs Delta Reign prices in ${r.inName} today`,
      live: true,
      body: (
        <>
          <Prose>
            <p>
              These are the cheapest booster box, Elite Trainer Box and booster bundle from each set at {r.adjective} stores{r.market === "US" ? " and TCGplayer" : ""} right now.
              {pre && <> Flowing Fists prices are pre-orders.</>}
            </p>
          </Prose>
          <LiveBlock r={r} checked={data.checked}>
            {[A, B].map((s) => (
              <SetGroup key={s.set.code} title={<SetTitle r={r} set={s.set} today={data.today} />}>
                <PriceTable r={r} caption={`${s.set.name}: the cheapest booster box, Elite Trainer Box and booster bundle in ${r.inName} today, with the price per pack`} lines={s.lines} />
              </SetGroup>
            ))}
          </LiveBlock>
          <Prose>
            <p>
              <strong>{verdict(A, B, r)}</strong>
            </p>
            <p>Here is the same product from each set, next to each other. We call a gap of {CLOSE_PCT}% or less too close to call, because shipping alone can cover it.</p>
          </Prose>
          <div className="card my-6 px-4 py-2 sm:px-5 sm:py-3">
            <StackTable
              caption={`${ff.name} against ${dr.name} in ${r.inName} today: the price per pack of each product`}
              head={["Product", ff.name, dr.name, "Cheaper per pack"]}
              rows={rows}
            />
          </div>
          <p className="text-xs leading-5 text-muted">Each store’s listed price, before shipping. An ETB’s extras aren’t priced in. {PACK_SOURCE}</p>
        </>
      ),
    },
    {
      id: "which-to-buy",
      title: "Which one should you buy?",
      body: (
        <Decisions
          rows={[
            {
              when: "You want to open packs now",
              then: (
                <>
                  <strong>Delta Reign.</strong> It has been out since {formatRelease(dr.releaseDate)}, so a store that has it can send it today.{" "}
                  {pre && <>Nobody can send you Flowing Fists before {formatRelease(ff.releaseDate)}.</>}
                </>
              ),
            },
            {
              when: "You want Mega Rayquaza ex",
              then: (
                <>
                  <strong>Delta Reign.</strong> It’s the card on the set’s key art. If it’s the only card you want, buy the card on its own. A box can’t promise you one.
                </>
              ),
            },
            {
              when: "You want Mega Lucario Z ex",
              then: (
                <>
                  <strong>Flowing Fists.</strong> See <Link href={guideHref(r, "flowing-fists-mega-lucario-z")}>what we know about Mega Lucario Z ex</Link>.
                </>
              ),
            },
            {
              when: pre ? "You want the new set on day one" : "You want the newer set",
              then: pre ? (
                <>
                  <strong>Pre-order Flowing Fists</strong>, from a store with clear terms. A pre-order is a place in the queue. It isn’t always the lowest price the set will have.
                </>
              ) : (
                <>
                  <strong>Flowing Fists</strong>, released {formatRelease(ff.releaseDate)}.
                </>
              ),
            },
            {
              when: "You just want the cheapest packs",
              then: (
                <>
                  Go by the table above, then check <Link href={`/${r.region}/cheapest-packs`}>the cheapest packs of every set</Link>. An older set may beat both.
                </>
              ),
            },
          ]}
        />
      ),
    },
    {
      id: "what-we-know",
      title: "What’s in each set",
      body: (
        <>
          <Prose>
            <h3>Delta Reign</h3>
            <p>
              We know this one in full. It has {known.dr.cards}, including {andList(known.dr.megas)}, and {known.dr.special}. It also introduced Legendary Stadiums: two
              Stadium cards that you play as a pair, with artwork that joins into one picture. The <Link href={guideHref(r, "delta-reign-card-list")}>Delta Reign card list</Link>{" "}
              and <Link href={guideHref(r, "delta-reign-chase-cards")}>chase cards</Link> have the detail.
            </p>
            <h3>Flowing Fists</h3>
            <p>
              Its headline card is Mega Lucario Z ex, and it’s the first English set of 2027. When we wrote this on 22 December 2026, the publisher hadn’t given a card list or a card
              count. Its Japanese source set, Aura Seeker, came out on 27 November 2026 and also has Sigilyph ex. Cards from the Japanese set usually reach the English one,
              but not always all of them.
            </p>
            <p>So with Delta Reign you can look up every card before you pay. With Flowing Fists you are choosing on one or two cards and the name.</p>
          </Prose>
          <SetChips r={r} listed={data.listedSets} sets={[ff, dr]} />
          <Note>
            Sources:{" "}
            {[...known.ff.sources, ...known.dr.sources.slice(0, 2)].map((s, i) => (
              <span key={s.url}>
                {i > 0 && "; "}
                <a href={s.url} rel="noopener" target="_blank">
                  {s.label}
                </a>
              </span>
            ))}
            .
          </Note>
        </>
      ),
    },
    {
      id: "box-etb-bundle",
      title: "Box, ETB or bundle?",
      body: (
        <Prose>
          <p>
            Both sets come in the same three main products, with the same number of packs: 36 in a booster box, {etb} in an Elite Trainer Box and 6 in a booster bundle. Your choice of
            product doesn’t depend on which set you pick.
          </p>
          <ul>
            <li>
              <strong>Booster box:</strong> the most packs, and often the lowest price per pack.
            </li>
            <li>
              <strong>Elite Trainer Box:</strong> fewer packs, plus sleeves, dice, a promo card and a storage box. It’s usually the dearest per pack.
            </li>
            <li>
              <strong>Booster bundle:</strong> six packs and nothing else, for a smaller budget.
            </li>
          </ul>
          <p>
            We compare them within each set in <Link href={guideHref(r, "flowing-fists-booster-box-vs-etb")}>Flowing Fists booster box vs ETB</Link> and{" "}
            <Link href={guideHref(r, "delta-reign-booster-box-vs-etb")}>Delta Reign booster box vs ETB</Link>. Buying for a group? See{" "}
            <Link href={guideHref(r, "pokemon-case-vs-booster-boxes")}>whether a case is cheaper than single boxes</Link>.
          </p>
        </Prose>
      ),
    },
  ];
  if (pre)
    sections.push({
      id: "before-you-pre-order",
      title: "Before you pre-order Flowing Fists",
      body: (
        <>
          <Prose>
            <p>A pre-order costs you the wait and a little risk. Four checks cover most of it.</p>
          </Prose>
          <Checklist
            items={[
              <>
                <strong>When do they charge you?</strong> Some stores take the money now, and others when they ship. It’s in the pre-order terms.
              </>,
              <>
                <strong>What if they run short?</strong> A store can receive fewer boxes than it sold. Look for a promise to refund you.
              </>,
              <>
                <strong>Will it hold up your other items?</strong> Many stores send an order only when everything in it is ready. Order Delta Reign separately if you want it now.
              </>,
              <>
                <strong>Is the release date right?</strong> Flowing Fists is out on {formatRelease(ff.releaseDate)}. A listing that promises it sooner has made a mistake, or worse.
              </>,
            ]}
          />
        </>
      ),
    });
  sections.push(
    whereToBuy(r, {
      tcg: { query: "Flowing Fists", label: "Flowing Fists sealed" },
      links: [
        { href: setHref(r, ff), label: "All Flowing Fists products" },
        { href: setHref(r, dr), label: "All Delta Reign products" },
      ],
    }),
  );

  return {
    intro: (
      <Lede>
        {pre ? (
          <>
            {verdict(A, B, r, when)} Delta Reign is out now; Flowing Fists arrives on {formatRelease(ff.releaseDate)}. Buy Delta Reign to open packs now, or pre-order Flowing Fists if
            Mega Lucario Z ex is the one you want.
          </>
        ) : (
          <>
            {verdict(A, B, r, when)} Both sets are out: Delta Reign since {formatRelease(dr.releaseDate)} and Flowing Fists since {formatRelease(ff.releaseDate)}.
          </>
        )}
      </Lede>
    ),
    sections,
    products: headToHeadTiles(A, B),
  };
}

export function Body({ r, data }: BodyProps) {
  return <GuideBody data={data} guide={GUIDE} r={r} outline={outline(r, data)} />;
}
