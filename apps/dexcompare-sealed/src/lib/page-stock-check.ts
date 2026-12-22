// The product page says what the feed cannot. A Shopify feed reports `available: true` for a box the store will not sell online:
// stock held for the shop counter ("In Store Only"), a shop whose checkout is switched off ("Online ordering temporarily
// unavailable"). Visitors found these as the cheapest "in stock" prices (Reddit, 2026-11-09: Dynamic Card Collectors, Wulf
// Gaming and CARDPOPUSA on the Delta Reign ETB). The importer opens the page of every row that would sit among the cheapest
// in stock and writes the rows that fail as sold out. Rules here may only refuse more, never loosen; a page that cannot be read
// is believed (fail open), so a slow store never empties the site.

// Page text outside scripts, styles, svg and comments. The wording of a theme's script (Wulf's "Not sold online" sits in the
// JS of every product page) must not count; only what the server rendered into the page does.
export function visiblePageText(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|svg|noscript|template)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/\s+/g, " ");
}

// The whole shop cannot take an order online: the same banner shows on every product page.
const SHOP_CLOSED_ONLINE = new RegExp(
  [
    String.raw`\bonline\s+(?:ordering|orders|shopping|store|checkout)\s+(?:is\s+|are\s+)?(?:currently\s+|temporarily\s+)?(?:unavailable|disabled|closed|paused|suspended|offline|not\s+available)\b`,
    String.raw`\bwebsite\s+(?:is\s+)?(?:currently\s+)?(?:closed|not\s+taking\s+orders)\b`,
    String.raw`\bnot\s+(?:currently\s+)?(?:accepting|taking)\s+(?:any\s+)?online\s+orders\b`,
    // Columbus Card Shop, 2026-12-22: "Our online store is not currently accepting orders until we can ensure the shop is adequately stocked!"
    String.raw`\b(?:online\s+store|online\s+shop|web\s?store|website)\s+is\s+(?:not\s+currently|currently\s+not|not)\s+(?:accepting|taking)\s+(?:any\s+)?orders\b(?!\s+(?:from|for|to|on|over|under|below|outside|with|in)\b)`,
  ].join("|"),
  "i",
);

// The whole shop hands orders over at the counter and posts nothing: a visitor anywhere else cannot buy (2026-12-22, the cheapest shops on
// 30-odd products were like this). Whole sentences about the shop's own orders only, each from a real shop: Larry's Game Store ("We are
// currently doing in-store pickup only. We are not shipping any orders."), Dark Vassal Gaming ("All online orders are for in-store pickup at
// Cedar Falls or Cedar Rapids."), Collection House Cafe ("In-store pickup only — we do not ship."), Common Ground Games ("Shipping Methods:
// We do not ship"), Game Realm ("All items are in-store pick up only."). "Pickup available", a menu's "(Pickup Only)", one item's "local
// pick-up only" and "we do not ship internationally" are not a shop that posts nothing.
const PICKUP = String.raw`(?:in[- ]?store|local|store)\s+pick[- ]?up`;
// What follows decides: "we do not ship to Hawaii", "not shipping orders until 2 January", "pickup only on cases" and "for store pickup or
// delivery" are a shop that posts.
const NO_BUT = String.raw`(?!\s+(?:any\s+\w+\s+)?(?:to|on|out|over|outside|internationally|overseas|abroad|worldwide|directly|tracked|until|till|before|during|from|with|without|via|by|after|every|this|today|tomorrow|between|for|at|in|due|because|while|as|again|next|if|when|through|unless|except)\b)`;
const ONLY = String.raw`(?!\s*[/&])(?!\s+(?:or|and|unless|except|for|on|until|till|through|during|this|today|between|from|while|due|if|when)\b)`;
const SHOP_PICKUP_ONLY = new RegExp(
  [
    String.raw`\bwe\s+are\s+(?:currently\s+)?(?:doing|offering)\s+${PICKUP}\s+only\b${ONLY}`,
    String.raw`\bwe\s+are\s+(?:currently\s+)?only\s+offering\s+${PICKUP}\b${ONLY}`,
    String.raw`\bwe\s+(?:currently\s+)?only\s+offer\s+${PICKUP}\b${ONLY}`,
    String.raw`\bwe\s+are\s+(?:currently\s+)?not\s+(?:currently\s+)?shipping\s+(?:any\s+)?orders\b${NO_BUT}`,
    String.raw`\ball\s+(?:online\s+)?orders\s+are\s+for\s+${PICKUP}\b${ONLY}`,
    String.raw`\ball\s+items\s+are\s+(?:for\s+)?${PICKUP}\s+only\b${ONLY}`,
    String.raw`\bpick[- ]?up\s+only\s*(?:[—–,.;:-]|&[a-z]+;)?\s*we\s+do(?:\s+not|n['’]t)\s+ship\b${NO_BUT}`,
    String.raw`\bshipping\s+methods?\s*:?\s*we\s+do(?:\s+not|n['’]t)\s+ship\b${NO_BUT}`,
  ].join("|"),
  "i",
);

