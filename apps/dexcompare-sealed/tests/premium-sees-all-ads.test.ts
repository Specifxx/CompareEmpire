// Premium members see all ads (owner, 2026-12-02): no ad is hidden, suppressed or replaced for a member, and ad-free is not a
// Premium benefit anywhere. This sweeps the sources the way RiftCompare's ad-free-tier test does: the flag, the hiding rule,
// the gates and the copy must all be gone. It reads sources only, so it runs without React or a database.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("premium members see all ads: no ad-free flag, hiding rule or gate anywhere", () => {
  assert.doesNotMatch(src("src/app/globals.css"), /data-adfree/, "no CSS rule hides ads for members");
  assert.doesNotMatch(src("src/components/GutterAds.tsx"), /data-adfree/, "src/components/GutterAds.tsx shows its ads to members too");
  assert.doesNotMatch(src("src/components/AdDock.tsx"), /data-adfree/, "src/components/AdDock.tsx shows its ads to members too");
  assert.doesNotMatch(src("src/app/layout.tsx"), /AdFreeSync|ADFREE_BOOT_SCRIPT/, "no ad-free boot script or sync runs");
  assert.doesNotMatch(src("src/lib/premium-member.ts"), /ADFREE_BOOT_SCRIPT/, "the ad-free export is gone");
  assert.doesNotMatch(src("src/components/premium/AdFreeSync.tsx"), /setAttribute\("data-adfree"\)/, "the leftover sync file never stamps the flag");
});

test("ad-free is not sold as a Premium benefit: no ad-free copy on the premium page or in the premium panel", () => {
  assert.doesNotMatch(src("src/app/(site)/premium/page.tsx"), /ad-free|adfree|no ads|without ads|without banners/i, "the pricing page does not sell ad removal");
  assert.doesNotMatch(src("src/components/plans/MemberPlans.tsx") + src("src/lib/plan-config.ts") + src("src/lib/plans.ts"), /ad-free|adfree|no ads|without ads|without banners/i, "the panel does not sell ad removal");
});

test("every page under (site) carries the ads: account, profile, Premium and watches are not ad-free pages (owner, 2026-12-02)", () => {
  const layout = src("src/app/(site)/layout.tsx");
  assert.match(layout, /SiteAdsBelow/, "the (site) layout mounts the gutter columns");
  assert.match(layout, /SiteAdsFixed/, "the (site) layout draws the phone dock and the pop-up");
  const ads = src("src/components/SiteAds.tsx");
  for (const part of ["SoftGutterAds", "SoftSideAds", "SoftHeavyPopups"]) assert.match(ads, new RegExp(part), `${part} is mounted`);
  // The strip is under the title since 2 January 2027, never below the content; the plans lead the Premium page, so it has none.
  for (const f of ["app/(site)/watches/page.tsx", "app/(site)/collection/page.tsx", "components/account/ProfileHub.tsx"]) assert.match(src(`src/${f}`), /<TitleAds/, f);
  assert.doesNotMatch(ads.replace(/^\/\/.*$/gm, ""), /premium|isMember|usePremium/i, "no ad here depends on who the visitor is");
});
