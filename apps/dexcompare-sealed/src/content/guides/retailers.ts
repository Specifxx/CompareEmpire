// THE RETAILER GUIDES' FACTS (owner, 2027-01-02: "we don't have the retailer guides ... mainly for the UK, and mainly for the US").
// How each big chain sells Pokémon cards: its drawing, queue, invitation or tickets, its limits, and how it takes payment. One entry a
// guide; retailer-kit.tsx draws them all the same way, above today's prices at the stores we compare.
//
// Rules:
//   • Every claim carries a source number, and a source is a page that was READ on the day in `READ`. The retailer's own page first; a
//     named reporter where the retailer says nothing. What nobody sourced is left out, never softened.
//   • Never a promise about the next drop: no retailer here publishes its dates. A past drop is given with its day.
//   • When a fact is re-read, change READ (and the guide's `updated` if the words changed).
//   • Markup in a string: **bold**, [3] a source, [label](/path) a page of ours in the reader's region.
// Pure data: no React, no database.
import type { Region } from "../../lib/regions";
import type { DrawingRetailer } from "../../lib/drawings";

/** The day every source below was last read. */
export const READ = "2027-01-02";

export interface RetailerSource {
  name: string;
  what: string;
  url: string;
  /** The retailer's own page. */
  official?: true;
}

export interface RetailerFacts {
  /** The retailer, as a sentence names it. */
  name: string;
  /** One line for the guides index. */
  short: string;
  /** The first sentence under the title: how it sells, in under about 65 characters (an answer engine keeps about 200). */
  lead: string;
  /** The rest of the opening: one sentence. */
  then: string;
  glance: readonly { k: string; v: string }[];
  plan: readonly string[];
  sections: readonly { id: string; title: string; body: readonly string[] }[];
  ready: readonly string[];
  sources: readonly RetailerSource[];
  /** The retailer's drawings we keep (lib/drawings.ts). */
  drawings?: DrawingRetailer;
}

export type RetailerSlug =
  | "pokemon-cards-at-target"
  | "pokemon-cards-at-walmart"
  | "pokemon-cards-at-best-buy"
  | "pokemon-cards-at-gamestop"
  | "pokemon-cards-at-costco-and-sams-club"
  | "how-to-buy-from-pokemon-center"
  | "pokemon-cards-at-smyths"
  | "pokemon-cards-at-argos"
  | "pokemon-cards-amazon-uk-invitations";

const TARGET: RetailerFacts = {
  name: "Target",
  short: "Free drawings for the hardest boxes to find, and small limits in stores.",
  lead: "Target sells its scarcest Pokémon boxes by free drawing.",
  then: "An entry costs nothing, winners are picked at random, and a winner has 24 hours to buy.",
  glance: [
    { k: "How it sells", v: "Drawings for select products, ordinary listings for the rest [1]" },
    { k: "To enter", v: "Free, signed in, one entry per guest [1]" },
    { k: "If you’re picked", v: "24 hours to buy after the email [1]" },
    { k: "Delivery", v: "Shipping only on a drawing order, no store pickup [1]" },
  ],
  plan: [
    "**Sign in first.** A drawing needs a Target account. It is one entry per guest unless that drawing’s own rules allow more [1].",
    "**Enter whenever it suits you.** Winners are picked at random, so the first minute is no better than the last [1].",
    "**Watch your email.** Selected guests have 24 hours to place the order. Being selected is still no guarantee of stock [1].",
    "**Know the price elsewhere.** If you aren’t picked, [these stores have the drawing products today](/missed-the-drawing).",
  ],
  sections: [
    {
      id: "how-drawings-work",
      title: "How a Target drawing works",
      body: [
        "Target runs drawings for select products that sell out at once. You enter from the product’s page or the drawing page, without paying, and can withdraw with “Leave drawing” [1].",
        "If you aren’t selected, your entry may stay active and roll into a later drawing for the same product. Target says using several accounts or a bot is not allowed [1].",
        "Target doesn’t publish a calendar. The first opened on 2 November 2026 [3]. More followed on 18 November and 1, 9 and 10 December, and the last we know of closed on 23 December at 11 AM ET [2].",
      ],
    },
    {
      id: "limits",
      title: "Limits in stores and online",
      body: [
        "Purchase limits still apply to a drawing order [1]. On ordinary listings the limit is set item by item: the Pokémon x Target collection of 6 June 2026 was one of each item per guest [4].",
        "For packs on the shelf, shoppers have reported one or two a person at some stores. It varies, so look for the sign at the shelf or ask [4].",
      ],
    },
  ],
  ready: [
    "You can sign in to your Target account without resetting a password.",
    "Your card and shipping address are saved and up to date.",
    "Target’s emails reach your inbox, not spam.",
    "You know what the same box costs at other stores today.",
  ],
  sources: [
    { name: "Target", what: "Help: how drawings work", url: "https://www.target.com/help/article/000229295", official: true },
    { name: "TrackaLacker", what: "Target’s drawing dates so far", url: "https://www.trackalacker.com/articles/news/target-drawing-system" },
    { name: "TCG Drop Radar", what: "Target’s first drawing, 2 November 2026", url: "https://buttondown.com/tcgdropradar/archive/target-just-started-pokemon-drawings-entries" },
    { name: "Screen Rant", what: "Target’s Pokémon purchase limits, 8 June 2026", url: "https://screenrant.com/target-pokemon-card-limits-policy-changes/" },
  ],
  drawings: "Target",
};

