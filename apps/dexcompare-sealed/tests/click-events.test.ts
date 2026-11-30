// Click analytics and the /go redirect (lib/click-events.ts, lib/go.ts, src/app/go/route.ts): the event shapes Vercel's plans can keep,
// no visitor data in any event, and a redirect that only ever goes to the store the link names.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buyEvents, goHref, networkGoHref, pageTypeOf, regionOfPath, regionSwitchEvent, searchEvent } from "../src/lib/click-events";
import { goAllowed, goEvent, parseGo } from "../src/lib/go";
import { STORES } from "../src/lib/stores";

const store = STORES.find((s) => s.market === "AU")!;
const storeUrl = `${store.base}/products/surging-sparks-booster-box`;

test("page types and regions from a path", () => {
  assert.equal(pageTypeOf("/"), "landing");
  assert.equal(pageTypeOf("/au"), "home");
  assert.equal(pageTypeOf("/au/p/surging-sparks-booster-box"), "product");
  assert.equal(pageTypeOf("/us/preorders/delta-reign"), "preorders");
  assert.equal(pageTypeOf("/uk/deals"), "deals");
  assert.equal(pageTypeOf("/uk/black-friday"), "black-friday");
  assert.equal(pageTypeOf("/au/sealed?q=etb"), "browse");
  assert.equal(pageTypeOf("/guides/pokemon-booster-box-prices-by-country"), "guide");
  assert.equal(regionOfPath("/nz/sets/x"), "nz");
  assert.equal(regionOfPath("/about"), null);
});

test("Pro (two properties): buy_click {retailer, placement} as before, plus buy_product {product, region}; nothing else", () => {
  const ev = buyEvents({ retailer: "Pokebox (AU)", placement: "product-table", rel: "nofollow noopener", pathname: "/au/p/x-etb", item: { product: "x-etb", store: "pokebox", priceCents: 6999, position: 3 } }, 2);
  assert.deepEqual(ev, [
    ["buy_click", { retailer: "Pokebox (AU)", placement: "product-table" }],
    ["buy_product", { product: "x-etb", region: "au" }],
  ]);
  for (const [, props] of ev) assert.ok(Object.keys(props).length <= 2, "Pro keeps two properties");
  // an eBay search has no product: one event
  assert.equal(buyEvents({ retailer: "eBay (ebay.com.au)", placement: "header", rel: "sponsored nofollow", pathname: "/au" }, 2).length, 1);
});

test("Web Analytics Plus (eight properties): one buy_click with product, store, region, price, position, page, affiliate, placement", () => {
  const [[name, props]] = buyEvents(
    { retailer: "TCGplayer", placement: "product-best", rel: "sponsored nofollow noopener noreferrer", pathname: "/us/p/x-box", item: { product: "x-box", store: "tcgplayer", priceCents: 14999, position: 1 } },
    8,
  );
  assert.equal(name, "buy_click");
  assert.deepEqual(props, { product: "x-box", store: "tcgplayer", region: "us", price: 149.99, position: 1, page: "product", affiliate: true, placement: "product-best" });
  assert.ok(Object.keys(props).length <= 8);
  const [[, store]] = buyEvents({ retailer: "Pokebox (AU)", placement: "product-table", rel: "nofollow noopener", pathname: "/au/p/x", item: { store: "pokebox" } }, 8);
  assert.equal(store.affiliate, false, "a store link is not an affiliate link");
});

test("every value is a string, number, boolean or null, at most 255 characters: Vercel's rules", () => {
  const long = "x".repeat(400);
  for (const props of [2, 8])
    for (const [name, p] of buyEvents({ retailer: long, placement: long, rel: "", pathname: "/au/p/x", item: { product: long } }, props)) {
      assert.ok(name.length <= 255);
      for (const v of Object.values(p)) {
        assert.ok(v === null || ["string", "number", "boolean"].includes(typeof v));
        if (typeof v === "string") assert.ok(v.length <= 255);
      }
    }
  assert.deepEqual(regionSwitchEvent("au", "us"), ["region_switch", { from: "au", to: "us" }]);
  assert.deepEqual(searchEvent("uk", "submit"), ["search", { region: "uk", kind: "submit" }], "the query is never sent");
});

