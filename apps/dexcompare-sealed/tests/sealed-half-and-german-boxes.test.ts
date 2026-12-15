// A half box (18 packs, written "18-Pack", "18er Display") and a German or Chinese box are never the English booster box
// (2026-12-14: Pitch Black SG 18-pack, Paradox Rift DE 18er Display, Riftbound "Chinesische Version").
import test from "node:test";
import assert from "node:assert/strict";
import { identify } from "../src/lib/sealed-title";

function productType(title: string) {
  const result = identify(title);
  return typeof result === "string" ? null : result.type;
}

test("an 18-pack Pitch Black box written with a hyphen is not the 36-pack booster box", () => {
  assert.notEqual(productType("Pokemon TCG ME05 Mega Evolution Pitch Black 18-Pack Booster Box"), "booster-box");
});

test("a German 18er display is not the booster box", () => {
  assert.notEqual(productType("Pokemon Paradox Rift 18er Display"), "booster-box");
});

test("a German-titled box is foreign", () => {
  assert.equal(identify("Pokemon Riftbound Chinesische Version Booster Box"), "foreign");
});

test("the full 36-pack box still classifies as the booster box", () => {
  assert.equal(productType("Pokemon TCG ME05 Pitch Black 36 Pack Booster Box"), "booster-box");
  assert.equal(productType("Pokemon TCG Mega Evolution Pitch Black Booster Box"), "booster-box");
});
