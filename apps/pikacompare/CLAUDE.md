# Working in this repo (apps/pikacompare)

PikaCompare (pikacompare.com, bought 2026-12-20, Vercel project "pikacompare"): a light, kid- and gift-friendly Pokémon TCG sealed price guide for
parents and gift buyers (owner, 2026-12-20). It is NOT a reskin of DexCompare: its own front door ("what to buy today"),
gift guides by budget and age, parent guides and its own look. Read `README.md`, then the PikaCompare entries in the root
`DECISIONS.md`.

## Data: DexCompare's published files only

- Every price, store, eBay listing, Amazon ASIN and popularity number is read at BUILD time from
  `../dexcompare-sealed` (`src/lib/data.ts`; override `PIKA_DEX_DIR`). No API, no environment variable, no database, no
  import of its own. Never edit Dex's data from here.
- **No eBay quota (owner):** eBay rows reuse Dex's already-imported listings, retagged `pika-<region>-<placement>`
  (campaign 5339155912), kept only when new, fetched under 30 h ago, 80-200% of the reference price and not an odd title;
  otherwise a tagged eBay search with our labelled Estimate (2.5% under the cheapest store). Never call eBay.
- Store rows: in stock, store read within 72 h, never Japanese, cases, displays or lots, never unreleased sets.

## Money

- Paid rows (TCGplayer via Impact, eBay, Amazon, always in that order) sit at the top of every price table as ordinary rows with a small Ad tag;
  the cheapest STORE carries "Best price". Button: "View deal", or "Check on TCGplayer / eBay / Amazon" with no price; green for
  those three, grey for every store (owner, 2027-01-02). Amazon rows never show a number.
- No pop-ups, no interstitials, no Amazon outside the price table and guides. Clicks fire `buy_click` {site: pika, ...}.

## Google: our own writing only (owner, 2026-12-20: "strong blog posts that are indexed")

Home, gift guides (`/gifts/*`), parent guides (`/guides/*`) and About are indexable and in `sitemap.ts`. Product pages
(`PRODUCT_PAGES_IN_GOOGLE` false) and `/find` are `noindex, follow`: they list the same products DexCompare already serves to
Google. Every guide answers one parent's question in its own words with live price blocks; never copy a Dex guide, never invent
a pack count, MSRP or date. `tests/rules.test.ts` pins it.

## Cost: a static export

`output: "export"`: no functions, ISR, middleware or image optimisation; plain `<a>` and `<img>`. It builds only on
DexCompare's daily release (`scripts/vercel-ignore-build.sh`). Never add `[deploy]` to a commit subject.

## Family

Trading-card side. ONE link to another Compare Empire site: the footer credit to dexcompare.io (the About page may name it).
Keep the not-affiliated-with-Nintendo line in the footer and /about.

## Checks

```
npm run typecheck
npm run lint
npm test
npx next build
```
