// Guide: Pokémon card condition, and how the same card is described on TCGplayer, Cardmarket and eBay. The three scales were read on
// 2 Jan 2027 on each site's own help page (linked) and are paraphrased. We hold no prices by condition, so none is given or guessed:
// the market prices on this site are for Near Mint copies.
import Link from "next/link";
import { CARDS_HUB } from "@/lib/card-prices";
import type { RegionInfo } from "@/lib/regions";
import { cardAt, us } from "./card-market";
import type { GuideData } from "./data";
import { newestReleased } from "./facts";
import { GUIDE_BY_SLUG } from "./index";
import { Checklist, Decisions, GuideBody, guideHref, Lede, NextLinks, Note, Prose, SetChips, StackTable, whereToBuy, type BodyProps, type GuideOutline } from "./kit";

const GUIDE = GUIDE_BY_SLUG.get("pokemon-card-condition-guide")!;
const TCGPLAYER = "https://help.tcgplayer.com/hc/en-us/articles/221430307";
const CARDMARKET = "https://help.cardmarket.com/en/CardCondition";
const EBAY = "https://pages.ebay.com/cardconditions/";

const SCALE: readonly { key: string; means: string; see: string }[] = [
  { key: "Near Mint (NM)", means: "Looks fresh from the pack", see: "At most a tiny white dot on an edge or a faint mark you have to hunt for" },
  { key: "Lightly Played (LP)", means: "Handled, but cared for", see: "Light whitening on corners, small scuffs or scratches. No creases that break the surface" },
  { key: "Moderately Played (MP)", means: "Plainly used", see: "Worn edges, scratches across the foil, perhaps a small crease. Still flat and whole" },
  { key: "Heavily Played (HP)", means: "Played hard without a sleeve", see: "Big whitening, creases, heavy scratching. Nothing torn" },
  { key: "Damaged (DMG)", means: "Something happened to it", see: "A tear, water, ink, a stamp, a peeling layer, or a bad factory cut" },
];

