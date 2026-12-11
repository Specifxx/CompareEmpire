import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MKT_ORDER_END, MKT_ORDER_START, mktNetwork, mktOrder } from "../src/lib/mkt-order";

// The marketplace order test outside the US (owner, 2026-11-24; DECISIONS.md "Marketplace order outside the US, 50/50").
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("restarted on 8 Dec on the pinned rows, and is off outside a browser", () => {
  assert.equal(MKT_ORDER_START, Date.parse("2026-12-08T00:00:00Z"));
  assert.equal(mktOrder(Date.parse("2026-12-10T00:00:00Z")), null, "no window: no arm");
});

test("networks are read from the retailer label; a store is no network", () => {
  assert.equal(mktNetwork("eBay (ebay.com.au)"), "ebay");
  assert.equal(mktNetwork("TCGplayer"), "tcg");
  assert.equal(mktNetwork("Amazon AU"), "amz");
  assert.equal(mktNetwork("Kunai Games (CA)"), null);
});

test("arm local only swaps the pinned Amazon and TCGplayer rows, only outside the US on the product page, and adds no words", () => {
  const strip = read("src/components/EbayStrip.tsx");
  // Only where the arms differ: not the US, not the quick view (maxRows), not a pre-order table, and both rows pinned.
  assert.match(strip, /const mktEligible = region !== "us" && maxRows == null && !preorder && tcg != null && amazon != null;/);
  assert.match(strip, /if \(mktEligible\) setMktArm\(mktOrderSeen\(\)\);/);
  // eBay stays first in both arms; the two slots are the same nodes in either order.
  assert.match(strip, /\{ key: EBAY_ROW_KEY, open: true, node: ebayRow \},\s+\.\.\.\(mktEligible && mktArm === "local" \? \[\.\.\.amazonSlot, \.\.\.tcgSlot\] : \[\.\.\.tcgSlot, \.\.\.amazonSlot\]\)/);
  // The old Marketplaces block's CSS reorder is gone with the block.
  assert.doesNotMatch(read("src/app/globals.css"), /data-mktorder/);
});

test("clicks count once per network per visit, only after a seen, never in the quick view", () => {
  const lib = read("src/lib/mkt-order.ts");
  assert.match(lib, /closest\('\[role="dialog"\]'\)\) return/);
  assert.match(lib, /if \(!sessionStorage\.getItem\(SEEN\)\) return/);
  assert.match(read("src/components/OutboundLink.tsx"), /mktOrderClick\(el, retailer\)/);
  assert.match(read("src/components/AmazonLink.tsx"), /mktOrderClick\(el, amazonLabel\(region\)\)/);
});

test("mkt-order ended 11 Dec 2026: no arm after the end, everyone keeps today's order", () => {
  assert.ok(MKT_ORDER_END > MKT_ORDER_START);
  assert.equal(MKT_ORDER_END, Date.parse("2026-12-11T05:00:00Z"));
});
