// Guide: how to spot fake Pokémon CARDS (the resealed-product guide covers boxes and packs). Every check was read on 2 Jan 2027 at
// Cardmarket's counterfeit page and Wargamer's guide (both linked). The rip, bend and light tests are named only to say don't.
// No seller or shop is called a seller of fakes here.
import Link from "next/link";
import { CARDS_HUB } from "@/lib/card-prices";
import type { RegionInfo } from "@/lib/regions";
import { cardAt, us } from "./card-market";
import type { GuideData } from "./data";
import { newestReleased } from "./facts";
import { GUIDE_BY_SLUG } from "./index";
import { Checklist, Decisions, GuideBody, guideHref, Lede, NextLinks, Note, Prose, SetChips, StackTable, whereToBuy, type BodyProps, type GuideOutline } from "./kit";

const GUIDE = GUIDE_BY_SLUG.get("how-to-spot-fake-pokemon-cards")!;
const CARDMARKET = "https://help.cardmarket.com/Counterfeits";
const WARGAMER = "https://www.wargamer.com/pokemon-trading-card-game/fake-pokemon-cards";

const CHECKS: readonly { what: string; real: string; fake: string }[] = [
  { what: "The back", real: "Deep blue, with darker swirls in the lighter blue", fake: "Paler, flatter or purple, or the picture sits off-centre" },
  { what: "The name", real: "Pokémon, with the accent on the e", fake: "Pokemon, or the letters in the wrong font" },
  { what: "Small print", real: "Sharp down to the copyright line", fake: "Fuzzy, or misspelt" },
  { what: "Energy symbols", real: "Centred in their circles, all one size", fake: "Too big or off to one side" },
  { what: "Texture", real: "Fine ridges you can feel on full-art and gold cards", fake: "Smooth, with a printed pattern or an all-over rainbow shine" },
  { what: "Surface", real: "Slightly matt, with a firm snap when you flick it", fake: "Glossy, waxy or limp" },
  { what: "Size", real: "63 by 88 mm", fake: "A hair bigger or smaller than its neighbours" },
  { what: "The text", real: "Attacks, HP and number match the card of that number", fake: "HP in the thousands, or another card’s attack" },
];

