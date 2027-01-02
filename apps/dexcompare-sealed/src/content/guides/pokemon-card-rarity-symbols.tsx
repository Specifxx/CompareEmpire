// Guide: Pokémon card rarity symbols (2026's "what does this star mean"), how to read the number and set code, and what a card of each
// rarity sells for today (card-market.ts). Symbols checked on 2 Jan 2027 against CGC's list (linked) for everything up to hyper rare, and
// Bulbapedia for the Mega Evolution ones. Older names (rainbow, amazing, radiant, ACE SPEC) are named, not given a symbol we did not check.
import Link from "next/link";
import { CARDS_HUB } from "@/lib/card-prices";
import type { RegionInfo } from "@/lib/regions";
import { cardAt, rarityPrices, us } from "./card-market";
import type { GuideData } from "./data";
import { newestReleased } from "./facts";
import { GUIDE_BY_SLUG } from "./index";
import { Checklist, Decisions, GuideBody, guideHref, Lede, LiveBlock, NextLinks, Note, Prose, SetChips, StackTable, whereToBuy, type BodyProps, type GuideOutline } from "./kit";

const GUIDE = GUIDE_BY_SLUG.get("pokemon-card-rarity-symbols")!;
const CGC = "https://www.cgccards.com/news/article/12438/pokemon-rarity-symbols/";

const SYMBOLS: readonly { rarity: string; symbol: string; look: string }[] = [
  { rarity: "Common", symbol: "Black circle", look: "No foil, unless it is a reverse holo" },
  { rarity: "Uncommon", symbol: "Black diamond", look: "No foil, unless it is a reverse holo" },
  { rarity: "Rare", symbol: "One black star", look: "Foil picture in newer sets" },
  { rarity: "Double Rare", symbol: "Two black stars", look: "Ordinary Pokémon ex" },
  { rarity: "Ultra Rare", symbol: "Two silver stars", look: "Full-picture ex or Trainer, plain background" },
  { rarity: "Illustration Rare", symbol: "One gold star", look: "Full-card art of an ordinary Pokémon" },
  { rarity: "Special Illustration Rare", symbol: "Two gold stars", look: "Full-card art of an ex or a Trainer" },
  { rarity: "Hyper Rare", symbol: "Three gold stars", look: "Gold card, Scarlet & Violet sets" },
  { rarity: "Mega Attack Rare", symbol: "Pink and green stars", look: "Pop-art style, first in Ascended Heroes" },
  { rarity: "Mega Hyper Rare", symbol: "One gold star, black edge", look: "Gold card, Mega Evolution sets" },
];

/** One Pokémon at four rarities in one set: the plainest way to see what the symbol is worth. */
const SAME_POKEMON = ["013/094", "109/094", "125/094", "130/094"] as const;

