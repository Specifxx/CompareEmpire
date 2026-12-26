# Launch runbook

What happens on DexCompare around a Pokémon release, and the little that needs a hand.

## By itself

| When | What | Where |
| --- | --- | --- |
| Up to 180 days before | A new set joins the catalogue from TCGplayer's list, with its pre-order page | `scripts/discover-sets.ts` |
| Until the day | Every label, title and Product markup says "Pre-order", with the day | `lib/product-releases.ts`, `lib/release.ts` |
| The day (UTC) | Labels turn to "In stock", the pre-order page becomes the launch board | the date alone |
| The day and the next | Prices-only imports about every three hours, prices live without a build | `dexcompare-launch-day.yml` |
| The day and the next | RiftCompare checks the price alerts every three hours, from the live `/alert-feed.json` | TCGEmpire `sister-alerts.yml` |
| 45 days after | Launch alerts stop, the product leaves "just out" on the calendar | `lib/launch.ts`, `RECENT_PRODUCT_DAYS` |

An import already running is never doubled. On a launch day, prices over eight hours old fail the launch-day job and GitHub emails the owner.

## By hand, when a launch is announced

1. **A product with its own day** (a tin, a collection, a Build & Battle Box): add it to `PRODUCT_RELEASES` in
   `src/lib/product-releases.ts`. The date comes from the publisher or a distributor, with its link, never from a shop's title. The slug
   is the product page's; a page that does not exist yet is fine.
2. **A set**: write its entry in `PREORDER_GUIDES` (`src/lib/preorder-guides.ts`). Without one the page still works, with prices only.
3. **A list price that differs from the series**: `SET_MSRP` in `src/lib/rrp.ts`, only from a named source.
4. Run `npm test`, and look at `/us/releases` and the product page with the clock moved: load a script that shifts `Date` through
   `NODE_OPTIONS=--require`, then `next start`.

Test the date rule without starting an import: run "DexCompare launch day" by hand with a `now`, for example `2027-02-06T12:00:00Z`.

## Known dates (checked 26 December 2026)

15 Jan Valentine's Box · 23 Jan Flowing Fists prereleases · 29 Jan Pokémon Day 2027 Collection · 6 Feb Flowing Fists · 12 Feb Mega
Rayquaza ex Premium Tournament Collection · 20 Feb Flowing Fists Build & Battle Box · 6 Mar Mega Lucario Z ex Premium Collection,
Stacking Tins, Wonderful Waters Mini Tins. `src/lib/product-releases.ts` and `src/lib/sets.ts` are the source of truth, not this list.
