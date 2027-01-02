import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { MIRRORS, SOURCES, STORES, STORE_BY_KEY, storesInMarket } from "../src/lib/stores";
import { SHIPS_ABROAD, isMirrorMarket, mirrorTables } from "../src/lib/ships-abroad";
import { OWN_PRICE_REGIONS, REGION_BOOT_SCRIPT, REGIONS } from "../src/lib/regions";
import { shippingQuote } from "../src/lib/shipping";
import { gatedStoreRow } from "../src/lib/invite-only";

// Korea (owner, 2027-01-02): US stores that post there, at their own US$ prices. Never a second store, never a converted price.

test("a mirror is a US store under its own key, and never one the importer reads or a store count holds", () => {
  assert.ok(MIRRORS.length >= 20, `${MIRRORS.length}`);
  const read = new Set([...STORES, ...SOURCES].map((s) => s.key));
  for (const m of MIRRORS) {
    assert.equal(m.market, "KR");
    assert.equal(STORE_BY_KEY.get(m.mirrorOf!)?.market, "US", m.key);
    assert.equal(m.name, STORE_BY_KEY.get(m.mirrorOf!)?.name);
    assert.ok(!read.has(m.key), m.key);
    assert.equal(STORE_BY_KEY.get(m.key), m);
  }
  assert.deepEqual(storesInMarket("KR"), MIRRORS);
  assert.ok(!storesInMarket("US").some((s) => s.mirrorOf));
  assert.ok(!OWN_PRICE_REGIONS.some((r) => isMirrorMarket(r.market)));
  assert.equal(REGIONS.kr.currency, "USD", "the seller's own currency (owner, 2026-12-25)");
});

test("only stores whose checkout quoted postage to Seoul for every item asked", () => {
  for (const [key, s] of Object.entries(SHIPS_ABROAD.KR.stores)) {
    assert.ok(s.points.length > 0, key);
    for (const [item, post] of s.points) assert.ok(item > 0 && Number.isInteger(post) && post >= 0, key);
  }
  const m = MIRRORS[0];
  const [item, post] = SHIPS_ABROAD.KR.stores[m.mirrorOf!].points[0];
  assert.ok(JSON.stringify(shippingQuote(m.key, item, Date.parse("2027-01-03"))).includes(String(post)), "its rows show that postage");
});

test("the export copies each store's rows at the same price, counts them alone, and twice over changes nothing", () => {
  const m = MIRRORS[0];
  const other = STORES.find((s) => s.market === "US" && !SHIPS_ABROAD.KR.stores[s.key])!;
  const offer = (store: string, priceCents: number) => ({ productId: "p", store, market: "US", title: "t", url: "https://x.example/p", priceCents, inStock: true, lastSeen: "2027-01-02T00:00:00.000Z" });
  const t = {
    Offer: [offer(m.mirrorOf!, 5000), offer(other.key, 4000)],
    ProductStat: [{ productId: "p", market: "US", lowestPriceCents: 4000 }],
    StoreStat: [{ store: m.mirrorOf!, market: "US", listed: 1 }, { store: other.key, market: "US", listed: 1 }],
  };
  const stat = (o: { priceCents: number }[]) => ({ lowestPriceCents: Math.min(...o.map((x) => x.priceCents)), listedStores: o.length });
  const once = mirrorTables(t, STORES, stat, 0);
  assert.deepEqual(once.Offer.filter((o) => (o as { market: string }).market === "KR"), [{ ...t.Offer[0], store: m.key, market: "KR" }]);
  assert.deepEqual(once.ProductStat[1], { productId: "p", market: "KR", lowestPriceCents: 5000, listedStores: 1 });
  assert.equal(once.StoreStat.length, 3);
  assert.deepEqual(mirrorTables(once, STORES, stat, 0), once);
  assert.equal(gatedStoreRow("gameon-kr", true), gatedStoreRow("gameon", true), "a gated store stays gated in Korea");
});

test("a visitor in Korea goes to the same page under /kr, a crawler and a page Korea lacks do not", () => {
  const go = (path: string, ua = "Mozilla/5.0 (iPhone) Safari/604.1") => {
    let moved: string | null = null;
    vm.runInNewContext(REGION_BOOT_SCRIPT, {
      URL,
      navigator: { userAgent: ua },
      location: { pathname: path, search: "", hash: "", href: `https://dexcompare.io${path}`, replace: (u: string) => (moved = u) },
      localStorage: { getItem: () => null, setItem() {} },
      sessionStorage: { getItem: () => null, setItem() {} },
      Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: "Asia/Seoul" }) }) },
      setTimeout: () => 0,
      document: { readyState: "complete", addEventListener() {}, documentElement: { setAttribute() {}, removeAttribute() {} }, querySelector: () => null },
    });
    return moved;
  };
  assert.equal(go("/us"), "/kr");
  assert.equal(go("/us/p/delta-reign-booster-box"), "/kr/p/delta-reign-booster-box");
  assert.equal(go("/uk/type/booster-boxes"), "/kr/type/booster-boxes");
  assert.equal(go("/us/guides/pokemon-tcg-msrp"), null);
  assert.equal(go("/kr/deals"), null);
  assert.equal(go("/us", "Mozilla/5.0 (compatible; Googlebot/2.1)"), null);
});