// The same, in the words shops use on their own shipping policy page, where every sentence is about the shop: Balance Gaming ("We
// currently do not ship orders. All orders placed online are for pick-up only."), Cosmic Games ("Shipping is not available at this time."),
// Common Ground Games ("does not ship and our website orders are for in-store pickup only").
const POLICY_POSTS_NOTHING = new RegExp(
  [
    // The sentence starts with "Shipping": "International shipping is not available at this time" is another matter.
    String.raw`(?<=(?:^|[.!?:|•]|\bpolicy)\s*)shipping\s+is\s+(?:currently\s+)?not\s+(?:currently\s+)?available\s+at\s+this\s+time\b`,
    String.raw`\bwe\s+(?:currently\s+)?do(?:\s+not|n['’]t)\s+(?:currently\s+)?ship\s+(?:any\s+)?orders\b${NO_BUT}`,
    String.raw`\b(?:all|website|web|online)\s+orders\s+(?:placed\s+online\s+)?are\s+for\s+(?:(?:in[- ]?store|local|store)\s+)?pick[- ]?up\s+only\b${ONLY}`,
  ].join("|"),
  "i",
);

// This listing is collected, never posted (Top Deck Gaming, Strathfield: "This item cannot be shipped."). "Cannot be shipped to PO boxes" is a
// shipping policy.
const ITEM_NOT_POSTED = new RegExp(String.raw`\bthis\s+(?:item|product)\s+(?:can\s*not|can['’]t|will\s+not|won['’]t)\s+be\s+(?:shipped|posted|mailed)\b${NO_BUT}(?!\s+(?:separately|together|prior)\b)`, "i");

// This item is for the shop counter only.
const ITEM_NOT_ONLINE = /\bin[- ]?store\s+only\b|\bnot\s+(?:sold|available(?:\s+to\s+buy)?)\s+online\b|\bavailable\s+(?:to\s+buy\s+)?in[- ]?(?:store|person)\s+only\b|\bin[- ]?(?:store|person)\s+purchase\s+only\b|\bnot\s+available\s+for\s+(?:online\s+)?(?:purchase|shipping|delivery)\b/i;