test("/go goes only to the host of the store it names (or TCGplayer's two), so it is never an open redirect", () => {
  assert.equal(goAllowed(store.key, storeUrl), true);
  assert.equal(goAllowed(store.key, "https://evil.example/phish"), false);
  assert.equal(goAllowed(store.key, `https://${new URL(store.base).hostname}.evil.example/`), false, "a look-alike suffix");
  assert.equal(goAllowed(store.key, "javascript:alert(1)"), false);
  assert.equal(goAllowed("tcgplayer", "https://partner.tcgplayer.com/c/7385758/1780961/21018?u=x"), true);
  assert.equal(goAllowed("tcgplayer", "https://www.tcgplayer.com/product/1"), true);
  assert.equal(goAllowed("tcgplayer", storeUrl), false);
  assert.equal(goAllowed("no-such-store", storeUrl), false);
});

test("goHref and parseGo round-trip; anything missing, unknown or foreign is refused", () => {
  const href = goHref({ dest: storeUrl, store: store.key, region: "au", placement: "product-table", product: "surging-sparks-booster-box", priceCents: 22999, position: 2 });
  assert.match(href, /^\/go\?/);
  const p = parseGo(new URLSearchParams(href.slice(4)))!;
  assert.deepEqual(p, { dest: storeUrl, store: store.key, region: "au", placement: "product-table", product: "surging-sparks-booster-box", priceCents: 22999, position: 2 });
  const q = (o: Record<string, string>) => parseGo(new URLSearchParams(o));
  assert.equal(q({ u: storeUrl, s: store.key, r: "au", pl: "made-up" }), null, "unknown placement");
  assert.equal(q({ u: storeUrl, s: store.key, r: "xx", pl: "product-table" }), null, "unknown region");
  assert.equal(q({ u: "https://evil.example/", s: store.key, r: "au", pl: "product-table" }), null);
  assert.equal(q({ s: store.key, r: "au", pl: "product-table" }), null);
  assert.equal(q({ u: storeUrl, s: store.key, r: "au", pl: "product-table", p: "<script>" })!.product, undefined, "a malformed slug is dropped");
  assert.deepEqual(goEvent(p, 2), ["go_click", { store: store.key, placement: "product-table" }]);
  assert.equal(Object.keys(goEvent(p, 8)[1]).length, 8);
});

