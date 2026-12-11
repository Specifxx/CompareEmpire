// Every guide names the people behind it (2026-12-11, owner, ahead of the December core update): the byline and the Article's author
// are real people linked to the about page, never only "DexCompare".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GUIDES, SITE_AUTHORS, guideAuthors } from "../src/content/guides";
import { articleJsonLd } from "../src/lib/seo";

test("every guide has named authors", () => {
  assert.deepEqual([...SITE_AUTHORS], ["Bill", "George"]);
  for (const g of GUIDES) assert.ok(guideAuthors(g).length > 0, g.slug);
  const own = GUIDES.find((g) => g.authors?.length);
  if (own) assert.deepEqual(guideAuthors(own), own.authors, "a guide's own authors win");
});

test("the guide page's byline and Article author use guideAuthors, never the brand alone", () => {
  const page = readFileSync(new URL("../src/app/[region]/guides/[slug]/page.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(page, /"By DexCompare"/);
  assert.match(page, /guideAuthors\(g\)\.join\(" and "\)/);
  assert.match(page, /authors: guideAuthors\(g\)/);
  const ld = articleJsonLd({ title: "t", description: "d", path: "/us/guides/x", published: "2026-01-01", updated: "2026-01-01", authors: guideAuthors({}) });
  assert.deepEqual((ld.author as unknown as { name: string }[]).map((a) => a.name), ["Bill", "George"]);
});
