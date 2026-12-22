import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

// No page is wider than its window (2026-12-22, found by opening the live pages at 29 widths). A page that scrolls sideways puts the
// shortlist or a buy link outside the screen, and nothing else in the checks notices.
const files = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : /\.tsx$/.test(e.name) ? [path.join(dir, e.name)] : []));

test("a phone's grid never lets one long word or button widen the page", () => {
  // `1fr` means "at least as wide as my longest word": the sale pages' row was 43px wider than a 320px phone. minmax(0,1fr) shrinks.
  const wide: string[] = [];
  for (const f of files("src")) {
    for (const [cls, tracks] of fs.readFileSync(f, "utf8").matchAll(/["`][^"`\n]*(?<![\w:-])grid-cols-\[([^\]]+)\][^"`\n]*["`]/g)) {
      // A table's head that only a wider screen shows ("hidden … sm:grid") is no phone's grid.
      if (/(?:^|_)[\d.]*fr(?:_|$)/.test(tracks) && !/["`\s]hidden\s/.test(cls)) wide.push(`${f}: ${tracks}`);
    }
  }
  assert.deepEqual(wide, []);
});

test("the header's search only asks for 15rem once five menus leave it that much", () => {
  // From 1280px it did, and at 1280 to 1359px (most small laptops) the shortlist stood up to 77px outside the window.
  const css = fs.readFileSync("src/app/globals.css", "utf8");
  assert.match(css, /@media \(min-width: 1400px\) \{\s*\.hdr \.hdr-search \{ min-width: 15rem; \}/);
  assert.equal(css.match(/\.hdr-search \{ min-width/g)?.length, 1);
});

test("a list whose rows hold a long name or a form keeps to the screen on a phone", () => {
  // A bare `grid` has one column as wide as its widest row: the email box widened the whole sale page, a long set name the compare page.
  const read = (f: string) => fs.readFileSync(f, "utf8");
  assert.match(read("src/components/SaleDeals.tsx"), /<ol className="mt-4 grid grid-cols-1 gap-2">/);
  assert.match(read("src/components/HomeRegionGrid.tsx"), /<ol className="mt-6 grid grid-cols-1 /);
  assert.equal(read("src/app/[region]/compare-pokemon-card-prices/page.tsx").match(/<ul className="[^"]*\bgrid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">/g)?.length, 2);
  // The "All ... →" link beside a section's title wraps when it is longer than the screen ("The Lord of the Rings: Tales of ...").
  assert.doesNotMatch(read("src/components/Section.tsx").match(/<Link href=\{href\}[^>]*>/)![0], /shrink-0/);
  assert.match(read("src/app/globals.css"), /\.set-tile \{\s*@apply [^;]*\bmin-w-0\b/);
  assert.match(read("src/app/[region]/page.tsx"), /<ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">\s*\{latestSets/);
});

test("the compare page counts products in stock, not \"in stocks\"", () => {
  const plurals = files("src").flatMap((f) => [...fs.readFileSync(f, "utf8").matchAll(/plural\([^()]*, "(in stock|sold out|pre-order now)"\)/g)].map((m) => `${f}: ${m[1]}`));
  assert.deepEqual(plurals, []);
});
