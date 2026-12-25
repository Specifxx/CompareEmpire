// SEO audit (2026-11-03): every product, set and eBay photo carries a name as alt text.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const read = (p: string) => readFileSync(p, "utf8");
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));

test("no page or component draws a photo with empty alt text (share images and the quick view aside)", () => {
  for (const f of walk("src").filter((f) => /\.(tsx|ts)$/.test(f) && !f.includes("opengraph-image") && !f.includes("/og/") && !f.includes("og-card") && !f.endsWith("QuickView.tsx") && !f.endsWith("Flag.tsx") && !f.endsWith("home/Hero.tsx") && !f.endsWith("home/PageFan.tsx"))) {
    // home/Hero.tsx and home/PageFan.tsx: art inside an aria-hidden box, shown again with its name in the lists below.
    // Flag.tsx: a decorative flag beside its region's written name (alt="" so the name is not read twice), not a photo.
    assert.ok(!/<img\b[^>]*\balt=""/.test(read(f)), f);
  }
});
