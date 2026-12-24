import { test } from "node:test";
import assert from "node:assert/strict";
import { nextClosedShops, pageStockVerdict, policyPostsNothing } from "../src/lib/page-stock-check";
import { closedHosts } from "../src/lib/closed-shops";
import { demoteListedShops, demoteShopsThatPostNothing, verifyCheapestPages, type ImportRow, type StoreRead } from "../src/lib/importer";
import { RateLimitedError } from "../src/lib/scrape-http";

// Real wordings from the Delta Reign Elite Trainer Box pages, 2026-11-09.
const DYNAMIC = `<main><div><span class="dcc-instore__title">In Store Only</span><span class="dcc-instore__sub">This item is available to buy in person at our store.</span></div><button>Add to cart</button></main>`;
const CARDPOP = `<div class="announcement">*ONLINE ORDERING TEMPORARILY UNAVAILABLE</div><main><h1>Pokemon - Delta Reign - Elite Trainer Box</h1></main>`;
const WULF_HELD = `<script>t.textContent='Not sold online. Come in to buy this one.'; function instore(v){}</script><form class="wsc-form wsc-rise is-instore"><button>Available in store only</button></form>`;
const WULF_NORMAL = `<script>t.textContent='Not sold online. Come in to buy this one.'; var label='Available in store only'; .wsc-atc.is-instore{}</script><style>.wsc-form.is-instore{}</style><form class="wsc-form wsc-rise"><button>Add to cart</button></form>`;
const FINE = [
  `<main><p>Pickup available at Noblesville</p><p>Usually ready same day</p><button>Add to cart</button></main>`,
  `<main>Reserve for in-store pickup · Madison, TN <button>Add to bag →</button></main>`,
  `<main>Presale item. Release date 11/6/2026.<button>Add to cart</button></main>`,
  `<footer>We also sell in our store. Online orders ship in 2 days.</footer>`,
];

test("pages that cannot be bought online are refused", () => {
  assert.equal(pageStockVerdict(DYNAMIC).ok, false);
  const c = pageStockVerdict(CARDPOP);
  assert.equal(c.ok, false);
  assert.equal(c.ok === false && c.shopWide, true);
  assert.equal(pageStockVerdict(WULF_HELD).ok, false);
});

test("pages that can be bought are believed, and theme script text does not count", () => {
  assert.equal(pageStockVerdict(WULF_NORMAL).ok, true);
  for (const h of FINE) assert.equal(pageStockVerdict(h).ok, true, h);
});

function read(key: string, rows: [string, number][]): StoreRead {
  const mk = ([url, priceCents]: [string, number]): ImportRow =>
    ({ identity: { groupKey: "me6|etb" } as never, title: "Delta Reign Elite Trainer Box", url, priceCents, inStock: true, imageUrl: null });
  return { store: { key, name: key, base: `https://${key}.example`, market: "US", country: "US", platform: "shopify" } as never, ok: true, error: null, rows: rows.map(mk), products: rows.length, rediscovered: false, ms: 0 };
}

test("a failing row is written as sold out, the next cheapest is opened, a closed shop loses every row", async () => {
  const reads = [
    read("instore", [["https://instore.example/products/a", 7500]]),
    read("closed", [["https://closed.example/products/a", 7999], ["https://closed.example/products/b", 9999]]),
    read("fine", [["https://fine.example/products/a", 8000]]),
    read("down", [["https://down.example/products/a", 8100]]),
  ];
  const pages: Record<string, string | null> = {
    "https://instore.example/products/a": DYNAMIC,
    "https://closed.example/products/a": CARDPOP,
    "https://fine.example/products/a": FINE[0],
    "https://down.example/products/a": null, // unreadable: believed
  };
  const out = await verifyCheapestPages(reads, async (u) => pages[u.replace("?country=US", "")] ?? null, 60_000);
  assert.deepEqual(reads.map((r) => r.rows.map((x) => x.inStock)), [[false], [false, false], [true], [true]]);
  assert.deepEqual(out.closedShops, ["closed"]);
  assert.equal(out.demoted.length, 2);
});

import { pageStockVerdict as gateVerdict } from "../src/lib/page-stock-check";
test("a gated release page is not a buyable price", () => {
  const gated = [
    '<div class="gate_keeper"><h2>Please sign in to view this release</h2><li>Account at least 7 days old</li><li>At least 1 prior order</li><button>Enter raffle</button></div>',
    "<p>To qualify you must have attended our local card events a few times.</p>",
    "<p>Invite only: request an invite below.</p>",
  ];
  for (const h of gated) assert.equal(gateVerdict(`<html><body>${h}</body></html>`).ok, false, h);
  const plain = "<html><body><h1>Delta Reign ETB</h1><p>Win a prize in our monthly raffle at the shop. Free delivery over £50.</p><button>Add to cart</button></body></html>";
  assert.equal(gateVerdict(plain).ok, true);
});

