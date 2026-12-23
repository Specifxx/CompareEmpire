// The end of a guide (2026-12-23): six guides near to it as cards, every other one as a line in a folded list, so the page ends soon after
// the guide does and each guide is still linked from every other.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GUIDE_BY_SLUG, GUIDES, guideRegions, guidesFor, nearGuides } from "../src/content/guides";
import { MoreGuides } from "../src/content/guides/kit";
import { REGIONS } from "../src/lib/regions";

(globalThis as unknown as { React: typeof React }).React = React;

test("a guide ends with six others of its region, never itself or one about a moment that has passed", () => {
  for (const g of GUIDES) {
    for (const region of guideRegions(g)) {
      const near = nearGuides(g, region);
      assert.equal(new Set(near).size, 6, `${g.slug}/${region}`);
      assert.ok(near.every((x) => x !== g && !x.dated && guideRegions(x).includes(region)), `${g.slug}/${region}`);
    }
  }
});

test("the nearest are about the same set, or the same question", () => {
  const near = (slug: string) => nearGuides(GUIDE_BY_SLUG.get(slug)!, "us").map((g) => g.slug);
  assert.ok(near("delta-reign-card-list").every((s) => GUIDE_BY_SLUG.get(s)!.topic.sets?.includes("delta-reign")), near("delta-reign-card-list").join(", "));
  assert.equal(near("chaos-rising-chase-cards")[0], "chaos-rising-booster-box-price");
  assert.equal(near("cheapest-pokemon-booster-box")[0], "best-pokemon-booster-boxes-to-buy");
  assert.ok(near("whats-in-a-pokemon-elite-trainer-box").includes("pokemon-center-etb-vs-elite-trainer-box"));
});

test("every other guide of the region is linked once: six as cards, the rest in a folded list", () => {
  for (const region of ["us", "au", "ae"] as const) {
    const g = GUIDE_BY_SLUG.get("how-many-packs-in-pokemon-products")!;
    const html = renderToStaticMarkup(React.createElement(MoreGuides, { r: REGIONS[region], guide: g }));
    const links = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual([...links].sort(), guidesFor(region).filter((x) => x !== g).map((x) => `/${region}/guides/${x.slug}`).sort());
    assert.equal((html.match(/class="gc group"/g) ?? []).length, 6);
    assert.match(html, /<details class="note[^"]*"><summary/, "folded until it is opened");
    assert.ok(html.indexOf("<details") > html.lastIndexOf('class="gc group"'));
  }
});