const WALMART: RetailerFacts = {
  name: "Walmart",
  short: "One-hour drawings, a queue for evening drops, and a limit of five.",
  lead: "Walmart sells scarce Pokémon boxes by drawing or queue.",
  then: "A drawing is free to enter for about an hour, and a winner’s order is placed automatically.",
  glance: [
    { k: "How it sells", v: "One-hour drawings, and evening drops behind a queue [1] [2]" },
    { k: "To enter", v: "Free, signed in, one entry per account in each drawing [1]" },
    { k: "If you’re picked", v: "The order is placed for you and your card is charged [1]" },
    { k: "Limit", v: "Five packs or boxes of trading cards a visit [3]" },
  ],
  plan: [
    "**Save your address and card the day before.** They are locked in with the entry and can’t be changed afterwards [1].",
    "**Enter in the window.** It has usually been one hour, 2 to 3 PM Pacific (5 to 6 PM Eastern). You can enter several drawings at once [1].",
    "**Only enter for what you want.** A winning entry becomes an order by itself, and an entry can’t be canceled [1].",
    "**For a queue drop, be early.** They have usually started at 9 PM Eastern, 6 PM Pacific [2].",
  ],
  sections: [
    {
      id: "how-drawings-work",
      title: "How a Walmart drawing works",
      body: [
        "You pick the product, confirm the address, payment and quantity, and enter. Winners are drawn at random after the window closes, and only winners are charged [1].",
        "A drawing order can’t be combined with the rest of your cart, so one under $35 may carry a delivery fee [1].",
        "Many have fallen on a Wednesday, but not all: the last two ran on Monday 21 and Tuesday 29 December 2026 [1].",
      ],
    },
    {
      id: "queue-and-sellers",
      title: "Queue drops, limits and other sellers",
      body: [
        "Other drops open behind a waiting room on Walmart’s collectibles pages. The queue page lists most of what’s coming ahead of time, but not all of it. Being there as it opens matters: latecomers rarely get through [2].",
        "Since 5 November 2025 Walmart has limited trading cards to five packs or boxes a visit, in stores and online [3].",
        "**Read the “Sold by” line.** Walmart’s site also lists other sellers, who set their own prices. Only a listing sold by Walmart is Walmart’s price.",
      ],
    },
  ],
  ready: [
    "You are signed in, and the saved card and address are right.",
    "You are happy to be charged if the entry wins.",
    "The listing says sold and shipped by Walmart.",
    "You know what the same box costs at other stores today.",
  ],
  sources: [
    { name: "TrackaLacker", what: "How Walmart’s drawings work", url: "https://www.trackalacker.com/articles/news/walmart-draw-system-guide" },
    { name: "TrackaLacker", what: "Walmart’s Wednesday drops and queue", url: "https://www.trackalacker.com/articles/news/walmart-wednesday-pokemon-card-drops" },
    { name: "PokéBeach", what: "Walmart’s purchase limit, from 5 November 2025", url: "https://www.pokebeach.com/2025/11/walmart-imposing-purchase-limits-on-pokemon-cards-starting-november-5th" },
  ],
  drawings: "Walmart",
};

