// The public changelog (/changelog) and the "You asked, we built it" list on /feedback (2026-12-21). Newest first. Only changes a
// shopper can see, written plainly, each dated by the day it reached the live site or the day its pull request was opened for it.
// `from` names who asked when a visitor did (never a username: "a reader on r/pkmntcgcollections" is enough); left out for our own changes.
// Add a line with every visible change; never invent one.
export interface Change {
  /** YYYY-MM-DD */
  date: string;
  what: string;
  from?: string;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "21 Dec 2026", the same for every visitor and the server (no locale, no time zone). */
export function changeDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** The changes a visitor asked for, for /feedback. */
export const fromVisitors = (list: readonly Change[]) => list.filter((c) => c.from);

export const CHANGES: readonly Change[] = [
  { date: "2027-01-01", what: "Two new tools. What is my card worth: type the number on a card, match the picture, and add up a whole pile. Set checklist: tick what you have, see what the rest of any set costs today, and print the list." },
  { date: "2027-01-01", what: "Signed in? The home page shows what got cheaper or came back in stock since you last looked, and a new account starts with the products you just opened: watch the price or mark it as yours in one tap." },
  { date: "2026-12-26", what: "Every guide opens with its answer right under its title: today's price, the country and the day we checked. The author line and the contents come after it." },
  {
    date: "2026-12-26",
    what: "The chase card guides and the Delta Reign card list show what the set's most valuable cards sell for on TCGplayer and lead to every card's price. They still said that we have no card prices, though every set page has shown them since 30 November.",
  },
  { date: "2026-12-25", what: "Card prices: every English Pokémon card has a page with TCGplayer's price in US dollars and Cardmarket's in euros. Search by name, set or number." },
  { date: "2026-12-22", what: "The compare, cheapest packs, at-MSRP, Japanese, release dates and older sets pages open with their answer: today's price, who has it and the day we checked." },
  { date: "2026-12-22", what: "The Black Friday and Cyber Monday pages open with two of the day's deals and their prices, before the number of deals." },
  { date: "2026-12-22", what: "The first line of a product page names the cheapest store and, when a TCGplayer seller asks less, gives that price beside it. It used to give TCGplayer's price alone." },
  { date: "2026-12-22", what: "Shops that only hand orders over at the counter, or that have stopped taking orders, show as sold out and no longer count as the cheapest." },
  {
    date: "2026-12-22",
    what: "No more \"Black Bolt Booster Box\" or \"White Flare Booster Box\". English never had either: the box some stores sell under those names is the Japanese one, so the old pages now lead to it.",
  },
  {
    date: "2026-12-22",
    what: "One page for each product. Stores name the same tin or collection in many ways, so its prices were spread over several pages (30th Celebration had 237). They are together now, and old links lead to the page that stays.",
  },
  { date: "2026-12-22", what: "The home pages, All sealed, the deals pages and the Boxing Day page open with a price: the product most people want, the store or the saving, and the day we checked." },
  { date: "2026-12-21", what: "The side ads beside the page are gone, and so are the Amazon card-care picks." },
  { date: "2026-12-21", what: "Links that led to missing pages were fixed across the site." },
  {
    date: "2026-12-20",
    what: "No more pop-up ads. The countdown timer went first, then the pop-up itself. Sponsored rows (eBay, TCGplayer, Amazon) stay in the price table, marked Ad.",
    from: "visitors who said the pop-ups made the site hard to use",
  },
  { date: "2026-12-20", what: "Every store shows on a product page again, instead of the cheapest one and a \"Compare more stores\" button." },
  {
    date: "2026-12-19",
    what: "In stock at MSRP (US): every Pokémon product you can buy today at or near its official US list price, with an email alert for the rest.",
    from: "buyers who only buy at MSRP",
  },
  { date: "2026-12-17", what: "A Pokémon merch, games and LEGO page for each region, priced like everything else." },
  { date: "2026-12-14", what: "Missed the drawing (US): the products Walmart and Target sold by drawing, and where they are in stock today." },
  { date: "2026-12-03", what: "New prices reach the site within minutes of each price read, without waiting for the next site release." },
];
