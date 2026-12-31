// Guide: the Flowing Fists card gallery (2026-12-30, owner: "a card gallery that has pretty much all the leaks ... formatted in a much
// nicer way ... same with the other card games"). The pictures and the cards' words come from data/launch/flowing-fists.json
// (scripts/launch-cards.ts, daily): TCGplayer's list of the English set as it fills, and until then Japan's Aura Seeker, every card of it
// marked as a Japanese print. One page in Google: the US copy (index.ts guideHome).
//
// Facts, read 30 December 2026: The Pokémon Company's card counts as PokéGuardian printed them (19 November), ICv2 (date, Mega ex named),
// Joseph Writer Anderson (prerelease and Pokémon TCG Live dates), PokéCottage (the cards shown in English).
import { dayMonthYear } from "@/lib/format";
import { launchGallery } from "@/lib/launch-data";
import type { RegionInfo } from "@/lib/regions";
import { SET_BY_CODE } from "@/lib/sets";
import type { GuideData } from "./data";
import { GUIDE_BY_SLUG } from "./index";
import { CALENDAR_TYPES } from "@/lib/data";
import { GuideBody, guideHref, Lede, linesFor, LiveBlock, NextLinks, PriceTable, Prose, SetGroup, SetTitle, StackTable, whereToBuy, type BodyProps, type GuideOutline } from "./kit";

const GUIDE = GUIDE_BY_SLUG.get("flowing-fists-card-gallery")!;
const READ = "2026-12-30";

const SWATCHES = {
  Grass: "#4a9a4e", Fire: "#e0572f", Water: "#3a8fd6", Lightning: "#e8bd2c", Psychic: "#9a5fb5", Fighting: "#b5652f", Darkness: "#3d4a5c", Metal: "#8d9aa5", Dragon: "#b09a3c", Colorless: "#cfcabd",
};

const COUNTS: readonly [string, string][] = [
  ["Mega Evolution Pokémon ex", "5"],
  ["Other Pokémon ex", "4"],
  ["Illustration rares", "11"],
  ["Ultra rares", "17"],
  ["Special illustration rares", "6"],
];

/** Shown by The Pokémon Company in English by READ. */
const ENGLISH = ["Mega Lucario Z ex", "Mega Garchomp Z ex", "Mega Absol Z ex", "Mega Glimmora ex", "Sigilyph ex", "Cryogonal", "Medicham", "Riolu", "Hawlucha", "Meowth", "Fighting Arena"];

const A = ({ href, children }: { href: string; children: string }) => (
  <a href={href} rel="nofollow noopener" className="underline underline-offset-2">
    {children}
  </a>
);

