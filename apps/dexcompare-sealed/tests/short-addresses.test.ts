import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { REGION_LIST } from "../src/lib/regions";
import { PRODUCT_TYPES } from "../src/lib/sealed-title";

// The short addresses people and assistants try first (22 Dec 2026: ChatGPT and Claude opened /us/preorders, /uk/preorders, /eu/preorders
// and /eu/booster-boxes for a shopper and got a 404 each time). Each one leads to the page that has the answer, in the visitor's own
// market, in one hop.

const require = createRequire(import.meta.url);
type Rule = { source: string; destination: string; permanent: boolean; has?: unknown };
const config = require("../next.config.js") as { redirects: () => Promise<Rule[]> };
const { getPathMatch } = require("next/dist/shared/lib/router/utils/path-match") as {
  getPathMatch: (source: string, opts: { strict: boolean; removeUnnamedParams: boolean; sensitive: boolean }) => (path: string) => false | Record<string, string>;
};

/** Where the first rule that catches this address sends it, or null when a page answers. */
async function target(path: string): Promise<string | null> {
  for (const r of (await config.redirects()).filter((x) => !x.has)) {
    const params = getPathMatch(r.source, { strict: true, removeUnnamedParams: true, sensitive: false })(path);
    if (params) return r.destination.replace(/:(\w+)\*?/g, (_, k: string) => String(params[k] ?? ""));
  }
  return null;
}

test("pre-orders: the bare address leads to the release dates, where every set on pre-order is; a set's own page is untouched", async () => {
  for (const r of REGION_LIST) {
    for (const word of ["preorders", "pre-orders", "preorder", "pre-order"]) assert.equal(await target(`/${r.region}/${word}`), `/${r.region}/releases`);
    assert.equal(await target(`/${r.region}/preorders/flowing-fists`), null);
    assert.equal(await target(`/${r.region}/releases`), null);
  }
});

test("a kind of product without /type/ leads to its page, in every market, for every kind we have a page for", async () => {
  for (const r of REGION_LIST) {
    for (const t of PRODUCT_TYPES) {
      // Ultra-Premium Collections have a page of their own at the short address (2026-11-13).
      const own = existsSync(`src/app/[region]/${t.slug}/page.tsx`);
      assert.equal(await target(`/${r.region}/${t.slug}`), own ? null : `/${r.region}/type/${t.slug}`);
      assert.equal(await target(`/${r.region}/type/${t.slug}`), null, `${t.slug}'s own page`);
    }
  }
});

test("a product or a set under the name another shop would use leads to ours", async () => {
  assert.equal(await target("/nz/product/ascended-heroes-elite-trainer-box"), "/nz/p/ascended-heroes-elite-trainer-box");
  assert.equal(await target("/uk/products/flowing-fists-elite-trainer-box"), "/uk/p/flowing-fists-elite-trainer-box");
  assert.equal(await target("/products/flowing-fists-elite-trainer-box"), "/us/p/flowing-fists-elite-trainer-box");
  assert.equal(await target("/uk/set/delta-reign"), "/uk/sets/delta-reign");
  assert.equal(await target("/uk/p/flowing-fists-elite-trainer-box"), null);
  assert.equal(await target("/uk/sets/delta-reign"), null);
});

test("the guessed search address opens the product list in every market (the question mark part rides along)", async () => {
  for (const r of REGION_LIST) assert.equal(await target(`/${r.region}/search`), `/${r.region}/sealed`);
});

test("no rule in next.config.js catches a page we serve", async () => {
  const pages = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? pages(`${dir}/${e.name}`) : e.name === "page.tsx" ? [dir] : []));
  const inRegion = pages("src/app/[region]").map((d) => d.slice("src/app/[region]".length));
  assert.ok(inRegion.includes("/type/[type]") && inRegion.includes("/preorders/[set]"));
  for (const r of REGION_LIST)
    for (const route of inRegion) {
      const path = `/${r.region}${route.replace("[n]", "2").replace(/\[[^\]]+\]/g, "some-slug")}`;
      assert.equal(await target(path), null, `${path} is a page but a redirect catches it`);
    }
  for (const route of pages("src/app/(site)").map((d) => d.slice("src/app/(site)".length)).filter((d) => d && !d.includes("[")))
    assert.equal(await target(route), null, `${route} is a page but a redirect catches it`);
});