const BEST_BUY: RetailerFacts = {
  name: "Best Buy",
  short: "Invitations online for booster boxes, tickets at the door on launch day.",
  lead: "Best Buy sells booster boxes online by invitation only.",
  then: "On a launch day its stores hand out tickets for the rest before the doors open.",
  glance: [
    { k: "Online", v: "Ask for an invitation; 24 hours to buy if you get one [1] [2]" },
    { k: "In store", v: "Tickets to the front of the line before opening [1]" },
    { k: "Limits", v: "Four sleeved boosters, one bundle, one Elite Trainer Box [1]" },
    { k: "Booster boxes", v: "Online or in the app only, by invitation [1]" },
  ],
  plan: [
    "**Ask for the invitation early.** Sign in and press the invitation button on the product page. Picked shoppers get an email and 24 hours to buy [2].",
    "**For a launch, go to the store.** Tickets are handed out from the front of the line before opening, one set per product, while they last [1].",
    "**Know the limit.** The November 2025 launch rules were four sleeved boosters, one booster bundle and one Elite Trainer Box a person [1].",
    "**Check who is selling.** Best Buy’s site lists other sellers too, and they can charge far more [2].",
  ],
  sections: [
    {
      id: "launch-days",
      title: "How a launch day works",
      body: [
        "Best Buy described its process in November 2025: employees give tickets to the people at the front of the line before the store opens. A ticket lets you buy that item for a short time. Not everyone in line will get one, and each store runs its own line [1].",
        "In 2026 there were in-store launches on 30 January, 16 September, 6 November and 4 December, the last at 7 AM [3]. Best Buy doesn’t publish a yearly list, so ask your store the week before a new set.",
      ],
    },
    {
      id: "invitations",
      title: "How an invitation works",
      body: [
        "You ask on the product page, and Best Buy emails the shoppers it picks. The window to ask can close quickly, so do it as soon as you see it open [2].",
        "If one arrives you have 24 hours to order [2]. In November 2025 the booster box was sold this way and no other: online or in the app, never in a store [1].",
      ],
    },
  ],
  ready: [
    "You have asked for an invitation on the exact product you want.",
    "Your Best Buy account has a working card and address.",
    "You have asked your store when it hands out tickets.",
    "You know what the same box costs at other stores today.",
  ],
  sources: [
    { name: "Best Buy", what: "How Pokémon launches work in its stores, 10 November 2025", url: "https://corporate.bestbuy.com/?p=31666", official: true },
    { name: "TrackaLacker", what: "Best Buy’s invitations, 24 April 2026", url: "https://www.trackalacker.com/articles/news/how-to-track-pokemon-drops-at-best-buy" },
    { name: "Cardwire", what: "Best Buy’s 2026 launch days, 31 December 2026", url: "https://cardwire.com/article/best-buy-pokemon-cards" },
  ],
};

