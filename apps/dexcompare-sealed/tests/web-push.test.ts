import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PUSH_SERVICE, PUSH_TRIAL_END, pushCampaign, pushTrialOpen, urlBase64ToBytes } from "../src/lib/web-push";

// Web push alerts (DECISIONS.md "Web push alerts", 2026-12-21).
const read = (f: string) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("the button posts only to the shared service and asks for permission only on a click", () => {
  assert.equal(PUSH_SERVICE, "https://riftcompare.com/api/sister-push");
  const c = read("src/components/WebPushButton.tsx");
  // requestPermission lives inside the click handler, never an effect
  const effect = c.slice(c.indexOf("useEffect"), c.indexOf("async function enable"));
  assert.doesNotMatch(effect, /requestPermission|subscribe\(|register\(/);
  assert.match(c, /async function enable\(\)[\s\S]*requestPermission/);
  assert.match(c, /onClick=\{enable\}/);
  assert.match(c, /onClick=\{disable\}/);
});

test("the service worker only shows the notification and opens this site's own pages", () => {
  const sw = read("public/sw.js");
  assert.match(sw, /addEventListener\("push"/);
  assert.match(sw, /url\.origin !== self\.location\.origin/);
  assert.doesNotMatch(sw, /fetch\(|caches\./);
});

test("the button is only on the MSRP and US pre-order pages", () => {
  const users = ["src/app/[region]/in-stock-at-msrp/page.tsx", "src/app/[region]/preorders/[set]/page.tsx"];
  for (const f of users) assert.match(read(f), /<WebPushButton topic=/);
  // nothing else imports it
  const walk = (d: string): string[] => fs.readdirSync(new URL(`../${d}`, import.meta.url), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
  const importers = walk("src").filter((f) => /\.tsx?$/.test(f) && f !== "src/components/WebPushButton.tsx" && /WebPushButton/.test(read(f)));
  assert.deepEqual(importers.sort(), users.sort());
});

test("the trial ends and the helpers behave", () => {
  assert.equal(pushTrialOpen(Date.parse("2027-01-17T23:00:00Z")), true);
  assert.equal(pushTrialOpen(Date.parse(`${PUSH_TRIAL_END}T00:00:01Z`)), false);
  assert.equal(pushCampaign("msrp"), "push-msrp");
  assert.deepEqual(Array.from(urlBase64ToBytes("AQID")), [1, 2, 3]);
});

test("the push feed is CDN-held, force-dynamic and reads no request data", () => {
  const route = read("src/app/push-feed.json/route.ts");
  assert.match(route, /export const dynamic = "force-dynamic"/);
  assert.doesNotMatch(route, /cookies|headers\(|searchParams/);
  assert.match(read("next.config.js"), /CDN_PAGES = \[[^\]]*"\/push-feed\.json"/);
});