// Markup a theme renders for a held-for-the-shop product (Wulf Gaming: `<form class="wsc-form ... is-instore">`).
const ITEM_HELD_CLASS = /\bclass\s*=\s*["'][^"']*\b(?:is-instore|in-store-only|instore-only)\b[^"']*["']/i;

// The page gates the sale behind an account, a raffle or an invitation: a price a visitor cannot simply pay (2026-11-12, Reddit on the
// Delta Reign ETB: "most of the cheapest prices are invite only", raffles, lotteries, "play at the shop's card events a few times" to
// qualify). GameOn.games' Gatekeeper says "Please sign in to view this release", "Account at least 7 days old", "At least 1 prior
// order", "Raffle Entry" and carries `gate_keeper` in its markup. Wording only a gate uses; a bare "raffle" in a footer does not count.
const SALE_GATED = new RegExp(
  [
    String.raw`\braffle\s+entr(?:y|ies)\b|\benter\s+(?:the\s+|our\s+)?(?:raffle|lottery|draw)\b|\blottery\s+(?:entry|sale)\b`,
    String.raw`\ballocated\s+via\s+the\s+lottery\b|\blottery\s+system\b|\brestricted\s+product\b|\bqualify\s+you\s+as\s+a\s+local\s+player\b`,
    String.raw`\bsign\s*in\s+to\s+view\s+(?:this|the)\s+(?:release|product|item)\b`,
    String.raw`\baccount\s+(?:must\s+be\s+|needs\s+to\s+be\s+)?at\s+least\s+\d+\s+(?:days?|weeks?|months?)\s+old\b`,
    String.raw`\bat\s+least\s+\d+\s+prior\s+orders?\b|\bspent\s+at\s+least\s+[£$€]\s?\d`,
    String.raw`\binvit(?:e|ation)[- ]?only\b|\bby\s+invitation\b|\binvitation\s+(?:required|only)\b|\brequest\s+(?:an?\s+)?invit(?:e|ation)\b`,
    String.raw`\b(?:must|need\s+to|required\s+to)\s+(?:have\s+)?(?:attend(?:ed)?|play(?:ed)?)\b[^.]{0,80}\bevents?\b`,
    String.raw`\bto\s+(?:qualify|be\s+eligible)\s+(?:to\s+(?:buy|purchase)|for\s+(?:purchase|this\s+release))\b`,
  ].join("|"),
  "i",
);
// Markup of the Gatekeeper app (present without JavaScript).
const GATE_MARKUP = /\bgate_keeper\b|\bgatekeeper\.[a-z0-9.-]+|data-verify-checkout-releases-only/i;

export type PageVerdict = { ok: true } | { ok: false; reason: string; shopWide: boolean };

/** What a product page's own text says about buying it online. Pure. */
export function pageStockVerdict(html: string): PageVerdict {
  const text = visiblePageText(html);
  if (SHOP_CLOSED_ONLINE.test(text)) return { ok: false, reason: "online ordering unavailable", shopWide: true };
  if (SHOP_PICKUP_ONLY.test(text)) return { ok: false, reason: "in-store pickup only, nothing is posted", shopWide: true };
  if (ITEM_NOT_ONLINE.test(text)) return { ok: false, reason: "in store only", shopWide: false };
  if (ITEM_NOT_POSTED.test(text)) return { ok: false, reason: "collected from the shop, never posted", shopWide: false };
  // The class check runs on the raw page but only counts markup, never script text (scripts removed here).
  const markup = html.replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style|svg|noscript|template)\b[\s\S]*?<\/\1>/gi, " ");
  if (ITEM_HELD_CLASS.test(markup)) return { ok: false, reason: "held for the shop", shopWide: false };
  if (SALE_GATED.test(text) || GATE_MARKUP.test(html)) return { ok: false, reason: "sale gated (raffle, invite or account rules)", shopWide: false };
  return { ok: true };
}

/** Whether a shop's own shipping policy says it posts nothing at all. Pure; a policy that says anything else is believed. */
export function policyPostsNothing(html: string): boolean {
  const text = visiblePageText(html);
  return SHOP_PICKUP_ONLY.test(text) || POLICY_POSTS_NOTHING.test(text);
}

// How long a shop stays on the shared list after its own pages last said so: a run may fail to open it, or find nothing in stock to open.
const CLOSED_SHOP_MS = 72 * 3600_000;

/**
 * data/public/closed-shops.json: shop key -> when its own pages last said a visitor cannot order from it. TCG Prices reads it (its
 * lib/import/sisters.ts closedShopHosts): a shop that posts none of its Pokémon posts none of its other games either.
 */
export function nextClosedShops(prev: Record<string, string>, closed: readonly string[], now = new Date()): Record<string, string> {
  const kept = Object.entries(prev).filter(([, at]) => now.getTime() - Date.parse(at) <= CLOSED_SHOP_MS);
  return Object.fromEntries([...kept, ...closed.map((key) => [key, now.toISOString()] as const)].sort(([a], [b]) => a.localeCompare(b)));
}