const GAMESTOP: RetailerFacts = {
  name: "GameStop",
  short: "Pre-orders around each new set, prices to check, and no returns on cards.",
  lead: "GameStop sells new sets by pre-order, and cards are final sale.",
  then: "Compare its price before you order: on scarce boxes it has asked far more than the publisher’s price.",
  glance: [
    { k: "How it sells", v: "Pre-orders and stock around each new set [1]" },
    { k: "Returns", v: "None: trading cards are final sale [2]" },
    { k: "Prices", v: "Sometimes well above the publisher’s price [1]" },
    { k: "Pro members", v: "Double the limit on most trading cards [1]" },
  ],
  plan: [
    "**Look when a set is announced.** Stock and pre-orders come around each new set, online and in stores [1].",
    "**Call your store.** For the 30th anniversary sets, stores took pre-orders in July 2026 with half paid up front [1].",
    "**Compare the price first.** Trading cards can’t be returned or exchanged, so check what other stores ask before you pay [2].",
    "**Check the limit.** One per customer on new Pokémon products was reported in May 2025; Pro members get double on most cards [1] [3].",
  ],
  sections: [
    {
      id: "prices",
      title: "What GameStop charges",
      body: [
        "GameStop doesn’t always sell at the publisher’s price. Its 30th Celebration Elite Trainer Box was listed at $100 against $50, and the Ultra-Premium Collection at $400 against $180 [1].",
        "Pro members pay about 5% less on most boxes [1]. That doesn’t close a gap like those, so the table above is worth a look first.",
      ],
    },
    {
      id: "returns",
      title: "Returns and damaged boxes",
      body: [
        "GameStop lists trading cards among the items that can’t be returned or exchanged [2]. In a store, look over the shrink-wrap and corners before you pay.",
        "Buying online, take photos before you open the parcel, so there is a record if the box arrived crushed.",
      ],
    },
  ],
  ready: [
    "You have compared the price with other stores today.",
    "You are sure: it can’t go back.",
    "You know whether you pay in full now or a deposit.",
    "You have picked a store you can reach on release day.",
  ],
  sources: [
    { name: "Cardwire", what: "GameStop’s pre-orders, prices and Pro terms, 31 December 2026", url: "https://cardwire.com/article/gamestop-pokemon-cards" },
    { name: "GameStop", what: "Help: what can’t be returned", url: "https://gamestop-cs.freshdesk.com/support/solutions/articles/156000382589-what-items-can-t-be-returned-", official: true },
    { name: "Game Rant", what: "GameStop’s limit of one per customer, 21 May 2025", url: "https://opencritic.com/news/16900/gamestop-limiting-sales-of-new-pokemon-tcg-products-to-1-per-customer" },
  ],
};

const COSTCO: RetailerFacts = {
  name: "Costco and Sam’s Club",
  short: "Members only, short online windows, and a line drawn at random.",
  lead: "Costco and Sam’s Club sell Pokémon boxes to members only.",
  then: "Drops are online, unannounced and short, so the work is done before they start.",
  glance: [
    { k: "Who can buy", v: "Members only; a Sam’s Club online drop needed Plus [1] [2]" },
    { k: "Costco’s line", v: "Places are random for everyone waiting at the start [1]" },
    { k: "Costco checkout", v: "10 minutes once you’re in [1]" },
    { k: "Sam’s Club", v: "Last big drop: Tuesday 21 July 2026, two each [2]" },
  ],
  plan: [
    "**Sign in and save your card and address.** At Costco you have 10 minutes to check out once you’re through [1].",
    "**Be in the waiting room before it starts.** Places are drawn at random from everyone there, so 20 minutes early is no better than two [1].",
    "**One device, one tab.** Turn off a VPN or Private Relay: Costco has shut members out for it [1].",
    "**Check the pack.** Clubs often sell two boxes together: compare the price of both with two single boxes.",
  ],
  sections: [
    {
      id: "costco",
      title: "How a Costco drop works",
      body: [
        "Costco announces nothing. Drops have mostly come on weekday afternoons and early evenings, Eastern time, and have lasted from a few minutes to about three and a half hours [1].",
        "The last one we know of was Monday 21 December 2026: a two-pack of Figure Collections, gone in about six minutes [1]. An Ultra-Premium Collection two-pack was held to one per membership every seven days [1].",
      ],
    },
    {
      id: "sams-club",
      title: "How a Sam’s Club drop works",
      body: [
        "The Ascended Heroes Focused Fighters box of Tuesday 21 July 2026 went online at 8 PM Pacific, 10 PM Central. It was for Plus members only, two each [2].",
        "In the clubs it went out at opening time the same day [2].",
      ],
    },
  ],
  ready: [
    "Your membership is active, and it’s Plus if you want a Sam’s Club online drop.",
    "You are signed in with a saved card and address.",
    "VPN and Private Relay are off.",
    "You have worked out the price per pack against a single box.",
  ],
  sources: [
    { name: "TrackaLacker", what: "Costco’s drops and waiting room, 22 December 2026", url: "https://www.trackalacker.com/articles/news/costco-pokemon-drops-queue" },
    { name: "Wargamer", what: "A Sam’s Club drop, 15 July 2026", url: "https://www.wargamer.com/pokemon-trading-card-game/sams-club-ascended-heroes-focused-fighters" },
  ],
};