test("Thistle Tavern and Obsidia gate wording", () => {
  for (const h of ["Please sign in with your Thistle Tavern customer account to buy this restricted product", "This product is allocated via the Lottery System"])
    assert.equal(gateVerdict(`<html><body><p>${h}</p></body></html>`).ok, false, h);
});

// Read on the shops' own pages on 2026-12-22. A visitor who cannot walk in cannot buy from any of them.
test("a shop that takes no orders, or posts none, loses every row", () => {
  for (const h of [
    "Our online store is not currently accepting orders until we can ensure the shop is adequately stocked!", // Columbus Card Shop
    "We are currently doing in-store pickup only. We are not shipping any orders.", // Larry's Game Store
    "WE ARE CURRENTLY NOT SHIPPING ORDERS. LOCAL PICKUP ONLY.",
    "All online orders are for in-store pickup at Cedar Falls or Cedar Rapids.", // Dark Vassal Gaming
    "📍 In-store pickup only — we do not ship. Collect at our Chicago shop.", // Collection House Cafe
    "Shipping Methods: We do not ship Hold Time: Orders not picked up after 14 days will be cancelled", // Common Ground Games
    "How To Get: All items are in-store pick up only.", // Game Realm
    "Due to limited stock, we only offer store pick up", // Twin Moons TCG
  ]) {
    const v = pageStockVerdict(`<header>${h}</header><main><h1>Delta Reign Booster Box</h1><button>Add to cart</button></main>`);
    assert.equal(v.ok === false && v.shopWide, true, h);
  }
  const item = pageStockVerdict("<main><p>Pickup only — Strathfield</p><p>This item cannot be shipped.</p><button>Add to cart</button></main>"); // Top Deck Gaming
  assert.deepEqual(item, { ok: false, reason: "collected from the shop, never posted", shopWide: false });
});

test("a shop that posts is believed, whatever else it says about pickup and shipping", () => {
  for (const h of [
    "(Local Pick-Up Only) Pokemon Scarlet & Violet: 151 Ultra Premium Collection", // another product's title (AC Games)
    "Warehouse - Shipping Only In stock Flagstaff - In Store Pickup Only Out of stock", // Geekery
    "Mystery Blind Box Figures (Pickup Only)", // a menu
    "We do not ship internationally.",
    "We don't ship on weekends or holidays.",
    "We do not ship tracked packages to PO BOXES.",
    "We do not ship to P.O. Boxes.",
    "No shipping on Saturdays.",
    "Sorry! We don't ship here.",
    "We don't ship directly to the US.",
    "We don't currently ship overseas.",
    "Order online, pick up at Cedar Falls or Cedar Rapids", // Dark Vassal's other line, which on its own proves nothing
    "Shipping is currently on pause until December 30th. Orders placed now go out then.", // WP Games: an order still arrives
    "We are not shipping orders until January 2nd.",
    "We are not shipping orders this week.",
    "All online orders are for store pickup or delivery.",
    "We are offering local pickup only on booster cases.",
    "Our website is not accepting orders from outside Canada.",
    "This item cannot be shipped to Alaska or Hawaii.",
    "This item will not be shipped early under any circumstances.",
    "This item will not be shipped out or officially available until after the above release date.", // Mystical Spark TCG
  ])
    assert.deepEqual(pageStockVerdict(`<header>${h}</header><main><button>Add to cart</button></main>`), { ok: true }, h);
});

// The listing's own page with its title and its order form; `said` stands below them, `above` before the page's own part.
const ITEM = "https://shop.example/products/delta-reign-booster-box?variant=11";
const ORDER = '<button type="submit" name="add">Add to cart</button>';
const itemPage = (said: string, above = "", order = ORDER) =>
  `<html class="no-js"><body>${above}<main><h1>Delta Reign Booster Box</h1><form action="/cart/add"><input type="hidden" name="id" value="11">${order}</form>${said}</main></body></html>`;

