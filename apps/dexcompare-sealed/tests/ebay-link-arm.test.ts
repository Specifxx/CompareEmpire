import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { armCustomId, armHref, isPhoneAgent } from "../src/lib/ebay-link-arm";
import { ebaySearchUrl, EBAY_CAMPAIGN_ID } from "../src/lib/affiliate";

// The phone eBay link format test (2026-11-30, DECISIONS.md "Phone eBay link format test").
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const search = ebaySearchUrl("Prismatic Evolutions Elite Trainer Box", "au", "product-marketplace");

test("the direct arm keeps the link and only marks the customid", () => {
  const out = new URL(armHref(search, "ph")!);
  const before = new URL(search);
  assert.equal(out.origin + out.pathname, before.origin + before.pathname);
  assert.equal(out.searchParams.get("customid"), `${before.searchParams.get("customid")}-ph`);
  for (const k of ["_nkw", "mkevt", "mkcid", "mkrid", "siteid", "campid", "toolid"]) assert.equal(out.searchParams.get(k), before.searchParams.get(k));
});

test("the rover arm sends the same search through eBay's redirect, same campaign and rotation id", () => {
  const out = new URL(armHref(search, "rv")!);
  assert.equal(out.hostname, "rover.ebay.com");
  assert.equal(out.pathname, "/rover/1/705-53470-19255-0/1");
  assert.equal(out.searchParams.get("campid"), EBAY_CAMPAIGN_ID);
  assert.equal(out.searchParams.get("toolid"), "10001");
  assert.match(out.searchParams.get("customid")!, /-rv$/);
  const dest = new URL(out.searchParams.get("mpre")!);
  assert.equal(dest.hostname, "www.ebay.com.au");
  assert.equal(dest.searchParams.get("_nkw"), new URL(search).searchParams.get("_nkw"));
  assert.equal(dest.searchParams.get("campid"), null, "one campaign id only, on the rover link");
});

test("only our own searches enter the test: listings, other campaigns and non-eBay hosts are left alone", () => {
  assert.equal(armHref("https://www.ebay.com/itm/123456789012?mkevt=1&campid=5339155912&customid=x&mkrid=711-53200-19255-0", "rv"), null);
  assert.equal(armHref(search.replace(EBAY_CAMPAIGN_ID, "1111111111"), "rv"), null);
  assert.equal(armHref(search.replace("www.ebay.com.au", "www.ebay.com.au.evil.example"), "rv"), null);
  assert.equal(armHref(armHref(search, "rv")!, "rv"), null, "a rover link is never wrapped twice");
  assert.equal(armHref("not a url", "ph"), null);
});

test("the customid stays within EPN's 60 characters and is never suffixed twice", () => {
  const id = armCustomId("x".repeat(80), "rv");
  assert.equal(id.length, 60);
  assert.equal(armCustomId("dex-au-product-ph", "rv"), "dex-au-product-rv");
});

test("phones only", () => {
  assert.ok(isPhoneAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148"));
  assert.ok(isPhoneAgent("Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36"));
  assert.ok(!isPhoneAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36"));
  assert.ok(!isPhoneAgent("Mozilla/5.0 (iPad; CPU OS 12_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148"));
  assert.ok(!isPhoneAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.1 Safari/605.1.15"));
});

test("OutboundLink applies the arm on eBay clicks and counts it", () => {
  const src = read("src/components/OutboundLink.tsx");
  assert.match(src, /const linkArm = applyLinkArm\(el\)/);
  assert.match(src, /track\("ebay_arm"/);
  const lib = read("src/lib/ebay-link-arm.ts");
  assert.match(lib, /closest\('\[role="dialog"\]'\)\) return null/, "never inside the quick view");
  assert.match(lib, /el\.dataset\.ebayOrig \?\? el\.href/, "a repeat tap works from the original href");
});

test("the test has ended: no visitor gets an arm, so no link is rewritten", () => {
  const lib = read("src/lib/ebay-link-arm.ts");
  const body = lib.slice(lib.indexOf("export function linkArm()"), lib.indexOf("export function applyLinkArm"));
  assert.match(body, /return null;\n\}/);
  assert.doesNotMatch(body, /Math\.random/);
});