const pokemonCenter = (region: Region): RetailerFacts => {
  const uk = region === "uk";
  return {
    name: "Pokémon Center",
    short: uk ? "The queue, the email invitations, and when your card is charged." : "The virtual queue, the email invitations, and when your card is charged.",
    lead: "Pokémon Center sells big launches behind a virtual queue.",
    then: "Some go to invited newsletter subscribers first, and a pre-order is charged when it ships.",
    glance: [
      { k: "How it sells", v: "A virtual queue, and invitations by email [1] [2]" },
      { k: "Payment", v: "Credit or debit card only on a pre-order [4]" },
      { k: "Charged", v: "When it ships, not when you order [4]" },
      { k: "Stock dates", v: "It doesn’t say when, or if, an item returns [3]" },
    ],
    plan: [
      `**Get the newsletter.** Invitations go to subscribers in the US, Canada and the UK, chosen on rules Pokémon Center doesn’t publish [2].${uk ? " The first in the UK went out on 14 July 2026 [5]." : ""}`,
      "**Join the queue once and leave it alone.** Keep the window open and don’t refresh. Extra tabs don’t help [1].",
      "**Use your own country’s site, with no VPN** [1].",
      "**Keep pre-orders apart.** Don’t mix a pre-order with something in stock, or two release dates, in one order [1] [4].",
    ],
    sections: [
      {
        id: "the-queue",
        title: "What the queue means",
        body: [
          "A queue isn’t proof of a launch: Pokémon Center also uses it to keep the site running smoothly. Being in it doesn’t mean there will be stock [1].",
          "You’re sent on by yourself when it’s your turn. Follow the limit on the product page, and check your billing and shipping addresses [1].",
        ],
      },
      {
        id: "invitations",
        title: "How an invitation works",
        body: [
          "An invitation is an email with a link of your own. It works once, on one device, and it expires. Sign in, or register, with the address it was sent to [2].",
          "Signing up with several addresses doesn’t help, and an invitation doesn’t promise stock [2].",
          ...(uk ? ["UK invitations come from pokemon@email.pokemon.com. Text message alerts are for the US only [5]."] : []),
        ],
      },
      {
        id: "payment",
        title: "When your card is charged",
        body: [
          "On a pre-order the card is checked when you order and charged when it ships. It is checked again three to five business days before, so keep it valid and with room on it [4].",
          "You can cancel only until the order starts being processed [4].",
          "Is the Pokémon Center version worth it? [What’s different in its Elite Trainer Box](/guides/pokemon-center-etb-vs-elite-trainer-box).",
        ],
      },
    ],
    ready: [
      "You have an account, and its address gets the newsletter.",
      "Your credit or debit card won’t expire before the release.",
      "You are on your own country’s site, in one window.",
      `You know what the standard box costs at other ${uk ? "shops" : "stores"} today.`,
    ],
    sources: [
      { name: "Pokémon Center", what: "Help: the virtual queue", url: "https://support.pokemoncenter.com/hc/en-us/articles/37286495522452", official: true },
      { name: "Pokémon Center", what: "Help: invitations, 6 October 2026", url: "https://support.pokemoncenter.com/hc/en-us/articles/35134190572564", official: true },
      { name: "Pokémon Center", what: "Help: when items return", url: "https://support.pokemoncenter.com/hc/en-us/articles/23363169957012", official: true },
      { name: "Pokémon Center", what: "Help: pre-orders, 13 August 2026", url: "https://support.pokemoncenter.com/hc/en-us/articles/24128350732820", official: true },
      ...(uk ? [{ name: "StockWatch", what: "UK invitations so far", url: "https://stock-watch.co.uk/guides/pokemon-center-early-access" }] : []),
    ],
  };
};