// Each stood on the page of a box the shop posts, read on 2026-12-22, and had the box written as sold out.
test("words that are not about the item, or that the shop hides, do not refuse it", () => {
  for (const [who, html] of [
    ["Gameology, on every page", itemPage('<div class="delivery-pickup-tab__content-bottom inStockPickupOnly hidden"><p>CLICK &amp; COLLECT / BUY IN STORE ONLY</p><p>Currently, this item is only available for Click &amp; Collect or Buy In Store.</p></div>')],
    ["Goblin Games, a menu", itemPage("", '<nav><ul><li><a href="/collections/spray">Citadel Colour - Spray Primer (In Store Only)</a></li></ul></nav>')],
    ["Mana Market, a product shown in the menu", itemPage("", '<header><a href="/products/magic-reality-fracture-play-booster-box-preorder" class="mega-menu-featured-product"><div class="instore-only-notice instore-only-notice--overlay" role="alert"><strong class="instore-only-notice__title">In-Store Pickup Only</strong></div></a></header>')],
    ["Gamelandia, a banner", itemPage("", '<div class="announcement-bar__message"><a class="announce-btn" href="/collections/30th">Pokemon 30th UPCs Are Here! AVAILABLE IN-STORE ONLY</a></div>')],
    ["Nova Games, another product", itemPage('<div class="grid__item"><div class="grid-view-item"><a href="/collections/best-selling-collection/products/origins-booster-pack"><p>Origins - Booster Pack +++IN-STORE ONLY - LIMIT THREE+++</p></a></div></div>')],
    ["1 Collectibles, another product", itemPage('<div class="product-item"><a href="/products/weiss-schwarz-vol-3-booster-box">Re:ZERO Vol.3 Booster Box</a><a class="btn-instore" href="/products/weiss-schwarz-vol-3-booster-box">In-store only · See outlets</a></div>')],
    ["The Hall of Heroes, another product", itemPage('<div class="productitem"><a href="/products/combat-patrol">Combat Patrol</a><span class="productitem__badge productitem__badge--in-store-only">Available In Store Only*</span></div>')],
    ["Gootzy Gaming, a rule about other items", itemPage('<p>I acknowledge that in-store only items cannot be shipped and any online orders for these items will not be refunded.</p><p>Products labeled "In-Store Only" will not be shipped in any circumstance.</p>')],
    ["Total Cards, a closed dialog", itemPage('<div class="modal fade" id="invite"><p>This release is by invitation only.</p></div>')],
    ["From the Deep Games, a wish list named after the box's first address", itemPage('<div class="default-wishbutton-delta-reign-booster-box-in-store-only"></div>')],
    ["a promo and a returns rule", itemPage("<p>Comes with a promo only available in-store.</p><p>Retours en magasin seulement</p>")],
    ["Spell Roo, what is in the kit", itemPage("<p>The Prerelease Kit is everything you need to play in a Prerelease sealed event and get an early look at the set.</p>")],
  ])
    assert.deepEqual(pageStockVerdict(html, ITEM, "US"), { ok: true }, who);
});

test("the same words about the item itself refuse it", () => {
  for (const [who, html] of [
    ["Cardfather TCG", itemPage("<p>IN STORE ONLY While Supplies Last</p>")],
    ["Eclipse Cards and Hobby", itemPage("<p>Purchase in-store only</p>", "", "")],
    ["Impact Gaming Center", itemPage("<p>In-Store Purchase Only</p>")],
    ["Mega Games Penrith", itemPage("<p>Please contact us for more information on this product. Only available in-store.</p>")],
    ["Remi Card Trader", itemPage("<span>En magasin seulement</span> <span>$47.95</span>")],
    ["Spell Roo", itemPage('<div class="pickup-modal"><p>In store only · Eastwood</p><p>Pickup only. This item is at our Eastwood store.</p></div>')],
    ["Guelph Dragon", itemPage("", "", '<button type="button" disabled>In-store only</button>')],
    ["Trove of Collectibles", itemPage("", "", '<button type="submit" disabled>Requires 10 promotional points each</button>')],
    ["Kollect Korner", "<main><p>This content is protected. Please log in with your customer account to continue.</p></main>"],
    ["Geekery", itemPage("<p>Availability by location</p><p>Warehouse - Shipping Only</p><p>Out of stock</p><p>Flagstaff - In Store Pickup Only</p><p>In stock</p>")],
  ]) {
    const v = pageStockVerdict(html, ITEM, "US");
    assert.equal(v.ok === false && !v.shopWide, true, who);
  }
});

test("Gator's Card Den sells no sealed Pokémon online, and its other games are not our business", () => {
  const v = pageStockVerdict(itemPage("", "<div class=\"announcement-bar\">Pokemon sealed products are currently only available for purchase in-store.</div>"), ITEM, "US");
  assert.deepEqual(v, { ok: false, reason: "in store only", shopWide: false });
});

