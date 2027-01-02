// A listing a visitor cannot simply buy: "invite only", "by invitation", a raffle, a lottery or a draw entry, a "request an
// invite" page (2026-11-12, a visitor's report: most of the cheapest prices were invite-only offers). Such a price is not
// one anyone can pay, so it is never a store's price, never the cheapest and never a deal: the importer leaves it out and the
// reader drops any such row an older export still holds. Read from the title, the handle, the tags, the description and the
// variant names; rules here may only refuse more, never loosen. A store's own name ("Lucky Hits") is not a signal.
const INVITE_ONLY = new RegExp(
  [
    // "invite only", "invite-only", "invitation only", "invited customers only", "by invitation", "invitation required"
    String.raw`\binvit(?:e|ed|ation)[- ]?only\b`,
    String.raw`\bby[- ]invit(?:e|ation)\b`,
    String.raw`\binvit(?:e|ation)s?\s+(?:required|needed|only)\b`,
    String.raw`\b(?:available|sold|offered|open)\s+(?:to|for)\s+invited\s+(?:customers|members|buyers|accounts)\b`,
    String.raw`\b(?:request|apply\s+for)\s+(?:an?\s+)?invit(?:e|ation)\b`,
    // the shop's own regulars: "Pre orders are limited to Pokemon league attendees only"
    String.raw`\b(?:pre-?\s?orders?|orders?|purchases?|sales?)\s+(?:is|are)\s+(?:limited|restricted|reserved)\s+(?:to|for)\s+(?:[^\s.,;!?]+\s+){0,4}(?:attendees|members|regulars|players)\s+only\b`,
    // raffles, lotteries, ballots and draws: the buyer wins the right to buy
    String.raw`\braffle\b`,
    // not "Japanese boxes sold by lottery in Japan": how the box is sold over there, on a shop's page that sells it to anyone
    String.raw`\blotter(?:y|ies)\b(?<!\bboxes\s+sold\s+by\s+lottery(?=\s+in\s+Japan\b))`,
    String.raw`\b(?:purchase\s+)?ballot\b`,
    String.raw`\bdraw\s+(?:entry|entries|ticket)\b`,
    String.raw`\benter\s+(?:the\s+|our\s+)?(?:draw|lottery|raffle)\b`,
    String.raw`\bselected\s+(?:customers|buyers|winners)\s+(?:only|will\s+be)\b`,
    String.raw`\bwinners?\s+(?:only|will\s+be\s+(?:contacted|notified|emailed))\b`,
  ].join("|"),
  "i",
);

/** Whether the text says the item is sold only by invitation, raffle, lottery or draw. */
export function isInviteOnly(text: string | null | undefined): boolean {
  return !!text && INVITE_ONLY.test(text.replace(/[_/]+/g, " "));
}

/** Parts joined into one text for isInviteOnly. */
export function inviteText(parts: readonly (string | null | undefined)[]): string {
  return parts
    .filter((s): s is string => typeof s === "string" && s.length > 0)
    .map((s) => s.replace(/<[^>]+>/g, " "))
    .join(" \n ");
}

/** A listing's own link: `/products/raffle-purchase`, `…-invite-only-…`. The slug's dashes are spaces to the rules above. */
export function inviteOnlyUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    return isInviteOnly(decodeURIComponent(new URL(url).pathname).replace(/-/g, " "));
  } catch {
    return false;
  }
}

// Stores that put releases behind an account gate ("Gatekeeper": sign in, an account at least 7 days old, a prior order, a raffle entry)
// without saying so in the feed (2026-11-12, GameOn.games UK: ETBs at £49.99 against a £109.99 market, tagged only "Pre-order"; the
// page HTML carries "gate_keeper" / "Raffle Entry"). A store listed here has its tagged release products left out.
const GATED_RELEASES: Record<string, { host: string; tag?: RegExp; title?: RegExp }> = {
  gameon: { host: "gameon.games", tag: /^pre-?orders?$/i },
  // Thistle Tavern (UK): "sign in to buy this restricted product", three event tickets in 56 days to qualify as a Local Player; tagged "<Game> Player".
  thistletavern: { host: "thistletavern.com", tag: /(?:^|\s)player$/i },
  // Obsidia TCG (UK): "allocated via the Lottery System"; tagged "lottery" (a tag the invite-only reader also refuses at import).
  obsidiatcg: { host: "obsidia-tcg.store", tag: /^lottery$/i },
  // Dice Cup Cafe (UK): "Pre orders are limited to Pokemon league attendees only" is written on two of its four pre-orders (22 Dec 2026).
  // The other two say only PRE ORDER in the title, and one was the only UK price for its product.
  dicecupcafe: { host: "dicecupcafe.co.uk", title: /\bpre[- ]?orders?\b/i },
};

/** Whether a store known to gate its releases lists this product as one (by host and tag, or by host and title). */
export function gatedRelease(base: string, tags: string[] | string | undefined, title?: string): boolean {
  const list = Array.isArray(tags) ? tags : (tags ?? "").split(",");
  return Object.values(GATED_RELEASES).some((g) => base.includes(g.host) && (list.some((t) => !!g.tag?.test(t.trim())) || !!g.title?.test(title ?? "")));
}

/** An in-stock row of a store that gates its releases: its price is not one a visitor can pay, and an older export cannot say which rows are releases. */
export function gatedStoreRow(store: string | undefined, inStock: unknown): boolean {
  return !!store && store.replace(/-kr$/, "") in GATED_RELEASES && inStock === true;
}