const SMYTHS: RetailerFacts = {
  name: "Smyths",
  short: "Launch mornings in store, one box each, and how a pre-order is charged.",
  lead: "Smyths sells most new Pokémon cards in store only.",
  then: "Limits are on each product’s page, and the big drops are announced on Instagram.",
  glance: [
    { k: "How it sells", v: "Many items in store only, some by Click & Collect [2]" },
    { k: "Limits", v: "One Elite Trainer Box or bundle, five packs [2]" },
    { k: "Pre-orders", v: "Charged at dispatch or collection; PayPal straight away [1]" },
    { k: "Click & Collect", v: "Usually ready in two hours, held for two days [2]" },
  ],
  plan: [
    "**Follow Smyths on Instagram.** Its last big wave, on Saturday 21 November 2026 at 8am, was announced there five days before [2].",
    "**Check the product page for your store.** It shows whether an item is in store only and the limit for each person [2].",
    "**Go at opening on a launch day.** Which? also found cards sold in store, one Elite Trainer Box a customer [3].",
    "**Pre-order with a card, not PayPal,** if you’d rather not pay until it’s sent [1].",
  ],
  sections: [
    {
      id: "pre-orders",
      title: "How a Smyths pre-order is charged",
      body: [
        "A card is charged when the order is sent or collected, and checked two to seven days before. PayPal is charged when you order [1].",
        "If the card fails, Smyths gives you 24 hours to enter it again. Release dates can move, and if the price falls before release you pay the lower one [1].",
      ],
    },
    {
      id: "click-and-collect",
      title: "Click & Collect",
      body: [
        "Orders are usually ready within two hours and held for two days. If you don’t pick one up, £2 is kept from the refund [2].",
        "“Expected in stock” on a product page is a guide, not a promise [2].",
      ],
    },
  ],
  ready: [
    "You have checked the limit on the product page.",
    "You know your store’s opening time on launch day.",
    "The card on your pre-order won’t expire before the release.",
    "You know what the same box costs at other UK shops today.",
  ],
  sources: [
    { name: "Smyths Toys", what: "How pre-orders work", url: "https://www.smythstoys.com/uk/en-gb/pre-order", official: true },
    { name: "StockWatch", what: "Pokémon cards at Smyths, 31 December 2026", url: "https://stock-watch.co.uk/guides/smyths-pokemon-cards" },
    { name: "Which?", what: "Where to buy Pokémon cards in the UK, 19 October 2026", url: "https://www.which.co.uk/news/article/where-to-buy-pokemon-cards-in-the-uk-aRef29E0mLcf" },
  ],
};

const ARGOS: RetailerFacts = {
  name: "Argos",
  short: "Argos Drop: a draw in the app, and 24 hours to buy if you win.",
  lead: "Argos sells scarce Pokémon boxes by a draw in its app.",
  then: "It’s free to enter, one entry each, and a winner has 24 hours to buy.",
  glance: [
    { k: "How it sells", v: "Argos Drop, a draw in the app only [1]" },
    { k: "To enter", v: "Free, signed in, aged 18 or over, in the UK [1] [2]" },
    { k: "Entries", v: "One per customer, account and device for each product [2]" },
    { k: "If you win", v: "24 hours to buy one [1]" },
  ],
  plan: [
    "**Get the Argos app and sign in.** There is no draw on the website [1].",
    "**Press “Request an invite” while the draw is open.** It’s random, so timing inside the window makes no difference [1].",
    "**Turn on notifications.** Winners hear by email and in the app. If you didn’t win, you won’t be told [1].",
    "**Buy with the same account within 24 hours.** An invitation can’t be passed on [1].",
  ],
  sections: [
    {
      id: "argos-drop",
      title: "How Argos Drop works",
      body: [
        "Argos picks winners at random and invites them to buy one. Its terms for the Delta Reign Elite Trainer Box, drawn from Monday 7 December 2026, promised at least 1,500 invitations [2].",
        "Under those terms winners are drawn within two weeks and contacted within 28 days, so a quiet week isn’t a no [2].",
      ],
    },
    {
      id: "collection-and-returns",
      title: "Collection, shops and returns",
      body: [
        "Cards haven’t been sold over the counter at Argos since May 2026: they are in the app, mostly for Click & Collect [3].",
        "A packet of cards that has been opened can’t be returned [3].",
      ],
    },
  ],
  ready: [
    "The Argos app is installed and you’re signed in.",
    "Notifications and email from Argos reach you.",
    "You have entered once, on one device.",
    "You know what the same box costs at other UK shops today.",
  ],
  sources: [
    { name: "Argos", what: "Help: Argos Drop questions", url: "https://help.argos.co.uk/help/my-account/argos-drop-draw:-frequently-asked-questions/argos-drop-draw", official: true },
    { name: "Argos", what: "Argos Drop terms and conditions", url: "https://www.argos.co.uk/features/argos-drop-terms-and-conditions-9829622", official: true },
    { name: "StockWatch", what: "Pokémon cards at Argos, 24 December 2026", url: "https://stock-watch.co.uk/guides/argos-pokemon-cards" },
  ],
};