test("an item sold out on its own page is not a price anyone can pay", () => {
  const soldOut = '<button type="submit" name="add" disabled>Sold out</button>';
  const country = (iso: string) => `<script>Shopify.country = "${iso}";</script>`;
  assert.deepEqual(pageStockVerdict(itemPage("", country("US"), soldOut), ITEM, "US"), { ok: false, reason: "sold out on its own page", shopWide: false });
  // The Side Deck, asked from the United States: "Sold out" for everything it posts in Canada.
  assert.deepEqual(pageStockVerdict(itemPage("", country("US"), soldOut), ITEM, "CA"), { ok: true });
  for (const [who, html, ok] of [
    ["Zuka Cards", itemPage("", "", '<button type="submit" disabled>Esgotado</button>'), false],
    ["Gameology, sold out", itemPage("", "", '<button type="submit">Out of Stock - Notify Me</button>'), false],
    ["Versus Gamecenter, no order form at all", "<main><h1>Mega Lucario EX Figure Collection</h1><p>Este produto encontra-se Temporariamente Esgotado</p></main>", false],
    ["Konoba Cards, WooCommerce", '<script type="application/ld+json">{"offers":{"availability":"https://schema.org/OutOfStock"}}</script><main><h1>Lost Abyss</h1></main>', false],
    ["1 Collectibles, every state in one button", itemPage("", "", '<button type="submit"><span>Add To Cart</span><span>Added</span><span>Sold Out</span><span>Pre-Order</span></button>'), true],
    ["Hobbyco, not yet ready", itemPage("", "", '<button type="submit" disabled>Add to Cart</button>'), true],
    ["another box is sold out", itemPage('<div><a href="/products/other-box">Other box</a><form action="/cart/add"><button type="submit" disabled>Sold out</button></form></div>'), true],
    ["another option is sold out", itemPage(`<form action="/cart/add"><input type="hidden" name="id" value="12"><button type="submit" disabled>Sold out</button></form>`), true],
    ["Hoard It All, a theme that prints both", itemPage("<p>&#xE5CA; In Stock &#xE14B; SOLD OUT</p>", "", '<button type="submit"></button>'), true],
  ] as [string, string, boolean][])
    assert.equal(pageStockVerdict(html, ITEM, "").ok, ok, who);
});

test("each shop is asked as a shopper of its own country, the cheapest of every product first, and no more after a 429", async () => {
  const row = (groupKey: string, url: string, priceCents: number): ImportRow => ({ identity: { groupKey } as never, title: groupKey, url, priceCents, inStock: true, imageUrl: null });
  const shop = (key: string, market: string, country: string, platform: string, rows: ImportRow[]): StoreRead =>
    ({ store: { key, name: key, base: `https://${key}.example`, market, country, platform } as never, ok: true, error: null, rows, products: rows.length, rediscovered: false, ms: 0 });
  const reads = [
    shop("dear", "EU", "PL", "shopify", [row("box", "https://dear.example/products/box?variant=1", 200), row("etb", "https://dear.example/products/etb", 90)]),
    shop("woo", "EU", "FR", "woocommerce", [row("box", "https://woo.example/produit/box/", 100)]),
    shop("busy", "EU", "DE", "shopify", [row("box", "https://busy.example/products/box", 300), row("etb", "https://busy.example/products/etb", 50), row("tin", "https://busy.example/products/tin", 10)]),
  ];
  const asked: string[] = [];
  const out = await verifyCheapestPages(
    reads,
    async (u) => {
      asked.push(u);
      if (u.includes("busy.example")) throw new RateLimitedError("busy.example");
      return FINE[0];
    },
    60_000,
  );
  assert.deepEqual(asked.slice(0, 2).sort(), ["https://busy.example/products/etb?country=DE", "https://woo.example/produit/box/"]);
  assert.deepEqual(asked.slice(2).sort(), ["https://dear.example/products/box?variant=1&country=DE", "https://dear.example/products/etb?country=DE"]);
  assert.equal(out.checked, 4);
  assert.equal(reads.every((r) => r.rows.every((x) => x.inStock)), true);

  // Poké Stadium Cards answers its feed and refuses every page: three are asked for, not all forty.
  const refuses = shop("refuses", "US", "US", "shopify", ["a", "b", "c", "d", "e"].map((k) => row(k, `https://refuses.example/products/${k}`, 100)));
  assert.equal((await verifyCheapestPages([refuses], async () => null, 60_000)).checked, 3);
  assert.equal(refuses.rows.every((x) => x.inStock), true);
});

