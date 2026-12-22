// The gift list: it lives in the browser and in the link itself; a link someone edited can never put anything but slugs on the page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanList, fromHash, LIST_MAX, parseStored, shareHash, toggle } from "../src/lib/gift-list";

test("a shared link brings back the same list", () => {
  const list = ["delta-reign-booster-bundle", "151-mini-tin"];
  assert.equal(shareHash(list), "#g=delta-reign-booster-bundle,151-mini-tin");
  assert.deepEqual(fromHash(shareHash(list)), list);
});

test("a link with no list, or with anything but slugs, is not a list", () => {
  for (const h of ["", "#", "#g=", "#budget", "#g=<script>", "#g=../../x", "#g=a b"]) assert.equal(fromHash(h), null, h);
});

test("adding twice removes; no repeats; a cap; broken storage is an empty list", () => {
  assert.deepEqual(toggle(toggle([], "a"), "b"), ["a", "b"]);
  assert.deepEqual(toggle(["a", "b"], "a"), ["b"]);
  assert.deepEqual(cleanList(["a", "a", 3, null, "A!"]), ["a"]);
  assert.equal(cleanList(Array.from({ length: 50 }, (_, i) => `x${i}`)).length, LIST_MAX);
  assert.deepEqual(parseStored("{bad"), []);
  assert.deepEqual(parseStored(null), []);
});
