import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

// The freshness alarm finds the live release by the name Vercel gives its commit status. PikaCompare's project was attached to this
// repository on 20 Dec 2026, Vercel renamed the status after the project, and the alarm read a two-day-old release and went red on
// every run (found 22 Dec 2026).
const script = readFileSync(path.join(process.cwd(), "..", "..", "scripts", "last-build.sh"), "utf8");

test("the release-age script reads DexCompare's own Vercel status, under either name", () => {
  const pattern = /select\(\.context \| test\("([^"]+)"\)\)/.exec(script)?.[1];
  assert.ok(pattern, "scripts/last-build.sh must pick the status by a name pattern");
  const name = new RegExp(pattern);
  assert.ok(name.test("Vercel \u2013 dexcompare"), "two projects on the repository");
  assert.ok(name.test("Vercel"), "one project on the repository");
  assert.ok(!name.test("Vercel \u2013 pikacompare"), "never the other project's release");
  assert.ok(!name.test("Vercel Preview Comments"));
});