const policy = (text: string) => `<nav>Home Pokémon Contact</nav><h1>Shipping policy</h1><div class="rte"><p>${text}</p></div>`;
const POSTS_NOTHING = [
  "Shipping is not available at this time.", // Cosmic Games
  "We are currently only offering in-store pickup", // Gamer's Gauntlet
  "We currently do not ship orders. All orders placed online are for pick-up only.", // Balance Gaming
  "Currently Common Ground Games does not ship and our website orders are for in-store pickup only.",
];
test("a shipping policy that says nothing is posted is read as that, and no other is", () => {
  for (const t of POSTS_NOTHING) assert.equal(policyPostsNothing(policy(t)), true, t);
  for (const t of [
    "We only ship to within Australia.", // Raptor Games: its cart quoted nothing on 21 December, and it ships
    "We proudly ship collectibles worldwide. Rates are calculated automatically at checkout.", // Ultima Supply, the same
    "FREE Shipping Over $200. FREE In-Store Pick Up.", // PVP Shoppe, the same
    "International shipping is not available at this time.",
    "We do not ship orders over $1,000 without a signature.",
    "Case orders are for pickup only.",
    "Free in store pickup is available. Orders ship in 2 days.",
  ])
    assert.equal(policyPostsNothing(policy(t)), false, t);
});

test("only a shop whose cart quoted no delivery is asked, and only its own words write it off", async () => {
  const reads = [
    read("gauntlet", [["https://gauntlet.example/products/a", 7500], ["https://gauntlet.example/products/b", 9500]]),
    read("silentcart", [["https://silentcart.example/products/a", 7600]]),
    read("quoted", [["https://quoted.example/products/a", 7700]]),
    read("nopolicy", [["https://nopolicy.example/products/a", 7800]]),
  ];
  const asked: string[] = [];
  const pages: Record<string, string> = {
    "https://gauntlet.example/policies/shipping-policy": policy(POSTS_NOTHING[1]),
    "https://silentcart.example/policies/shipping-policy": policy("We only ship to within Australia."),
  };
  const out = await demoteShopsThatPostNothing(
    reads,
    async (u) => {
      asked.push(u);
      return pages[u] ?? null;
    },
    (key) => key === "quoted",
  );
  assert.deepEqual(out, ["gauntlet"]);
  assert.deepEqual(reads.map((r) => r.rows.map((x) => x.inStock)), [[false, false], [true], [true], [true]]);
  assert.equal(asked.some((u) => u.includes("quoted.example")), false);
});

test("the list TCG Prices reads keeps a shop for three days after its own pages last said it takes no orders", () => {
  const now = new Date("2026-12-22T09:00:00Z");
  const before = { larrys: "2026-12-22T03:00:00.000Z", unread: "2026-12-20T09:00:00.000Z", reopened: "2026-12-19T08:59:00.000Z", broken: "?" };
  assert.deepEqual(nextClosedShops(before, ["larrys", "columbus"], now), {
    columbus: "2026-12-22T09:00:00.000Z",
    larrys: "2026-12-22T09:00:00.000Z",
    unread: "2026-12-20T09:00:00.000Z",
  });
  assert.deepEqual(nextClosedShops({}, [], now), {});
});

test("RiftCompare's daily list closes a shop our own check does not know", async () => {
  const now = new Date("2026-12-22T21:00:00Z");
  const at = "2026-12-22T15:20:00.000Z";
  const list = {
    at,
    read: 1616,
    shops: {
      "gglehi.example": { at, says: "We are only able to ship TCG singles at this time.", posts: ["singles"] }, // Game Grid Lehi, on every page
      "boxes.example": { at, says: "We do not ship single cards.", posts: ["sealed"] },
      "open.example": { at: "2026-12-19T15:20:00.000Z", says: "We do not offer shipping" }, // three days ago, and not since
    },
  };
  const closed = await closedHosts(now, async () => list);
  assert.deepEqual([...closed.keys()], ["gglehi.example"]);
  const reads = [read("gglehi", [["https://gglehi.example/products/a", 7500], ["https://gglehi.example/products/b", 9500]]), read("open", [["https://open.example/products/a", 7600]])];
  assert.deepEqual(demoteListedShops(reads, closed), ["gglehi"]);
  assert.deepEqual(reads.map((r) => r.rows.map((x) => x.inStock)), [[false, false], [true]]);
  assert.equal((await closedHosts(now, async () => null)).size, 0, "a list that cannot be read closes nobody");
  assert.equal((await closedHosts(now, async () => Promise.reject(new Error("timeout")))).size, 0);
});