export function outline(r: RegionInfo, data: GuideData): GuideOutline {
  const set = SET_BY_CODE.get("me7")!;
  const g = launchGallery("flowing-fists", r.region);
  const out = data.today >= set.releaseDate;
  const japanese = g?.rows.filter((c) => c.tag).length ?? 0;
  const english = (g?.rows.length ?? 0) - japanese;
  const lines = linesFor(data.bySet.me7, CALENDAR_TYPES, set, !out);
  const count = g ? (
    english && japanese ? (
      <strong>
        {english} English Flowing Fists cards are below, with {japanese} Japanese prints standing in for the rest
      </strong>
    ) : english ? (
      <strong>All {english} Flowing Fists cards listed so far are below, at full size</strong>
    ) : (
      <strong>These are the {japanese} Aura Seeker cards that Flowing Fists is built from, at full size</strong>
    )
  ) : null;
  return {
    intro: (
      <Lede>
        {count}
        {count ? ". " : null}
        {japanese > 0 ? <>They are the Japanese prints, out since 27 November 2026; most should reach the English set, but the full English list is not out. </> : null}
        Flowing Fists {out ? "came" : "comes"} out on <strong>6 February 2027</strong>.
      </Lede>
    ),
    gallery: g
      ? {
          cards: g.cards,
          colourLabel: "Type",
          swatches: SWATCHES,
          altSuffix: japanese ? "Pokémon Flowing Fists and Aura Seeker card" : "Pokémon Flowing Fists card",
          givenLabel: g.order,
          kindLabel: "All rarities",
          label: "Flowing Fists card gallery",
          note: (
            <>
              Read again every day; last on {dayMonthYear(g.readAt.slice(0, 10))}. Card images and text: TCGplayer, whose links are ads (we may earn a commission). © Pokémon, Nintendo, Creatures, GAME
              FREAK.
            </>
          ),
        }
      : undefined,
    sections: [
      {
        id: "confirmed",
        title: "Which Flowing Fists cards are confirmed in English?",
        body: (
          <>
            <Prose>
              <p>
                <strong>The Pokémon Company says the set has over 110 cards</strong>, and had shown these main-set cards in English when we looked on {dayMonthYear(READ)}:
              </p>
              <ul>
                {ENGLISH.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
              <p>
                Every other card above is likely, not confirmed. A card leaves the Japanese group by itself once TCGplayer lists the English one. The list of English cards is from{" "}
                <A href="https://pokecottage.com/sets/flowing-fists-card-list">PokéCottage</A>.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "rares",
        title: "How many chase cards are in Flowing Fists?",
        body: (
          <>
            <StackTable
              align="left"
              caption="Flowing Fists: the special cards The Pokémon Company has announced"
              head={["Kind of card", "In the set"]}
              rows={COUNTS.map(([k, n]) => ({ key: k, th: <span className="font-semibold">{k}</span>, cells: [<span key="n">{n}</span>] }))}
            />
            <Prose>
              <p>
                Counts as printed by <A href="https://www.pokeguardian.com/3456480_pokemon-tcg-mega-evolution-flowing-fists-revealed">PokéGuardian</A> from the announcement.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "prices",
        title: out ? "Flowing Fists: today’s cheapest boxes" : "Flowing Fists pre-orders: today’s cheapest",
        live: true,
        body: (
          <LiveBlock r={r} checked={data.checked}>
            <SetGroup title={<SetTitle r={r} set={set} today={data.today} extra={!out ? <> · Pre-order</> : undefined} />}>
              <PriceTable r={r} caption={`The cheapest Flowing Fists booster box, Elite Trainer Box and booster bundle in ${r.inName} today`} lines={lines} whereHead={out ? "In stock at" : "Open at"} />
            </SetGroup>
          </LiveBlock>
        ),
      },
      {
        id: "dates",
        title: "Flowing Fists dates",
        body: (
          <Prose>
            <ul>
              <li>
                <strong>23 January 2027:</strong> prerelease events and Build &amp; Battle Boxes at local game stores
              </li>
              <li>
                <strong>4 February:</strong> Pokémon TCG Live
              </li>
              <li>
                <strong>6 February:</strong> in stores
              </li>
            </ul>
          </Prose>
        ),
      },
      {
        id: "japanese",
        title: "Are the Japanese and English cards the same?",
        body: (
          <Prose>
            <p>
              The art and the attacks usually match, but the numbers, the rarity names and sometimes the list do not. Mega Lucario Z ex, for example, is 057/078 in Aura Seeker and 058/080 in Flowing Fists.
              Japan&rsquo;s Art Rare is called an illustration rare in English, and its Special Art Rare a special illustration rare.
            </p>
            <p>A Japanese card is a different product with its own price, so check the language before you buy one from a link above.</p>
          </Prose>
        ),
      },
      whereToBuy(r, {
        tcg: { query: "Pokemon Flowing Fists", label: "Flowing Fists" },
        links: [{ href: `/${r.region}/preorders/${set.slug}`, label: "Every Flowing Fists pre-order price" }],
      }),
    ],
  };
}

export function Body({ r, data }: BodyProps) {
  return (
    <>
      <GuideBody guide={GUIDE} r={r} outline={outline(r, data)} data={data} />
      <NextLinks
        links={[
          { href: guideHref(r, "flowing-fists-booster-box-vs-etb"), label: "Flowing Fists: booster box or ETB?", icon: "tag" },
          { href: guideHref(r, "flowing-fists-mega-lucario-z"), label: "Mega Lucario Z ex and what we know", icon: "arrow-right" },
        ]}
      />
    </>
  );
}