test("the /go route: edge, 302, uncached and noindex, the event after the response; robots.txt disallows it", () => {
  const route = readFileSync("src/app/go/route.ts", "utf8");
  assert.match(route, /runtime = "edge"/);
  assert.match(route, /status: 302/);
  assert.match(route, /"Cache-Control": "no-store"/);
  assert.match(route, /"X-Robots-Tag": "noindex, nofollow"/);
  assert.match(route, /waitUntil\(track\(/);
  assert.match(readFileSync("src/app/robots.ts", "utf8"), /disallow: \["\/api\/", "\/go", "\/\*\?"\]/);
});

test("/go: a declared bot is sent on unrecorded and to TCGplayer untagged; a suspect click keeps its tag (owner, 2026-11-22)", async () => {
  const { looksLikeBot, suspectClick, untaggedDest } = await import("../src/lib/bot-click");
  const person = { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36", "accept-language": "en-US,en;q=0.9", "sec-fetch-mode": "navigate" };
  assert.equal(looksLikeBot(new Headers(person)), false);
  assert.equal(suspectClick(new Headers(person)), false);
  assert.equal(looksLikeBot(new Headers({ ...person, "user-agent": "Mozilla/5.0 (compatible; AhrefsBot/7.0)" })), true);
  assert.equal(looksLikeBot(new Headers({ ...person, "user-agent": "" })), true);
  // Missing Sec-Fetch-* (old iPhones, in-app browsers) and links opened from outside are only suspect: they keep the tag.
  // (A missing Accept-Language does go out untagged since 2026-11-30: lib/bot-click.ts untagReason.)
  assert.equal(looksLikeBot(new Headers({ "user-agent": person["user-agent"] })), false);
  assert.equal(suspectClick(new Headers({ "user-agent": person["user-agent"] })), true);
  assert.equal(looksLikeBot(new Headers({ ...person, "sec-fetch-site": "none" })), false);
  assert.equal(suspectClick(new Headers({ ...person, "sec-fetch-site": "none" })), true);
  assert.equal(suspectClick(new Headers({ ...person, "sec-fetch-site": "cross-site" })), true);
  assert.equal(suspectClick(new Headers({ ...person, "sec-fetch-site": "same-origin" })), false);
  const page = "https://www.tcgplayer.com/product/453470/crown-zenith-elite-trainer-box";
  assert.equal(untaggedDest(`https://partner.tcgplayer.com/c/7385758/1780961/21018?u=${encodeURIComponent(page)}&sharedid=dex-us-product-best`), page);
  assert.equal(untaggedDest("https://partner.tcgplayer.com/c/7385758/1780961/21018?u=https%3A%2F%2Fevil.example%2F"), "https://partner.tcgplayer.com/c/7385758/1780961/21018?u=https%3A%2F%2Fevil.example%2F", "never an open redirect");
  assert.equal(untaggedDest(storeUrl), storeUrl);
  const route = readFileSync("src/app/go/route.ts", "utf8");
  assert.match(route, /if \(why\) return new Response\(null, \{ status: 302, headers: \{ \.\.\.HEADERS, Location: stripAffiliateParams\(untaggedDest\(p\.dest\)\) \} \}\);/);
  assert.ok(route.indexOf("untagReason(req)") < route.indexOf("track(name"), "the bot check comes before the event");
  assert.ok(route.indexOf("suspectClick(req.headers)") < route.indexOf("track(name"), "a suspect click is left out of the event");
});

test("/go (owner, 2026-11-30): HEAD, no Accept-Language, no User-Agent and crawlers reach TCGplayer untagged, never a 403; a person gets Impact", async () => {
  const { GET, HEAD } = await import("../src/app/go/route");
  const page = "https://www.tcgplayer.com/product/453470/crown-zenith-elite-trainer-box";
  const impact = `https://partner.tcgplayer.com/c/7385758/1780961/21018?u=${encodeURIComponent(page)}&sharedid=dex-us-product-best`;
  const url = `https://dexcompare.io/go?u=${encodeURIComponent(impact)}&s=tcgplayer&r=us&pl=product-best`;
  const chrome = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";
  const human = { "user-agent": chrome, "accept-language": "en-US,en;q=0.9", "sec-fetch-mode": "navigate", "sec-fetch-site": "same-origin" };
  const ok = GET(new Request(url, { headers: human }));
  assert.equal(ok.status, 302);
  assert.equal(ok.headers.get("location"), impact);
  assert.match(ok.headers.get("x-robots-tag") ?? "", /noindex, nofollow/);
  for (const h of [{ ...human, "user-agent": "curl/8.7.1" }, { ...human, "user-agent": "" }, { "user-agent": chrome, "sec-fetch-mode": "navigate" }]) {
    const r = GET(new Request(url, { headers: h }));
    assert.equal(r.status, 302);
    assert.equal(r.headers.get("location"), page);
  }
  const head = HEAD(new Request(url, { method: "HEAD", headers: human }));
  assert.equal(head.headers.get("location"), page);
  assert.equal(GET(new Request("https://dexcompare.io/go?u=https%3A%2F%2Fevil.example%2F&s=tcgplayer&r=us&pl=product-best", { headers: human })).status, 400);
});

test("networkGoHref: an eBay, Amazon or Awin link becomes /go with the tagged URL inside; /go accepts it for its own host only", () => {
  const ebay = "https://www.ebay.com/sch/i.html?_nkw=booster&campid=5339155912&customid=dex-us-product-best";
  const href = networkGoHref(ebay, "product-best");
  assert.ok(href.startsWith("/go?"), href);
  assert.ok(!href.includes("campid=5339155912&"), "the tag is encoded inside u, not a page parameter");
  const q = new URL(href, "https://x.test").searchParams;
  assert.equal(q.get("s"), "ebay");
  assert.equal(q.get("u"), ebay);
  assert.ok(goAllowed("ebay", ebay));
  assert.ok(!goAllowed("ebay", "https://evil.example/?x=ebay.com"));
  assert.ok(!goAllowed("amazon", ebay));
  assert.equal(networkGoHref("https://shop.example/a", "product-best"), "https://shop.example/a", "a store link is not wrapped here");
});