export function outline(r: RegionInfo, data: GuideData): GuideOutline {
  const example = cardAt("sv-scarlet-violet-151", "199/165");
  return {
    intro: (
      <Lede>
        <strong>Near Mint means no wear you would notice at arm’s length.</strong> Small corner whitening makes a card Lightly Played, clear wear or a light crease Moderately Played, heavy creasing
        Heavily Played, and any tear, water or ink Damaged. The worst flaw decides the grade, not the average of them.
      </Lede>
    ),
    sections: [
      {
        id: "scale",
        title: "The five conditions in plain words",
        body: (
          <>
            <div className="card my-6 overflow-hidden p-4 sm:p-5">
              <StackTable
                align="left"
                caption="Pokémon card conditions, what each means and what you would see"
                head={["Condition", "In short", "What you would see"]}
                rows={SCALE.map((c) => ({ key: c.key, th: <span className="font-semibold">{c.key}</span>, cells: [<span key="m">{c.means}</span>, <span key="s">{c.see}</span>] }))}
              />
            </div>
            <Prose>
              <p>
                These are the names {r.market === "US" ? <a href={TCGPLAYER} target="_blank" rel="noopener noreferrer">TCGplayer uses</a> : "TCGplayer uses"}, and most shops in North America, Australia and the UK follow them. One rule
                surprises people: a signature or a stamp counts as damage there, even the artist’s own. Sell a signed card with a photo and say so.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "two-minutes",
        title: "How to check a card in two minutes",
        body: (
          <>
            <Checklist
              items={[
                <>
                  <strong>Take it out of the sleeve.</strong> Scratched plastic hides wear and invents it. Wash and dry your hands first.
                </>,
                <>
                  <strong>Start with the back.</strong> White shows up on the blue edge, so that is where wear appears first. Go round all four corners, then the four sides.
                </>,
                <>
                  <strong>Tilt the front under one lamp.</strong> Scratches on foil only show at an angle. So do dents and the thin lines left by a printing roller.
                </>,
                <>
                  <strong>Lay it on a table.</strong> A slight bow in a foil card comes from damp air and usually flattens out. A crease doesn’t.
                </>,
                <>
                  <strong>Look for a dent from a ring binder.</strong> It is a curved line near the inside edge, and it turns a beautiful old card into a played one.
                </>,
                <>
                  <strong>Name the worst thing you found.</strong> That is your condition. Four perfect corners don’t cancel a crease.
                </>,
              ]}
            />
            <Note>
              A card straight from a pack is not always Near Mint. Packs do get crushed and edges do get cut badly. Crimped cards and bad miscuts from the factory count as Damaged on TCGplayer, even
              though some collectors pay extra for them.
            </Note>
          </>
        ),
      },
      {
        id: "three-scales",
        title: "The same card on TCGplayer, Cardmarket and eBay",
        body: (
          <>
            <Prose>
              <p>
                Buying from another country goes wrong here. “Light Played” on Cardmarket is a much worse card than “Lightly Played” on TCGplayer. This is how the three line up, roughly, going by
                what each site says a grade allows.
              </p>
            </Prose>
            <div className="card my-6 overflow-hidden p-4 sm:p-5">
              <StackTable
                align="left"
                caption="Roughly matching card conditions on TCGplayer, Cardmarket and eBay"
                head={["TCGplayer", "Cardmarket", "eBay"]}
                rows={[
                  { key: "nm", th: <span className="font-semibold">Near Mint</span>, cells: [<span key="c">Mint or Near Mint</span>, <span key="e">Near mint or better</span>] },
                  { key: "lp", th: <span className="font-semibold">Lightly Played</span>, cells: [<span key="c">Excellent</span>, <span key="e">Excellent</span>] },
                  { key: "mp", th: <span className="font-semibold">Moderately Played</span>, cells: [<span key="c">Good or Light Played</span>, <span key="e">Very good</span>] },
                  { key: "hp", th: <span className="font-semibold">Heavily Played</span>, cells: [<span key="c">Played</span>, <span key="e">Poor</span>] },
                  { key: "dmg", th: <span className="font-semibold">Damaged</span>, cells: [<span key="c">Poor</span>, <span key="e">Poor</span>] },
                ]}
              />
            </div>
            <Prose>
              <p>
                The edges of each grade are ours to judge, not an official table, so read the site’s own words before a big purchase:{" "}
                <a href={CARDMARKET} target="_blank" rel="noopener noreferrer">Cardmarket’s</a> and <a href={EBAY} target="_blank" rel="noopener noreferrer">eBay’s</a>. Cardmarket is strict about
                foils. A cloudy surface rules out Near Mint, and a visible scratch makes the card Good at best.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "price",
        title: "How condition changes the price",
        live: true,
        body: (
          <>
            <Prose>
              <p>
                The prices on our card pages are for Near Mint copies. {example && (
                  <>
                    So when <Link href={example.href}>Charizard ex 199/165</Link> from 151 shows {us(example.cents)}, that is a clean one. A creased copy is a different product.
                  </>
                )}{" "}
                How much less it fetches depends on the card, and we don’t have played prices to quote, so we won’t make up a percentage. What tends to be true:
              </p>
            </Prose>
            <Decisions
              rows={[
                { when: "A modern card, still easy to find", then: <>Wear hurts a lot. There are plenty of clean copies, so why take a worn one?</> },
                { when: "An old holo from 1999 to 2003", then: <>Wear hurts less. Clean ones are scarce, and many people are glad of any copy.</> },
                { when: "A card people buy to play with", then: <>Lightly Played sells for nearly as much. In a sleeve nobody sees the back.</> },
                { when: "You are thinking of grading it", then: <>Only the cleanest Near Mint cards are worth sending. One white corner usually ends the idea.</> },
              ]}
            />
            <Prose>
              <p>
                To price a worn card, search eBay’s sold listings for that card with the condition in the search, and take the middle of the last few.{" "}
                <Link href={guideHref(r, "how-to-check-pokemon-card-value")}>Our value guide</Link> goes through it step by step.
              </p>
            </Prose>
          </>
        ),
      },
      {
        id: "selling",
        title: "Selling: call it one grade lower",
        body: (
          <Prose>
            <p>
              If you’re torn between two conditions, pick the worse one. You lose a little on the price and nothing on refunds, and a buyer who opens a better card than they expected leaves good
              feedback. Photograph the back as well as the front, in daylight, with the worst corner close up. Write the flaw in the description. “NM, small white spot bottom left” sells faster than
              “NM!!”.
            </p>
            <p>
              Trading in person, hand the card over out of its sleeve and let them look. Our <Link href={`/${r.region}/tools/trade-calculator`}>trade calculator</Link> works from Near Mint prices, so
              agree what a played card is worth before you add it up.
            </p>
          </Prose>
        ),
      },
      {
        id: "keep-it-nm",
        title: "Keeping a card Near Mint",
        body: (
          <>
            <Checklist
              items={[
                <>Sleeve it the minute it leaves the pack. Soft sleeve first, then a hard case for anything you would be upset to lose.</>,
                <>Use a binder with side-loading pockets and no metal rings.</>,
                <>Store it upright, somewhere dry and out of the sun. Damp bows foils and sunlight fades them.</>,
                <>Never use rubber bands. They dent the edges in an afternoon.</>,
                <>Don’t try to clean or flatten a card you care about. Polishing leaves marks, and graders look for it.</>,
              ]}
            />
            <SetChips r={r} listed={data.listedSets} sets={newestReleased(data.today, 4)} />
            <NextLinks
              links={[
                { href: CARDS_HUB, label: "See a card’s Near Mint price", icon: "search" },
                { href: guideHref(r, "how-to-spot-fake-pokemon-cards"), label: "Check it’s real", icon: "arrow-right" },
                { href: `/${r.region}/tools/grading-value-calculator`, label: "Is it worth grading?", icon: "arrow-right" },
              ]}
            />
          </>
        ),
      },
      whereToBuy(r, {
        tcg: { query: "Pokemon", label: "Pokémon cards" },
        links: [{ href: guideHref(r, "pokemon-card-rarity-symbols"), label: "Pokémon card rarity symbols" }],
      }),
    ],
  };
}

export function Body({ r, data }: BodyProps) {
  return <GuideBody data={data} guide={GUIDE} r={r} outline={outline(r, data)} />;
}