export function outline(r: RegionInfo, data: GuideData): GuideOutline {
  const example = cardAt("me02-phantasmal-flames", "125/094");
  return {
    intro: (
      <Lede>
        <strong>Put it beside a real card and look at the back first.</strong> Most fakes give themselves away there: the blue is too pale or too flat. Then check the accent on Pokémon, the small
        print and, on a full-art card, whether you can feel the texture. Any two wrong and it is almost certainly fake.
      </Lede>
    ),
    sections: [
      {
        id: "eight-checks",
        title: "Eight checks, easiest first",
        body: (
          <>
            <Prose>
              <p>
                You need one card you know is real, ideally from the same few years. A common from a pack you opened yourself is perfect. Hold the two together in daylight and go down the list.
              </p>
            </Prose>
            <div className="card my-6 overflow-hidden p-4 sm:p-5">
              <StackTable
                align="left"
                caption="What to compare on a real and a fake Pokémon card"
                head={["Check", "Real card", "Common on fakes"]}
                rows={CHECKS.map((c) => ({ key: c.what, th: <span className="font-semibold">{c.what}</span>, cells: [<span key="r">{c.real}</span>, <span key="f">{c.fake}</span>] }))}
              />
            </div>
            <Prose>
              <p>
                Two sources worth reading with pictures: <a href={CARDMARKET} target="_blank" rel="noopener noreferrer">Cardmarket’s page on counterfeits</a>, written by the people who settle
                disputes about them, and <a href={WARGAMER} target="_blank" rel="noopener noreferrer">Wargamer’s guide</a>, where a dealer says about four in five fakes are caught by the back
                alone.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "look-it-up",
        title: "Look the card up by its number",
        live: true,
        body: (
          <>
            <Prose>
              <p>
                This takes ten seconds and catches the silly ones. Every real card has a number, such as 125/094. Search for that number here, open the card and compare the picture, name, HP and
                rarity with the one in your hand. Fakes are often a real picture with somebody else’s number.
              </p>
              {example && (
                <p>
                  For instance, 125/094 from Phantasmal Flames is the <Link href={example.href}>Mega Charizard X ex special illustration rare</Link>, and it sells for about {us(example.cents)} in
                  the US. If someone offers you that card for the price of a pack, you have your answer before you look at the back.
                </p>
              )}
              <p>
                <Link href={guideHref(r, "pokemon-card-rarity-symbols")}>Our page on rarity symbols</Link> shows where the number is and what the stars beside it mean.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "dont",
        title: "Tests to leave alone",
        body: (
          <>
            <Checklist
              items={[
                <>
                  <strong>The rip test.</strong> Real cards have a dark layer between two white ones, and tearing one in half shows it. You then own half a card. Only ever do it to a card you are
                  happy to bin.
                </>,
                <>
                  <strong>The bend test.</strong> It creases real cards and some fakes pass it.
                </>,
                <>
                  <strong>The torch test.</strong> Light comes through different real cards by different amounts, so it proves little. Foil cards block it whatever they are.
                </>,
                <>
                  <strong>The kitchen scale.</strong> Foils weigh more than plain cards, and a cheap scale isn’t fine enough to tell you anything.
                </>,
              ]}
            />
            <Note>
              A strange card isn’t always a fake. Real misprints exist: cards with no texture, a shifted back or missing ink. They can be worth more than the normal card, so get a second opinion
              before you throw one out.
            </Note>
          </>
        ),
      },
      {
        id: "before-you-pay",
        title: "Before you pay for a card online",
        body: (
          <>
            <Decisions
              rows={[
                { when: "There is one photo, of the front", then: <>Ask for the back and for a close-up of the bottom corner. A seller with the card in front of them can do it in a minute.</> },
                { when: "The photo is the official picture", then: <>You are not looking at the card you will get. Ask for a photo with today’s date on a piece of paper.</> },
                { when: "It’s far under the market price", then: <>Look up what it sells for first. A little under is a seller in a hurry. Half price for a famous card needs explaining.</> },
                { when: "It’s a bundle of “rare” cards", then: <>Lots of 50 or 100 gold or foil cards for a few dollars are almost never real.</> },
                { when: "It’s in a grading slab", then: <>Type the certificate number into the grader’s own website and compare the card shown. Slabs get faked as well.</> },
                { when: "You’re paying a friend or by bank transfer", then: <>Don’t, for anything you would mind losing. Pay a way that lets you get your money back.</> },
              ]}
            />
            <Prose>
              <p>
                Be extra careful with the cards everyone wants: Charizard, Pikachu, Umbreon and first-set holos. Nobody bothers to fake a card worth ten cents, although oddly the cheapest fakes,
                sold in toy-shop packs, are full of them.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "sealed",
        title: "Fake packs and boxes",
        body: (
          <Prose>
            <p>
              Sealed product gets faked too. Signs to look for are shrink-wrap with bubbles, burn marks or loose corners, packs that face different ways in the box, a copyright line with the wrong
              year, and products that never existed. Opened and re-wrapped boxes are more common than outright fakes, and we cover both in{" "}
              <Link href={guideHref(r, "how-to-avoid-resealed-pokemon-products")}>how to avoid resealed Pokémon products</Link>.
            </p>
            <p>
              The safest way to get a real card is still to open it yourself, or to buy from a shop with an address and a returns policy. Our list of{" "}
              <Link href={`/${r.region}/stores`}>stores in {r.inName}</Link> says how each one is checked.
            </p>
          </Prose>
        ),
      },
      {
        id: "already-bought",
        title: "If you already bought a fake",
        body: (
          <>
            <Checklist
              items={[
                <>Photograph the front, the back and the parcel, beside a real card. Do it before you message anyone.</>,
                <>Tell the seller once, politely. Plenty of people sell on fakes without knowing, especially from childhood collections.</>,
                <>If that goes nowhere, open a case with the site you bought on, or with your card company. Use the words “counterfeit item”. Check the time limit that day.</>,
                <>Don’t post it back before the case tells you to, and don’t rip it up. It’s your evidence.</>,
                <>Never sell or trade it on. Write FAKE on the back in pen and keep it as your comparison card.</>,
              ]}
            />
            <Prose>
              <p>
                Still not sure? Take it to a local card shop. Someone who handles hundreds of cards a day will usually know by touch, and most won’t charge for a look. Our <Link href={`/${r.region}/tools/card-value`}>card value tool</Link> tells you whether it is worth the trip. For an expensive card, a
                grading company will settle it, and <Link href={guideHref(r, "is-pokemon-card-grading-worth-it")}>our grading page</Link> says when that is worth the fee.
              </p>
            </Prose>
            <SetChips r={r} listed={data.listedSets} sets={newestReleased(data.today, 4)} />
            <NextLinks
              links={[
                { href: CARDS_HUB, label: "Look up a card by its number", icon: "search" },
                { href: guideHref(r, "pokemon-card-condition-guide"), label: "Judge its condition next", icon: "arrow-right" },
              ]}
            />
          </>
        ),
      },
      whereToBuy(r, {
        tcg: { query: "Pokemon", label: "Pokémon cards" },
        links: [{ href: guideHref(r, "where-to-buy-pokemon-cards-online"), label: "Where to buy Pokémon cards online" }],
      }),
    ],
  };
}

export function Body({ r, data }: BodyProps) {
  return <GuideBody data={data} guide={GUIDE} r={r} outline={outline(r, data)} />;
}