export function outline(r: RegionInfo, data: GuideData): GuideOutline {
  const prices = rarityPrices();
  const charizard = SAME_POKEMON.map((no) => cardAt("me02-phantasmal-flames", no)).filter((c) => c != null);
  return {
    intro: (
      <Lede>
        The symbol is in a bottom corner, beside the card number. <strong>A circle is common, a diamond is uncommon and a black star is rare.</strong> On cards from 2023 on, count the
        stars and look at their colour: two black is a double rare, two silver an ultra rare, one gold an illustration rare and two gold a special illustration rare.
      </Lede>
    ),
    sections: [
      {
        id: "symbols",
        title: "Every rarity symbol on a modern Pokémon card",
        body: (
          <>
            <div className="card my-6 overflow-hidden p-4 sm:p-5">
              <StackTable
                align="left"
                caption="Pokémon card rarity symbols since Scarlet & Violet, and what each card looks like"
                head={["Rarity", "Symbol", "What it looks like"]}
                rows={SYMBOLS.map((s) => ({ key: s.rarity, th: <span className="font-semibold">{s.rarity}</span>, cells: [<span key="s">{s.symbol}</span>, <span key="l">{s.look}</span>] }))}
              />
            </div>
            <Prose>
              <p>
                The stars began with the Scarlet & Violet sets in March 2023, and CGC, a grading company, keeps <a href={CGC} target="_blank" rel="noopener noreferrer">a picture of each one</a>.
                Mega Evolution sets, from September 2025, use the same stars and swap the three-star gold card for the Mega Hyper Rare.
              </p>
              <p>
                Silver and gold are easy to mix up under a yellow lamp. Tilt the card: if you still can’t tell, look at the picture. Art that runs over the whole card with a scene behind the
                Pokémon is gold. A Pokémon on a plain textured background is silver.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "worth",
        title: "What each rarity is worth today",
        live: true,
        body: (
          <>
            <Prose>
              <p>
                Rarity and value are not the same thing. Here is the middle card of each rarity across every main set since March 2023, by TCGplayer’s US market price, beside the dearest one.
              </p>
            </Prose>
            <LiveBlock
              r={r}
              checked={data.checked}
              footer={
                <Link href={CARDS_HUB} prefetch={false} className="font-semibold text-brand hover:underline">
                  Every set’s cards and prices →
                </Link>
              }
            >
              <StackTable
                caption="The middle and the highest market price of each Pokémon card rarity, sets released since March 2023, in US dollars"
                head={["Rarity", "Cards", "Middle card", "Dearest"]}
                rows={SYMBOLS.flatMap(({ rarity }) => {
                  const p = prices.get(rarity);
                  return p
                    ? [
                        {
                          key: rarity,
                          th: <span className="font-semibold">{rarity}</span>,
                          cells: [
                            <span key="n">{p.n.toLocaleString("en-US")}</span>,
                            <span key="m" className="font-semibold">
                              {us(p.mid)}
                            </span>,
                            <span key="t">{us(p.top)}</span>,
                          ],
                        },
                      ]
                    : [];
                })}
              />
            </LiveBlock>
            <Prose>
              <p>
                Most ex cards with two black stars are worth less than a booster pack. Most of the money sits in the two-gold-star cards, and even there a handful of Pokémon take most of it.
                A star tells you how hard the card was to pull. Who is on it decides the price.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "same-pokemon",
        title: "One Pokémon, four rarities, four prices",
        live: true,
        body: (
          <>
            <Prose>
              <p>
                Mega Charizard X ex appears four times in <Link href={`${CARDS_HUB}/me02-phantasmal-flames`}>Phantasmal Flames</Link>. The name and attacks are the same on every one. Only the
                number, the symbol and the picture change.
              </p>
            </Prose>
            {charizard.length > 0 && (
              <div className="card my-6 overflow-hidden p-4 sm:p-5">
                <StackTable
                  caption="Mega Charizard X ex in Phantasmal Flames: number, rarity and US market price"
                  head={["Number", "Rarity", "Market price"]}
                  rows={charizard.map((c) => ({
                    key: c.no,
                    th: (
                      <Link href={c.href} prefetch={false} className="font-semibold hover:text-brand hover:underline">
                        {c.no}
                      </Link>
                    ),
                    cells: [
                      <span key="r">{c.rarity}</span>,
                      <span key="p" className="font-semibold">
                        {us(c.cents)}
                      </span>,
                    ],
                  }))}
                />
              </div>
            )}
            <Prose>
              <p>
                So “I have a Mega Charizard X ex, what’s it worth?” has no answer until you read the number out. It is the first thing any shop will ask you, and the reason sellers who leave it
                out of a listing get so many messages.
              </p>
              <p>
                The gold card isn’t the dearest one here, by the way. Collectors often pay more for a scene by a good artist than for gold, which catches people out every set.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "number-and-set",
        title: "How to read the number and the set code",
        body: (
          <>
            <Checklist
              items={[
                <>
                  <strong>The number.</strong> 125/094 is card 125 of a set whose main list has 94 cards. A first number bigger than the second means an extra card past the end of the list. People
                  call those secret rares.
                </>,
                <>
                  <strong>The set code.</strong> Cards from Scarlet & Violet on print three letters near the number, such as PFL for Phantasmal Flames. Older cards have a small picture, the set
                  symbol, instead.
                </>,
                <>
                  <strong>The language.</strong> Two small letters beside the code. EN is English.
                </>,
                <>
                  <strong>The single letter in a box.</strong> That is the regulation mark, which says whether a card may be played in current tournaments. It has nothing to do with rarity.
                </>,
                <>
                  <strong>A black star with PROMO.</strong> A card given away or packed in a box, not pulled from a normal pack. Promos have their own numbers.
                </>,
              ]}
            />
            <Prose>
              <p>
                Type the number straight into the search bar on this site, 125/094 and nothing else, and it finds the card. That works better than a name, since there are more than two hundred Charizards.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "older-cards",
        title: "Older cards use fewer symbols",
        body: (
          <>
            <Prose>
              <p>
                Before 2023 there were three symbols and not much else: circle, diamond, star. A 2016 secret rare and a 2016 ordinary rare can both carry a single star. To tell them apart, compare
                the number with the set’s size, then look at the card itself.
              </p>
            </Prose>
            <Decisions
              rows={[
                { when: "The number is higher than the set’s size", then: <>A secret rare. Usually a gold, rainbow or alternate-art card.</> },
                { when: "It is a V, VMAX, GX or EX", then: <>Sold as an ultra rare, whatever the symbol says.</> },
                { when: "The picture is foil and the rest isn’t", then: <>A holo rare. In the first sets this is the card people want.</> },
                { when: "Everything but the picture is foil", then: <>A reverse holo. It can be any rarity, and has its own price.</> },
                { when: "There is no symbol at all", then: <>Check the set. Some early Japanese cards have none, and so do basic energies and several promos.</> },
              ]}
            />
            <Prose>
              <p>
                You’ll also meet names that belong to one era: amazing rares and radiant rares from Sword & Shield, rainbow rares from Sun & Moon on, and ACE SPEC cards, which have come and gone
                twice. Every card on our set pages says its rarity in words, so you can look one up without knowing the symbol.
              </p>
            </Prose>
            <Note>
              1st Edition and Shadowless are not rarities. They say when a card was printed, and on the 1999 Base Set they change the price far more than the star does.
            </Note>
          </>
        ),
      },
      {
        id: "next",
        title: "Found something good?",
        body: (
          <>
            <Prose>
              <p>
                Three things decide what it is worth now: whether it is real, what state it is in, and what it last sold for. We have a page on{" "}
                <Link href={guideHref(r, "how-to-spot-fake-pokemon-cards")}>spotting a fake</Link>, one on{" "}
                <Link href={guideHref(r, "pokemon-card-condition-guide")}>judging condition</Link> and one on{" "}
                <Link href={guideHref(r, "how-to-check-pokemon-card-value")}>checking the value</Link>. Do them in that order, because there is no point grading a fake.
              </p>
            </Prose>
            <SetChips r={r} listed={data.listedSets} sets={newestReleased(data.today, 4)} />
            <NextLinks
              links={[
                { href: CARDS_HUB, label: "Look up a card’s price", icon: "search" },
                { href: `/${r.region}/tools/set-checklist`, label: "What a whole set costs", icon: "arrow-right" },
                { href: `/${r.region}/chase-cards`, label: "The chase cards of each set", icon: "arrow-right" },
              ]}
            />
          </>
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