const AMAZON_UK: RetailerFacts = {
  name: "Amazon UK",
  short: "Ask for an invitation, wait for the email, and check who the seller is.",
  lead: "Amazon UK sells scarce Pokémon boxes by invitation.",
  then: "You ask on the product page, and if you’re chosen an email gives you a set time to buy.",
  glance: [
    { k: "How it sells", v: "“Request invitation” on the product page [1] [2]" },
    { k: "To ask", v: "Free, signed in [1]" },
    { k: "If you’re chosen", v: "An email, and a timer to buy by [1]" },
    { k: "Watch for", v: "Other sellers on the same page, at their own prices [1]" },
  ],
  plan: [
    "**Ask as soon as the page is up.** Invitations go out as stock arrives, in more than one round [1].",
    "**Watch the email on that account.** The invitation runs out: the 30th Celebration Elite Trainer Box page gave 72 hours [1].",
    "**Don’t ask twice.** A request that isn’t picked stays in for the next round [1].",
    "**Read “Sold by” before you pay.** A button that says buy now, on a box that needs an invitation, is often another seller [1].",
  ],
  sections: [
    {
      id: "how-invitations-work",
      title: "How an invitation works",
      body: [
        "Asking isn’t an order, and nothing is charged. If you’re chosen, you get an email with a link and a time to buy by [1].",
        "If the time runs out you have to ask again. There is no published schedule for the next round [1].",
      ],
    },
    {
      id: "sellers",
      title: "Amazon or another seller",
      body: [
        "Invitations are only for what Amazon sells itself. Another seller’s listing of the same box has an ordinary “Add to Basket” button and its own price, sometimes several times higher, so check that the seller line says Amazon [1].",
        "For a sealed box, the seller matters as much as the price: [how to spot a resealed one](/guides/how-to-avoid-resealed-pokemon-products).",
      ],
    },
  ],
  ready: [
    "You have asked on the exact product, signed in.",
    "Email from Amazon reaches your inbox.",
    "The listing says it’s sold by Amazon.",
    "You know what the same box costs at other UK shops today.",
  ],
  sources: [
    { name: "StockWatch", what: "Amazon UK invitations, 28 November 2026", url: "https://stock-watch.co.uk/guides/amazon-request-invitation-pokemon" },
    { name: "Which?", what: "Where to buy Pokémon cards in the UK, 19 October 2026", url: "https://www.which.co.uk/news/article/where-to-buy-pokemon-cards-in-the-uk-aRef29E0mLcf" },
  ],
};

const FACTS: Record<RetailerSlug, (region: Region) => RetailerFacts> = {
  "pokemon-cards-at-target": () => TARGET,
  "pokemon-cards-at-walmart": () => WALMART,
  "pokemon-cards-at-best-buy": () => BEST_BUY,
  "pokemon-cards-at-gamestop": () => GAMESTOP,
  "pokemon-cards-at-costco-and-sams-club": () => COSTCO,
  "how-to-buy-from-pokemon-center": pokemonCenter,
  "pokemon-cards-at-smyths": () => SMYTHS,
  "pokemon-cards-at-argos": () => ARGOS,
  "pokemon-cards-amazon-uk-invitations": () => AMAZON_UK,
};

export const RETAILER_SLUGS = Object.keys(FACTS) as RetailerSlug[];
export const isRetailerSlug = (slug: string): slug is RetailerSlug => slug in FACTS;
export const retailerFacts = (slug: RetailerSlug, region: Region): RetailerFacts => FACTS[slug](region);
