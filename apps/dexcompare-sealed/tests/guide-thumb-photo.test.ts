import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Owner, 2026-12-17: a guide's index thumbnail is the real product photo even when the guide has a drawn cover (the cover stays the og:image).
test("GuideThumb prefers the product photo over a guide's drawn cover", () => {
  const src = readFileSync(new URL("../src/content/guides/kit.tsx", import.meta.url), "utf8");
  const fn = src.slice(src.indexOf("export function GuideThumb"));
  assert.match(fn, /if \(!product \|\| !img\) \{/);
  assert.doesNotMatch(fn.slice(0, 400), /guide\.thumb \|\|/);
});
