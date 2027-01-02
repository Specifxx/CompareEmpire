import { test } from "node:test";
import assert from "node:assert/strict";
import { isRegion, REGION_LIST, REGIONS, regionOrNotFound, X_DEFAULT_REGION, xDefaultRegion } from "../src/lib/regions";
import { EU_HREFLANGS, pageMeta, regionAlternates } from "../src/lib/seo";
import { SITE_URL } from "../src/lib/site";

// next/navigation's notFound() throws an error Next recognises by its digest.
const notFoundDigest = (e: unknown) => (e as { digest?: string }).digest === "NEXT_NOT_FOUND";

test("regionOrNotFound: the seven lowercase codes resolve", () => {
  for (const r of REGION_LIST) assert.equal(regionOrNotFound(r.region).market, r.market);
});

test("regionOrNotFound: unknown, uppercase, empty and missing params throw NEXT_NOT_FOUND", () => {
  for (const v of ["foo", "AU", "Au", "terms", "", undefined, null, "au/", "usa"]) {
    assert.throws(() => regionOrNotFound(v), notFoundDigest, `expected notFound() for ${JSON.stringify(v)}`);
  }
});

test("isRegion is exact and lowercase", () => {
  assert.equal(isRegion("au"), true);
  assert.equal(isRegion("AU"), false);
  assert.equal(isRegion("__proto__"), false);
  assert.equal(isRegion("toString"), false);
});

test("xDefaultRegion prefers US, else the first advertised region, and never leaves the list", () => {
  assert.equal(X_DEFAULT_REGION, "us");
  assert.equal(xDefaultRegion(["au", "us", "uk"]), "us");
  assert.equal(xDefaultRegion(["au", "uk"]), "au");
  assert.equal(xDefaultRegion([]), "us");
});

test("regionAlternates: a home names the homes Google is shown; any other page only itself, or nothing outside the core (2026-12-27)", () => {
  const home = regionAlternates("au", "") as { canonical: string; languages: Record<string, string> };
  assert.equal(home.canonical, `${SITE_URL}/au`);
  assert.deepEqual(Object.keys(home.languages).sort(), ["en-AU", "en-CA", "en-GB", "en-US", "x-default"]);
  assert.deepEqual(regionAlternates("/au"), home, "both call shapes agree");
  assert.deepEqual(regionAlternates("/us/sets"), { canonical: `${SITE_URL}/us/sets`, languages: { "en-US": `${SITE_URL}/us/sets`, "x-default": `${SITE_URL}/us/sets` } });
  assert.deepEqual(regionAlternates("au", "/sets"), { canonical: `${SITE_URL}/au/sets` });
  assert.deepEqual(regionAlternates("/au/p/x", ["ca"]), regionAlternates("au", "/p/x", ["ca"]));
});

test("regionAlternates: a region home's x-default is the landing page (the region chooser)", () => {
  const alt = regionAlternates("/uk") as { canonical: string; languages: Record<string, string> };
  assert.equal(alt.canonical, `${SITE_URL}/uk`);
  assert.equal(alt.languages["x-default"], `${SITE_URL}/`);
  assert.equal(alt.languages["en-GB"], `${SITE_URL}/uk`);
});

test("regionAlternates: a path outside the regions gets a canonical and no hreflang", () => {
  assert.deepEqual(regionAlternates("/about"), { canonical: `${SITE_URL}/about` });
});

test("pageMeta: ogType product leaves openGraph.type out and sets og:type through other", () => {
  const m = pageMeta({ title: "t", description: "d", path: "/au/p/x", ogType: "product" });
  assert.ok(!("type" in (m.openGraph as object)));
  assert.equal((m.other as Record<string, string>)["og:type"], "product");
  const w = pageMeta({ title: "t", description: "d", path: "/au" });
  assert.equal((w.openGraph as { type: string }).type, "website");
});

test("regionAlternates: advertises only the regions given, always the page's own", () => {
  const alt = regionAlternates("uk", "", ["ca", "eu"]) as { canonical: string; languages: Record<string, string> };
  assert.equal(alt.canonical, `${SITE_URL}/uk`);
  assert.deepEqual(Object.keys(alt.languages).sort(), ["en-CA", "en-GB", "x-default"], "/eu is outside the Google core");
  for (const u of Object.values(alt.languages)) assert.ok(u.startsWith(`${SITE_URL}/`), u);
});

test("regionAlternates: a page outside the Google core names no other copy, and none names it", () => {
  assert.deepEqual([...EU_HREFLANGS], ["en-DE", "en-NL", "en-FR", "en-BE", "en-AT", "en-ES", "en-IT", "en-FI", "en-PT", "en-LU"]);
  assert.deepEqual(regionAlternates("/eu"), { canonical: `${SITE_URL}/eu` });
  const us = regionAlternates("/us") as { languages: Record<string, string> };
  for (const h of ["en-IE", ...EU_HREFLANGS]) assert.equal(us.languages[h], undefined, h);
  assert.equal(new Set(REGION_LIST.map((r) => r.hreflang).concat(EU_HREFLANGS)).size, REGION_LIST.length + EU_HREFLANGS.length, "no euro key collides with a region's own");
});

test("inName: the region as it reads after 'in' (titles, H1s): 'the US' and 'the UK', plain 'Europe'", () => {
  assert.deepEqual(
    Object.fromEntries(REGION_LIST.map((r) => [r.region, r.inName])),
    { au: "Australia", us: "the US", uk: "the UK", ca: "Canada", nz: "New Zealand", eu: "Europe", sg: "Singapore", ae: "the UAE", kr: "Korea" },
  );
  assert.equal(`in ${REGIONS.us.inName}`, "in the US");
});
