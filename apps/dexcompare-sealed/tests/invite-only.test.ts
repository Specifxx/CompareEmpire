import { test } from "node:test";
import assert from "node:assert/strict";
import { inviteOnlyUrl, inviteText, isInviteOnly } from "../src/lib/invite-only";
import { priceOf } from "../src/lib/importer";
import type { FeedProduct } from "../src/lib/feeds";

const INVITE = [
  "Prismatic Evolutions Super Premium Collection - Invite Only",
  "Charizard Ultra Premium Collection (invitation only)",
  "Available by invitation",
  "Raffle entry: Elite Trainer Box",
  "Lottery sale - Booster Bundle",
  "This product is only available to invited customers",
  "Request an invite to purchase this item",
  "Enter the draw for a chance to buy",
  "Enter by lottery in Japan",
  "Purchase ballot: winners will be contacted by email",
  "Pre order price £160 release day price £180 Pre orders are limited to Pokemon league attendees only", // Dice Cup Cafe (UK), 22 December 2026
];
const BUYABLE = [
  "Destined Rivals Booster Box",
  "Lucky Hits Pokémon Booster Box",
  "Invite your friends and earn store credit with every order",
  "Join our Discord: invite link on the home page",
  "Pokémon TCG: Draw Deck Starter",
  "Shuffle and draw: Commander Deck",
  "Power Reserve (Jungle) Theme Deck",
  "Orders are limited to 2 per customer only",
  "Members earn points on every order",
  "with no English booster box and Japanese boxes sold by lottery in Japan, sealed 30th Celebration boxes are hard to find", // GD Games (Australia), 25 December 2026
];

test("invite-only wordings are caught, ordinary titles are not", () => {
  for (const t of INVITE) assert.equal(isInviteOnly(t), true, t);
  for (const t of BUYABLE) assert.equal(isInviteOnly(t), false, t);
});

test("a listing link says it too", () => {
  assert.equal(inviteOnlyUrl("https://www.cellysports.com/products/raffle-purchase?variant=46453179515128"), true);
  assert.equal(inviteOnlyUrl("https://shop.example/products/ultra-premium-invite-only"), true);
  assert.equal(inviteOnlyUrl("https://luckyhits.shop/products/destined-rivals-booster-box?variant=1"), false);
});

test("inviteText strips HTML", () => {
  assert.equal(isInviteOnly(inviteText(["Box", "tags", "<p>Sold <b>invite only</b>.</p>"])), true);
});

test("priceOf never prices an invite-only product", () => {
  const p: FeedProduct = { id: "x", title: "x", url: "https://s/x", imageUrl: null, currency: null, variants: [{ priceCents: 5000, available: true }], inviteOnly: true };
  const box = identify("Pokemon Surging Sparks Booster Box") as SealedIdentity;
  assert.equal(priceOf(p, 0, box), null);
  assert.notEqual(priceOf({ ...p, inviteOnly: false }, 0, box), null);
});

import { gatedRelease, gatedStoreRow } from "../src/lib/invite-only";
import { identify, type SealedIdentity } from "../src/lib/sealed-title";

test("GameOn's tagged releases are gated; other stores' pre-orders are not", () => {
  assert.equal(gatedRelease("https://www.gameon.games", ["Pre-order"]), true);
  assert.equal(gatedRelease("https://www.gameon.games", ["Booster Box"]), false);
  assert.equal(gatedRelease("https://other.example", ["Pre-order"]), false);
  assert.equal(gatedStoreRow("gameon", true), true);
  assert.equal(gatedStoreRow("gameon", false), false);
});

test("Dice Cup Cafe's pre-orders are for its league players, also where only the title says pre-order", () => {
  const base = "https://dicecupcafe.co.uk";
  assert.equal(gatedRelease(base, ["Pokemon", "TCG"], "Pokemon Mega Evolution Flowing Fists Booster Bundle PRE ORDER"), true);
  assert.equal(gatedRelease(base, ["Pokemon", "TCG"], "Pokemon Day 2027 Collection PRE ORDER"), true);
  assert.equal(gatedRelease(base, ["Pokemon", "TCG"], "Pokemon Delta Reign Booster Box"), false);
  assert.equal(gatedRelease("https://other.example", ["Pokemon"], "Pokemon Mega Evolution Flowing Fists Booster Bundle PRE ORDER"), false);
});

test("a Spanish edition marked ES at the end is refused", () => {
  assert.equal(identify("Pokemon TCG Scarlet & Violet: Stellar Crown - Booster Box ES"), "foreign");
  assert.notEqual(identify("Pokemon TCG Scarlet & Violet: Stellar Crown - Booster Box"), "foreign");
});

test("Thistle Tavern's player-tagged and Obsidia's lottery-tagged products are gated", () => {
  assert.equal(gatedRelease("https://thistletavern.com", ["Delta Reign", "limit1", "Pokémon", "Pokémon Player"]), true);
  assert.equal(gatedRelease("https://thistletavern.com", ["Delta Reign", "Pokémon"]), false);
  assert.equal(gatedRelease("https://obsidia-tcg.store", ["Elite Trainer Box", "lottery", "R14161"]), true);
  assert.equal(isInviteOnly(inviteText(["Delta Reign Elite Trainer Box", "Elite Trainer Box, lottery, R14161"])), true);
  assert.equal(gatedStoreRow("thistletavern", true), true);
});
