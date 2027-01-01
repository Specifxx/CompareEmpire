

## DexCompare: store audit — 2026-10-28

**Owner:** check every site's store health and make sure "all the latest and
greatest stores" are on it. Each site probed every store its sisters track
(999 storefronts across the nine registries) through its own probe and
importer rules, from GitHub Actions (this sandbox cannot reach the stores).
DexCompare: 513 stores added (390 → 893; the second round from the official Riftbound
store registry's game stores), 11 dead ones removed, 3 re-pointed;
details and the per-store counts in
`apps/dexcompare-sealed/docs/store-probe-2026-10-28.md`. A store whose other
domain we already list is left out (one stock shown as two stores misleads,
the `ccctcg.ca` rule).
## One family page and "Searching another game?" instead of a hub domain — 2026-10-28

The owner asked whether a separate hub site (tcgcompare.app or "TCG Empire")
should proxy all the compare sites to win generic queries like "compare TCG
card prices". Not built. A proxy that shows the same card pages would copy
the sister sites and split their rankings (the split-query problem fixed on
RiftCompare the day before). A link-only hub on a new domain has no authority
and no card pages to rank with. TCGPriceEmpire, a full multi-game site, was
built once and never launched (archived in CompareEmpire on 2026-10-27).
Buying the domain is the owner's call and is on hold.

What shipped instead, at no cost:

- **"Searching another game?"** Under a search on each of the seven
  card-game sites, a line links the same words to every other card-game site's
  own search (its SearchAction target). Someone typing "Charizard" on
  RiftCompare is pointed to DexCompare instead of a dead end. These are search
  links, so they're `nofollow`: a results page is noindex everywhere. Nothing
  is fetched from the other sites.
- **One `/tcg-price-comparison` page, on RiftCompare only.** It lists every
  game we compare, has a search box that sends the words to that game's site,
  and is linked from RiftCompare's "Compare other TCGs" footer heading. One page
  on the strongest domain, never a copy per site, so the family never competes
  with itself for the generic query.

## DexCompare: a TCGplayer strip of real sealed products — 2026-10-28

**Owner:** "more TCGplayer ads and more eBay ads … with the actual cards there",
on every site but RiftCompare. The eBay side already has its image strips
(EbayStrip); TCGplayer had only rows and text search links.

* `TcgplayerStrip` (server-rendered, `lib/data.ts tcgplayerTiles`): real sealed
  products with their photo and TCGplayer's own in-stock price, each linking to
  the product on TCGplayer through the Impact deep link, plus a "Shop
  TCGplayer" tile. Labelled Ad, disclosed under it, no pop-up.
* Placements `tcgplayer-strip-home` (region home, after the second box rail),
  `tcgplayer-strip-set` (after a set page's products) and
  `tcgplayer-strip-product` (after "More from <set>"): always below a page's
  comparison, never between a buyer and a price.
* Tiles: the newest sets first, headline types first, at most three per set
  site-wide; a set or product page shows its set's own, topped up with the
  newest sets'. The read is scoped to TCGplayer and to one set or the ten newest
  (the egress guard flagged the unscoped one at 0.7 MB).
* Outside the US the price stays US$ and the strip says "The US marketplace".
  TCGplayer Direct reached Australia on 2026-10-07 for singles only, so nothing
  claims sealed ships there.

## DexCompare: navigation from the first page, a sidebar, a full phone menu — 2026-10-28

**Owner:** the "Continue to Australia" button before any navigation was a
barrier; the wide desktop's left side was empty; the phone menu on the landing
page listed only regions. Same change as MTG Compare (mtgcompare, same date).

* The pages with no region of their own (`/`, About, the legal pages, 404s)
  draw the whole header: sections, the "All sealed" dropdown, search and the
  region button. The server's HTML is built for the US (one CDN copy, no cookie
  or header read); the browser moves every link to the visitor's region
  (`useSoftRegion`, the same detection as before: saved, `/api/geo`, time
  zone). Never a redirect: `/` keeps its canonical and hreflang as x-default.
* A region picked there (header, phone menu, the landing grid's chips) switches
  the page in place (`pickRegion`) and is remembered; without script the links
  go to each region's home.
* The hero's "Continue to <region>" button became five shortcuts (Booster
  boxes, Elite Trainer Boxes, Booster bundles, Japanese boxes, Deals).
* From xl (1280px) a sticky sidebar (`components/SideNav.tsx`) lists every
  product type, the eight newest sets, the deal pages and the rest
  (`lib/nav.ts navGroups`); the shell widens to 1480px so pages keep 1200px.
  The phone menu draws the same groups, then the regions. Static links only.
  Region pages never run the suggestion (no extra `/api/geo` call).

## One eBay campaign for every Compare site, hard-coded — 2026-10-30

**Decided (owner).** Every Compare site now sends eBay clicks to ONE EPN campaign, 5339155912 (RiftCompare's,
already set up), hard-coded in the code: no variable overrides it any more, so a forgotten secret or Vercel
value can't split the sites again. The sites are told apart by the `customid` prefix alone, which comes first
in every tag; this site's is `dex-<region>`. DexCompare's importer enforces the same id on every stored listing URL; the dormant apps (camera, phone, car, laptop) were hard-coded too.
Replaced: 5339155911 (WargameCompare, FigureCompare, Compare Empire, K Young), 5339231473 (Lorcana),
5339231474 (Gundam), 5339234013 (YGO). Old secrets/variables (`EBAY_AFFILIATE_CAMPAIGN`,
`NEXT_PUBLIC_EBAY_CAMPAIGN_ID`, `EBAY_CAMPAIGN_ID`) are no longer read and can be deleted.

## 2026-10-30: DexCompare: quick view on every product card (from K Young)

Owner: "I really like the kaeyoung quick view pop ups, can we do that for dexcompare, mtgcompare and all the other sites".
A plain click on a DexCompare product card now opens K Young's quick view at once with what the card shows (photo,
type, name); the product page's own price rows then load from `/api/quick/<region>/<slug>`, a function response
Vercel's CDN keeps for a day like every page, fetched ahead when a mouse rests on a card. The rows come from
`offerRowsData()`, which `OfferTable` itself now uses, drawn by the table's own `OfferRowsWithEbay`: eBay first, then
TCGplayer and Amazon, then the stores, exactly as on the page. Store buttons carry the `quickview-table` placement. The
card is still a real link, so crawlers, new tabs and modified clicks reach the product page and its server HTML.

## 2026-10-31: DexCompare: wrong-price reports and store suggestions go to a private GitHub repo

**Owner:** "for all of these websites … we must have the ability to report any prices that are wrong, for users to
suggest a store … it's just stored within the GitHub … a daily job that checks for that."

* Every Compare Empire site now has the same two forms: **Report a wrong price** (a quiet link under the price table
  that opens in place, never a pop-up) and **Suggest a store**. Both POST to `/api/report`
  (`src/lib/reports-github.ts`, `src/components/ReportForms.tsx`: the same two files in every site repo).
* They are filed in ONE **private** repository, `Specifxx/compare-reports`: one new JSON file per report at
  `inbox/<site>/<day>/…json`, created through GitHub's contents API with `REPORTS_GITHUB_TOKEN` (a fine-grained token
  with Contents read/write on that repo only, Vercel only). Private because the site repos are public and a note is a
  stranger's free text; the K Young reviews branch is public because reviews are meant to be read.
* Nothing about the visitor is stored: no email field, no IP, no hash of one (the per-visitor limit, 6 an hour, lives
  in the function's memory), and email addresses, IP addresses and phone-like numbers in a note are blanked before
  the write. A honeypot field swallows bots.
* Each write creates a new file (no read, no sha), so reports never race, and the commit subject never carries
  `[deploy]`/`[preview]`. The route is POST only: no page view or crawler runs it, so it costs nothing at rest.
* A daily job in that repo (`triage.yml`) keeps one issue per site listing what is still open, flags repeat
  reports of the same product and store, and warns before the token expires. A handled report is moved to
  `done/<site>/`. Until the token is set the route answers 503 and the form says to email the site's address.

## Visitor reports live on each site's own `reports` branch, not a private repo — 2026-10-31

**Owner:** "we don't need a private repo for this … just build it into each site … inside the public GitHub, it's
fine. As long as it's not reflected on the front end." This replaces the private `Specifxx/compare-reports` repo
of the entry before it; everything else in that entry (the forms, no email/IP, redaction, new file per report,
POST only, 503 until the token is set) still holds.

* Each site writes its reports to **its own repo**, on an orphan branch named `reports` (`SITE_REPOS` in
  `src/lib/reports-github.ts`): `inbox/<site>/<day>/…json`, moved to `done/<site>/…` once handled. The branch is
  never merged into `main` and never deploys: `git.deploymentEnabled.reports = false` in `main`'s `vercel.json`
  (pinned by `tests/reports-github.test.ts`) and the branch's own `vercel.json` turns deploys off as well.
* Nothing on any site reads the branch, so no report ever shows on a page. The branch is public with the source,
  which is why nothing about the visitor is stored and notes are redacted before the write.
* One token, `REPORTS_GITHUB_TOKEN` (fine-grained, Contents read/write on the twelve site repos only), set in each
  Vercel project for Production.
* The daily triage moved to RiftCompare (`Specifxx/TCGEmpire`): `.github/workflows/reports-triage.yml` reads all
  twelve `reports` branches through the API and keeps one issue per site there, plus a once-a-day "Reports digest"
  comment. Those issues are public, so they link to each report's file and never quote a note. It fails (and
  GitHub emails the owner) when a site has no `reports` branch, or the token stops working or expires within 14
  days (checked only when the token is also a TCGEmpire Actions secret). The ops monitor's job list watches it.

## 2026-10-31 — DexCompare: every product link opens the quick view

Owner, 2026-10-31: "Whenever I click on any item in dexcompare … I want a quick view open like K Young." Only
`ProductCard` carried `data-qv`, so 75 of the 107 product links on `/us` (home lists, tables, set pages, deals rows,
guides) went straight to the product page. `apps/dexcompare-sealed/src/components/QuickView.tsx` now opens for any plain
click on a link to `/<region>/p/<slug>`, reading the region and slug from the href when the link has no `data-qv`;
`/api/quick` also returns `name`, `sub` and `img` for those. Links inside the quick view and on the product's own page,
and modified, middle and new-tab clicks, navigate as before. Same change as MTG Compare.


## 2026-10-31 — TCG Synergy is banned, and banned stores stay out

The owner reported TCG Synergy (tcgsynergy.myshopify.com, a CA Shopify store first added by the 2026-10-28 store audit)
as a scam site. It is removed from `apps/dexcompare-sealed/src/data/stores.json` and `src/data/shipping-rates.json`, and named in
`apps/dexcompare-sealed/src/lib/blocked-stores.ts`, which every path that could bring it back now checks: `STORES` drops a banned entry even if
it reappears in the registry, `scripts/probe-stores.ts` and `scripts/registry-from-probe.ts` skip it, and the file store
(`lib/public-data/store.ts`) drops its offers and store stats from a data export made before the ban, so it disappears
with the next release rather than waiting for an import to delete the rows. Matching is on the key, name or any part of
the host with punctuation removed, so a custom domain in front of the same shop is caught too
(`tests/blocked-stores.test.ts`). To ban another store, add its key to `BLOCKED_STORES`.
## DexCompare eBay: local sellers and stated postage only (2026-10-31)

A WargameCompare visitor's feedback (the owner passed it on for every sister site; same change as MTG Compare): eBay rows from overseas sellers carried postage
that made "a lot of wasted clicks". The Browse search now asks for items located in the marketplace's own country
(`itemLocationCountry`; eBay Germany, which stands for the EU, keeps every EU seller and the importer drops the rest,
`localSeller`), sends the buyer's country and a central postcode as `contextualLocation` so eBay quotes real postage, and
`baseItem` keeps no listing whose postage eBay does not state. The product's eBay row is the cheapest listing delivered (item +
postage, `pickListing`), still shown at its item price with the postage beside it, as before. NZ and SG keep the AU and US feeds.
Rows stored before this age out with the next import.

## Christmas on DexCompare: 1 November to Boxing Day (2026-11-01)

Owner, 2026-11-01: every Compare site gets a Christmas theme after the Halloween one, each its own take. DexCompare sealed (`apps/dexcompare-sealed`) only: snow over the home hero, corner trees, gifts and a candy cane, a Santa hat on the logo, and a pill to booster boxes, ETBs and tins, cheapest first.

The season window is fixed in `src/lib/season.ts`: 1 November to 26 December, every year, by the visitor's own
date, stamped on `<html data-season>` by an inline boot script before first paint. `?season=christmas` previews it out
of season and `?season=off` hides it in season. Every decoration is CSS-gated on that attribute, `aria-hidden`,
`pointer-events: none`, painted under the content (never over a price or a button), animated with `transform`
only, and stopped under `prefers-reduced-motion`. The page's content and links stay in the server HTML; the season
adds no request, no script beyond the boot line and no database or data read. The shared rules sit between
`xmas-common:start` and `xmas-common:end` in `globals.css` (identical on every sister site); this site's colours sit in
the `xmas-site` block after it. Art is eight small SVGs in `public/xmas/`. To end it early, move the `to` date; after
Boxing Day it switches itself off.

## 2026-11-01: DexCompare gets a beta community forum, no accounts, posts in this repo

The owner asked for "user forums ... you don't need to be able to sign in ...
put your name down ... it'll save your name ... all of this is public data ...
keep it within each website's repository", on every site, to give the sites a
reason to come back that search rankings alone don't. `/forum` (apps/dexcompare-sealed/docs/forum.md):

- **Storage:** `forum.json` on this repo's public orphan branch `forum`
  (never deployed: its own vercel.json, plus `deploymentEnabled.forum: false`
  here). Written only by `POST /api/forum` with the visitor-reports token;
  a write reads the file's sha and retries when two posts race.
- **Cost:** pages read the file from raw.githubusercontent.com inside their
  normal cache life, never per visit; the browser fetches the newest copy from
  GitHub directly, so a new post shows in minutes with no deploy, no function
  and no database. Rebuilding pages for posts would have meant a build per post.
- **Spam:** honeypot, a 2.5 s minimum on the form, per-visitor limits (4 per
  10 min, 20 a day, 4 threads a day) and a per-instance cap, all in memory; no
  IP, email or hash is stored, and emails/IPs/phone numbers in posts are
  blanked. Links to other sites and slurs or strong profanity are HELD (filed
  under `held/` and flagged in the daily reports triage), never published.
- **Not dead when empty:** the site's topics with a line and a few prompts;
  never an invented post.
- **SEO:** threads are in the server HTML; a thread is noindex until it has a
  reply, the forum page until any thread has one; indexed threads carry
  DiscussionForumPosting JSON-LD.
- **Moderation:** the owner asks Claude; a post is removed by an edit to
  `forum.json` (`removeFromForum` in `src/lib/forum/core.ts`).

## 2026-11-01 — DexCompare: visitors land on their own region's pages

Owner, 2026-11-01: "the default region is the region that the visitor is located in. And if they can't determine it,
then the default should be the US." Region-less pages already followed the visitor (US in the server HTML), but a
regional page kept whoever arrived on it. `REGION_BOOT_SCRIPT` (`apps/dexcompare-sealed/src/lib/region-boot.ts`, inline
in the root layout, before paint) now moves a person, never a crawler, link preview or audit tool, to the same page in
their region through the page's own hreflang alternate (a page with no copy there stays): the region they last browsed
(`dex-region`), else their time zone's, else the US. `<main>` is hidden for at most 1.5 s. No request, no cookie; the
same script runs on MTG Compare and WargameCompare.

## DexCompare contact address: compareempire@gmail.com, in the footer — 2026-11-01

The owner: "the sites that they don't [have their own email], just use compareempire@gmail.com", and contact info
"really clear on all of our websites". `apps/dexcompare-sealed` `CONTACT_EMAIL` falls back to the Compare Empire family
inbox instead of riftcompare@gmail.com (another brand's), and the footer now shows it as a mailto beside the Contact
link on every page. `NEXT_PUBLIC_CONTACT_EMAIL` still overrides it. No form and no mail service.

## 2026-11-02 — DexCompare: free price widgets

`apps/dexcompare-sealed` gets MTG Compare's widgets: `/widgets/p/<slug>?region=` is a live Pokémon sealed price badge
any blog, newsletter or store can put in an `<iframe>` (the cheapest in-stock independent store price in the region,
never a marketplace, and how many stores have it), reading only the public data files through `productPage`, noindex,
kept a day by the CDN like every data page. Only `/widgets/:path+` may be framed. `/widgets` shows the snippet (iframe
plus one plain text link, the part search engines credit) with a real in-stock product, and a plain-HTML store badge.
The daily outreach offers it instead of asking for a link (owner, 2026-11-02: growth must be passive). Named
`/widgets` to match MTG Compare, whose `/embed` is taken by an old redirect.


## 2026-11-02 — Every set in the set list gets a pre-order page, guide or not

Pre-order landings were the family's top pages in October, but here a set had one only when a session had written its
`PreorderGuide` (sourced facts) in `apps/dexcompare-sealed/src/lib/preorder-guides.ts`. Now a set in `apps/dexcompare-sealed/src/lib/sets.ts` without a guide gets
`/<region>/preorders/<slug>` from `blankGuide`: the set's name and dates, every store's price list and the generic FAQ,
and nothing a source would have to back (no contents, prerelease, card count or sources line; those sections hide).
Adding the next set to `sets.ts`, which the importer needs anyway, is the whole job; a guide written later fills the
same page. `openPreorderGuides` (nav, header banner, homepage, sitemap) lists every unreleased set. A guide-less page
stays up for 45 days after release (noindexed, saying the set is out, as before) and then 308s to the set page.

## 2026-11-02 — DexCompare seasonal sale pages

`/<region>/boxing-day`, `/<region>/january-sales` and `/<region>/lunar-new-year` (owner-approved growth plan,
2026-11-02): one URL per region, kept every year like `/<region>/black-friday`, built weeks ahead so they are
indexed before the day. One component (`src/components/SaleSeasonPage.tsx`) with exactly the Black Friday
page's rows: furthest under the median of the region's stores, under their own 30-day typical price, and in
the US under MSRP. Every region has its own copy, so nothing is region-locked; the intro states where the day
is a sale day (Boxing Day: Australia, New Zealand, the UK and Canada) as a fact, not as the page's market.
Dates, the year a page is about (it rolls over a week after the event) and the copy are pure in
`src/lib/sale-seasons.ts`, checked against BANNED_COPY in `tests/sale-seasons.test.ts`; Lunar New Year is a
published-date table to 2040 (6 February 2027). Footer and sitemap always; the region home shows a card from
a few weeks before each event. Never a "was" price, a countdown or an invented sale.

## 2026-11-02 — DexCompare: price alerts through RiftCompare's shared service

The owner chose "Yes, one shared service" for email price alerts on the sister sites. The site still has no accounts,
no database read from a page and no mail key; the product page gains an "Email me when the price drops" form.

- **The form** (`components/PriceAlertForm.tsx`, the same file on every sister site) posts
  `{site, productId, region, email, targetCents}` straight to `https://riftcompare.com/api/sister-alerts`.
  RiftCompare keeps the address (its own Neon project, private tables), sends one confirmation email (double opt-in)
  and checks daily. This site stores nothing and holds no key.
- **The prices** come from this site's own static `/alert-feed.json` (`apps/dexcompare-sealed/src/lib/alert-feed.ts`, `force-static`, built with
  each release from `data/public/products.json` and `product-stats.json`): each product's `lowestPriceCents` per
  market (the cheapest open offer, TCGplayer included in the US, never eBay, never converted), with `u` =
  `/{r}/p/<slug>` (the service fills in the region), plus up to three of the site's own deals per market (the
  `isDeal` bar, re-stated in `feedIsDeal` because `deals.ts` reaches the database layer and this file is prerendered;
  a test pins them equal). Another site's alert email of the same group may end with one of them.
- The privacy page says what the form sends and links to RiftCompare's. RiftCompare's `sister-alerts.yml` fails (and
  its ops monitor reports it) when a site with alerts serves no fresh feed.

## 2026-11-02 — DexCompare: share buttons

The owner wants word of mouth to be a big growth driver on every site (RiftCompare's DECISIONS has the twelve-site
entry). The product page's Share button (already the phone's share sheet, else a copied link) now sends a message
with the real price gap in that region (`lib/share-link.ts` `priceGap`: cheapest and dearest in-stock store, never
converted, TCGplayer left out), and the quick view has the same button (`/api/quick` returns the message). When a
region shows a gap, the product's og:image is `/og/p/<region>/<slug>`, a share card drawing it; it is a plain
function kept by Vercel's CDN for a day, never ISR, nothing prerendered, so only shared links cost a render. Every
shared link carries `utm_source=share&utm_medium=<product|set>`. The button sends a Vercel `share` event,
`ShareArrival` one `share_visit` per tab when a shared link brings someone, and RiftCompare's weekly growth report counts both. robots.txt allows `/*utm_source=share` because X's and
Reddit's preview fetchers obey it. No shared-list page: the site has no list to share yet.


## Sites that grow each other: the family feed, cluster blocks and short footers (2026-11-02)

Owner, 2026-11-02: "We need each site to help each other grow as a team effort", and the
footer family lists were "a bit convoluted … I'm wondering if it actually helps". Plan:
"Sites that grow each other" in the consolidation doc (https://claude.ai/artifact/QjrWGrfBqH4sKctwdjwptK).

- **Three clusters** (`src/lib/family-network.ts`, the same file in every repo): card games
  (Rift, OP, Dex, MTG, Gundam, Lorcana, YGO, Cyberpunk), hobby (Wargame, Figure, Gunpla on
  Gundam Compare) and tech (Compare Empire, CamCompare). KaeYoung stays out.
- **The family feed.** Each site's own daily data job writes `family-feed.json` (its best real
  deals and pre-orders today, per region) beside the data it already commits, and copies its
  cluster sisters' feeds from raw.githubusercontent.com into `family-cluster.json`. Pages read
  the committed file: no database of another site, no request-time fetch, no new function. A
  feed older than four days, from the wrong site, with a link off its own host or a saving that
  isn't the arithmetic of its two prices is dropped (`validFeed`), so a block shows less, never a guess.
- **One block per page**, on the deals, Black Friday and pre-order pages: one tile per sister with
  its best item in the visitor's region, else the US price in its own currency. Labels never name
  a country. Plain followed links inside a cluster.
- **Footers: one short line.** The sites of our own cluster by name, then one "A Compare Empire
  site" link to https://compareempire.com/network, which lists every site. Why: nothing counts
  footer clicks, footer links get few, and Google gives little weight to sitewide links between
  one owner's look-alike sites (12 sites all cross-linked in every footer is the pattern it can
  read as a link scheme). Cross-traffic should come from the price blocks, which people have a
  reason to click.
- Here (DexCompare): `apps/dexcompare-sealed/src/lib/family.ts` (deals per region from `dealsInMarket`, the cheapest independent store named), `scripts/family-sync.ts` in `dexcompare-sealed-import.yml` before the publish, the block on `/[region]/deals`, `/[region]/black-friday` and `/[region]/releases`, and the footer's "Other card games" line. `SISTER_SITES` is gone.

## 2026-11-02 — Amazon Associates: following the Operating Agreement's Dos and Don'ts

The owner sent Amazon's own "Operating Agreement: Top Dos and Don'ts" page (2026-11-02: "make sure you
are following these instructions for all amazon affiliates"), and every site was audited against it.
The rules we keep, on every Compare Empire site:

- **Disclosure beside every Amazon link** ("Ad" / "Paid link"), and Amazon's statement "As an Amazon
  Associate I (we) earn from qualifying purchases." in the footer of every page.
- **Amazon's trademark notice** in the footer of every page: "Amazon and the Amazon logo are trademarks
  of Amazon.com, Inc. or its affiliates." No Amazon logo, screenshot, review or Amazon's own colours
  (its orange): the page "Don't use style or color of Amazon site which may cause confusion".
- **Links lead to a specific product** (an ASIN, or a search for that exact product's name), never a
  category or generic search: "All the links or buttons on your site should take customers to specific
  products on Amazon."
- **No Amazon link in a pop-up or layer**: the quick views show none; product pages carry the row.
- **Never Amazon prices in price tracking or alerts** ("Don't track prices or set price alerts"), and no
  Amazon link or trademark in any email, SMS or printed material.
- Every link tagged, rel="sponsored nofollow"; no incentive (cashback, discount) for buying through it.
- DexCompare: the Amazon category searches on set, type and Japanese pages and at the end of each guide
  are gone; the quick view sends no Amazon row; the footer carries the trademark line.

## 2026-11-02 — DexCompare: the region chooser in the hero, with drawn flags

Owner: "the region switcher must be more prevalent on all sites, on the main home page hero etc … and have
the flags as well". Every region home has a "Prices for" row of flag + code chips under its search
(`RegionChips`: plain links to each region home, which every region has, so they are followed), and the
landing page has the same row above its search, picking in place like the header's soft switcher
(`pickRegion`; without script the links go to each region home). The header switcher stays.

- **Flags are inline SVG (`apps/dexcompare-sealed/src/components/Flag.tsx`), not the `REGIONS[].flag` emoji and not image files.**
  Windows draws a flag emoji as two letters ("AU"); image files would be new requests and hosting. No ids or
  clip paths, so a flag works inside the closed `<details>` menu and many times on a page. Every place that
  drew the emoji (header switcher and its list, phone menu tiles, sidebar, footer, region grid, store and
  product pages) now draws it; `REGIONS[].flag` stays for plain-text uses. The same file is in every Compare
  Empire repo that has a region switcher; keep the copies identical.
- Chips show the code, not the name: seven full names wrap even at 1280px. The name is the title and the
  screen-reader text.


## 2026-11-02: Nobody is moved to another region on a guess

Since 2026-11-01 `lib/region-boot.ts` moved every visitor on another region's page to their time zone's copy in the
browser. Crawlers were excluded, but Search Console then read regional copies as duplicates on Compare Empire, which has
the same script, and Google's guidance is not to redirect automatically on a guessed location. Now only a visitor who
PICKED a region (any `[data-region-pick]` link, kept in localStorage) is moved; everyone else stays on the URL they opened
and gets one line at the top, "This page shows <X> prices. Switch to <Y> prices · Stay", linking the page's own hreflang
alternate ("Stay" remembers the page's region). Crawlers never see the line. The script is byte-identical on MTG Compare,
DexCompare, WargameCompare and CamCompare.

## 2026-11-02 — At most one production build every 12 hours, and no branch but production deploys

**Why.** The owner capped Vercel spend at $5–6 a day across every site. 1 November cost $11.82 (normally
$2–4), and Build CPU was the largest line ($4.26), followed by CDN requests and ISR writes, which every
build multiplies (a deploy empties the page cache, so the next crawl re-renders and re-writes every page).
The `[deploy]` gate itself held; its premise did not: sessions landed 7–14 `[deploy]` commits a day per site
(manual "release now" runs and `[deploy]` in merge subjects), RiftCompare, OP, MTG and DexCompare alike.
Compare Empire's site built on every push to its production branch (84 commits that day) and CamCompare on
every three-hourly price commit, because neither had the gate.

**What.**
- `scripts/vercel-ignore-build.sh` skips a production `[deploy]` commit when the last production
  deployment (`VERCEL_GIT_PREVIOUS_SHA`, set by Vercel in that step) is under 12 hours old; the commit
  rides the next release. `[urgent]` in the SUBJECT overrides it, and only when the owner says a release
  cannot wait. An unset or unreadable last deployment builds (fail open). `tests/deploy-gap.test.ts` pins it,
  and the file is the same in every Compare Empire repo.
- `vercel.json` `git.deploymentEnabled` starts with `"**": false` and enables only the production branch
  (Vercel: when a branch matches several rules, any `true` wins). No preview is built for any branch or pull
  request, `[preview]` included; the older per-branch `false` entries stay for orphan commits' own copies.
- So "push to prod" means land on the production branch; the release reaches visitors within a day.

## 2026-11-03 — Footers link only card sites to card sites; every other site lists no sisters

The owner asked whether linking every Compare Empire site together helps or is a risk for search and for how the
sites look. Verdict: a sitewide footer link between sites one person owns carries little ranking value (Google
discounts it), and a mesh of unrelated sites (camera, appliance and figure sites in a card site's footer) can read
as a link network and looks odd to a reader. The owner said do it.

- `footerSisters()` in `lib/family-network.ts` (same file in every repo) now returns the other card sites for a card
  site and nothing for any other site. Gundam's Gunpla side no longer pulls WargameCompare and FigureCompare into its
  footer; the engine footer's heading is "Other card games".
- WargameCompare, FigureCompare, CamCompare and Compare Empire show no sister list in their footers, only one
  "A Compare Empire site" link to compareempire.com/network (Compare Empire: its own /network), the one page that
  lists every site. KaeYoung still links none.
- Anchors stay the brand name only, and links stay plain followed links: they are honest links between sites with
  one owner, not paid, so no `sponsored`/`nofollow`.
- Kept: the "Other card games" / hobby / tech price blocks on deals, Black Friday and pre-order pages
  (`clusterSisters`). They sit on a few pages, show real prices a reader of that page may want, and are not sitewide.

## 2026-11-03 — DexCompare: set guides for every Mega Evolution set, linked from the home pages

The owner said DexCompare's traffic is good but almost none of it comes from search, asked for many more posts on new
and upcoming sets (chase cards, rarities, new mechanics) to catch those searches, and wants the AdSense application,
rejected once, approved.

- Nine guides (`src/content/guides`): one per Mega Evolution series set that had none (Mega Evolution, Phantasmal
  Flames, Ascended Heroes, Perfect Order, Chaos Rising, 30th Celebration) and for Flowing Fists (5 February 2027,
  added to `lib/sets.ts`, so its pre-order hub and release-calendar row build themselves), plus two explainers:
  Legendary Stadiums (Delta Reign's new card type) and every Mega Evolution ex so far. Each set's facts live once,
  in `REVEALS` (`set-reveal.tsx`), with the source and the day it was read; the explainer tables read the same
  entries. Card names, counts and mechanics come only from the publisher's announcement (pokemon.com, its press kit
  as PokéGuardian reprints it, its press site) or, for the Japanese-only details, a named report labelled as such.
  Still no single-card prices, odds or pull rates.
- Not written: release-date or "card list" posts for sets that already have a page owning the query (`/releases`,
  `/preorders/<set>`, `/sets/<set>`): two of our own pages on one query cap both.
- Crawl paths: the newest six guides are plain server-rendered links on every region home and on the landing page
  (`LatestGuides`), and the guides index lists newest first. The landing page grows by that one section; the rest of
  its 2026-10-25 "short page" rule stands.

## 2026-11-03 — DexCompare's logo is a ball again (owner: "bring back the Pokéball")

The owner missed the Pokéball-style mark the site launched with: it said "Pokémon" at a glance in the tab, in
Google's results and in the header. The 2026-11-01 booster pack (#84) is replaced by a red-and-white ball.

- It is ours, not the official ball: the band is tilted (−14°), the button holds the brand's yellow price spark,
  and the colours are DexCompare's red and ink. Don't straighten the band or draw a plain button.
- One source: `apps/dexcompare-sealed/src/lib/logo-mark.ts`. The header/footer/phone-menu mark, `icon.svg`,
  `public/logo.svg` and both share-image renderers draw from it; `favicon.ico` (16/32/48), `apple-icon.png` (180,
  on white) and `public/logo.png` (512, the Organization/publisher logo Google reads) are rendered from it. The
  new `manifest.ts` lists them. `tests/logo.test.ts` fails if a copy drifts. No ids, gradients or clip paths, so a
  copy inside the hidden phone menu still draws.

## 2026-11-03 — The quick view shows the product's own link

**Why.** Owner: "quickview popup should have a link change as well for all sites, instead of using the same link". The
pop-up kept the list page's URL, so a copied or bookmarked link lost the product, and Back left the page instead of
closing the pop-up.

**What.** Opening a quick view pushes the product page's own existing URL (/<region>/p/<slug>) with `history.pushState`
(`src/lib/quick-view-url.ts`, the same file on every site). Back closes it and restores the list's URL, Forward reopens it,
closing it (×, Escape, the backdrop) steps back, so the history never fills with pop-ups. "See price history and details"
only hides the pop-up and navigates to the URL already shown, which Next turns into a replace: Back from the product page
goes to the list. The entry copies Next's own history state (`__NA` and the router tree), so the app router passes the
push through and the page under the pop-up never re-renders.

**SEO.** No new URL exists: the link is the canonical product page, which a reload, a share or a crawler gets in full
server HTML. Never a `?view=` or `#` variant (duplicate URLs, extra CDN copies). Pinned by `tests/quick-view-url.test.ts`.

## 2026-11-03 — DexCompare SEO audit: alt text on every photo; schema and landing already in place

The owner's 2026-11-03 SEO audit asked DexCompare for FAQPage and Product schema, alt text and a fuller homepage.

- Every product, set-logo, eBay, guide-thumbnail, family and embed photo now carries the product, set or listing
  name as its alt. `apps/dexcompare-sealed/tests/seo-audit.test.ts` fails on an `<img>` with `alt=""` outside the
  share images and the quick view.
- Already in place, not rebuilt: Product + AggregateOffer and BreadcrumbList on product pages, FAQPage on `/about`
  and every guide, ItemList on set, type and deal pages, hreflang on region pages.
- The landing page stays short (owner's rule of 2026-11-03, `tests/shell.test.ts`: hero, fair paragraph, newest
  guides, no FAQPage); its FAQ lives on `/about`, and the region homes carry "How DexCompare works".
- The family block's heading is "Deals on other card games", as on MTG Compare: the Black Friday copy test bans
  "on sale" and was failing on `main`.

## DexCompare: Rate us and "What people say", run by RiftCompare (2026-11-03)

The owner wanted RiftCompare's rating pop-up on every site, each site's reviews public, and every written review approved in
RiftCompare's admin; star ratings count at once. DexCompare stores nothing: the corner card
(`apps/dexcompare-sealed/src/components/site-reviews/RateCard.tsx`, in the root layout) posts cross-origin to
`https://riftcompare.com/api/site-reviews`, and the region home's "What people say" reads the score and approved reviews from
`https://riftcompare.com/api/site-reviews/dex` in the browser (public JSON, CDN six hours): no function, no data read. The card
copies RiftCompare's corner card, not its rating drive: never on arrival, after 4 pages and 3 minutes or on return from a store
tab, at most three times 14 days apart, always closable; "Rate us" in the footer opens it. No email asked for, never review
markup. RiftCompare's DECISIONS.md, "Every site's reviews, approved in one queue".

## 2026-11-03 — DexCompare: eBay and TCGplayer rails beside the page, and the mini pair in every quick view

The owner wanted more of the image ads on DexCompare: first "a very small eBay sealed ad" on the home page, then, seeing the
empty space either side of the content on a wide screen, "the left side could be eBay and the right side TCGplayer … only if
you can fit it. If you can't fit it, then don't use the ads", plus "a tiny visual" with every quick view: one side-scrollable
TCGplayer row and one eBay row. Amazon for sealed product stays where it already was: the third pinned row of every product
page (`dexcompare-22` in Australia), never in the pop-up (Associates Operating Agreement, 2026-11-02 entry).

- **Side rails** (`apps/dexcompare-sealed/src/components/SideAds.tsx`, mounted by the region layout): real sealed eBay listings
  stacked down the far left (`listings-side`), the newest sets' TCGplayer products down the far right (`tcgplayer-strip-side`),
  fixed outside the 1480px shell under the sticky header. They exist only in the browser and only from 1864px wide
  (shell + two 160px rails with gutters): nothing in the server HTML, so crawlers, laptops, tablets and phones are unchanged and
  the layout never shifts. As many tiles as the window's height fits, never a clipped one; too short for one tile, no rail. The
  eBay rail reuses the strips' `useListings` (one `/api/ebay/<region>?c=sealed` request, shared with the home strip); the
  TCGplayer tiles are the pre-footer strip's props. Labelled Ad, every link rel sponsored. Not a pop-up: nothing moves or covers
  content, so the pop-up policy (TCGEmpire #293) is untouched.
- **Quick view**: the product page's own `MiniSealedAds` pair (56px tiles: the product's eBay listings, the set's TCGplayer
  products) above the price rows, under `listings-quickview-mini` / `tcgplayer-strip-quickview`. `/api/quick` now returns the
  tagged TCGplayer tiles and the eBay context; a response the CDN kept from before falls back to the eBay search row.
- The home page's existing sealed strip, chase strip and TCGplayer strip stay as they were.

## 2026-11-03 — DexCompare: new Pokémon sets find themselves (TCGplayer's catalogue)

The owner (2026-11-03): "We need a fresh pipeline of new products for all our sites, that's where our demand is. For
example the Pokemon preorder." DexCompare's pre-order pages, Coming soon block and set pages already followed
`lib/sets.ts`, but that list was typed by hand, and until a set was added every store pre-order naming it was refused.
Same fix as MTG Compare's (Specifxx/mtgcompare #66), with TCGplayer as the source because Pokémon has no Scryfall.

**What.** The sealed import first runs `apps/dexcompare-sealed/scripts/discover-sets.ts`: TCGCSV's Pokémon group list
(TCGplayer's catalogue as public JSON) and, for each candidate, its product list. The result is
`apps/dexcompare-sealed/data/sets/discovered.json`, committed with the data snapshot and merged into `SETS`.

- A group is taken when it is due within 180 days (or out within 60), is not a promo, gallery, vault, deck, league or
  event group, and TCGplayer itself lists an Elite Trainer Box or booster product in it.
- `noBoosterBox` unless TCGplayer lists a Booster Box or Display: a store's "booster box" of a set that never had one
  is a store-made lot, so it is refused until TCGplayer shows the real one.
- Name and street date are TCGplayer's (`publishedOn`); code from its abbreviation (ME08 → me8); series from that
  prefix, else the newest hand-written set's. The slug is fixed when first seen (a live URL).
- TCGplayer re-stamps old groups' dates (POP Series read "2026-11-02"), so only group ids above the newest
  year-old known set's are read: ids only grow.
- Refused and listed in the job summary: a name under four letters, and a name inside a known set's name.
- TCGplayer opens a set's group only weeks before release (2026-11-03: Delta Reign yes, Flowing Fists, Feb 2027,
  not yet), so a set announced earlier is still added by hand for its early pre-order page; discovery is the safety net.
- A hand-written entry with the same code or slug always wins. Never fails the import.
  `apps/dexcompare-sealed/tests/set-discovery.test.ts`.
## 2026-11-03: DexCompare gets a Creators page and a homepage bubble, like RiftCompare's

Owner: "having the creators page for all of these sites as well is really, really good. Like just a bubble and then a
really nice formatted creators page, just like how RiftCompare does it." Word of mouth from creators and visitors is the
sites' main growth channel, so every site gets one.

`/creators` (`apps/dexcompare-sealed/src/app/(site)/creators`) is RiftCompare's page in DexCompare's theme, without the
parts that need a database: the list is the static array in `src/content/creators.ts` (empty until the first creator
agrees; the grid shows "Your channel here" spots, never an invented creator), applying is a pre-filled email to
`CONTACT_EMAIL`, and there are no creator codes. "Buy them a pack" is the creator's own Ko-fi, Patreon or tip page: the
site never handles the money. `CreatorsCornerBadge` is the bubble in the landing hero and every region home (top-right
from sm, a centred pill on a phone); the sidebar's "More", the footer and the static sitemap link the page. Prerendered
like /about: no data or request read. Not called "partners" anywhere: that word means the affiliate links.

## 2026-11-03 — DexCompare: the daily Price Duel, on sealed prices

The card sites' share loop (Gundam, Lorcana, YGO, Cyberpunk, OP: `/daily`, a Wordle-shaped "which is worth more?") comes to
sealed. `/<region>/daily` (`src/lib/daily.ts`, `daily-data.ts`, `components/DailyGame.tsx`): ten pairs of in-stock products a day,
the one that costs more at the region's cheapest in-stock store price wins, an emoji grid and a streak to paste anywhere
(`utm_medium=daily`; Vercel events `daily_done { score }` and `share { kind: "daily" }`). Why: price comparisons are not shared,
scores are; the growth report of 3 Nov counted 14 share taps and 0 visits in a week.

- Per region, not global: the answer is the region's own price, in its own currency, from the browse index the region page already
  reads (one `marketProducts` read, CDN-cached a day with a week of puzzles inside; the client picks today's at midnight UTC).
- A product is picked by a hash of (day, slug), so an import that adds or drops products keeps almost every pair; a pair is only
  made from prices 1.25 to 8 times apart so a day's moves don't flip an answer; nothing under 5 units (packs, sleeves) or over
  2,000 (cases) plays; a sold-out or TCGplayer-only row never does. Puzzle #1 is 2026-11-03; never move the epoch.
- Linked from the sidebar's "More", the footer and the sitemap. `tests/daily.test.ts`.

## 2026-11-04 — DexCompare: big-store gap, 7 stores from the per-region research

The owner asked for every big store captured with no gaps, on every site. Research per region named 23 Pokémon sealed
candidates not in `apps/dexcompare-sealed/src/data/stores.json`; a runner probe (`scripts/probe-stores.ts`) read each
the way the import does, and seven read sealed Pokémon in their region's currency: **Eclipse Games** (AU: 167 sealed, 48
in stock), **Hobbyco** (AU: 177 sealed), **Mind Games** (AU, the national chain, WooCommerce: 19 sealed), **Card Chasers**
(CA: 81 sealed, 78 in stock), **Magic Traders** (EU: 323 sealed, 83 in stock), **Game Roost** (NZ), **Gaming Otaku**
(SG, WooCommerce: 36 sealed, 31 in stock). Read but too thin to list (one to three products): Cura Cards, OBO Collectibles,
Card Giants; no Pokémon sealed at all: Games Paradise, Jenes, Gumnut, Eclipse TCG (Japanese only), Toyworld NZ (toys),
Capybara, Card Arena, Games Haven, Jeux Kingdom, Leisure Games, Team Board Game; ILAN TCG and Madatsu state no currency.
Not addable, and why (the same list every card site hit): the biggest US and UK names run platforms with no public feed or a robots.txt that forbids reading — BigCommerce (Star City Games, Game Nerdz, Game Goblins, ToyWiz, Magic Madhouse), CrystalCommerce stores whose robots.txt disallows everything (Three Kings Loot, Carta Magica, Gamekeeper, The Connection, Card Titan, Collector's Cache, Nerd Rage, Pastimes), bot walls that answer 403 or a Cloudflare challenge (Chaos Cards, Big Orbit, Wayland, Firestorm, Mighty Ape AU and NZ, Gamesmen, EB Games, MTG Mate, Imaginaire, Le Valet, Bazaar of Magic, FantasyWelt, Keepseven, Nedgame, Poromagia, Dave & Adam's, Pro-Play, Pokémon Center, Red Hobby) and custom storefronts (Card Kingdom, CoolStuffInc, ABUGames, CoreTCG, Ideal808, Noble Knight, Miniature Market, Play-in, Parkage, Agora Hobby, Hobby Master NZ). A bot wall is never worked around. A BigCommerce reader would unlock the most (Star City Games, Miniature Market, Game Nerdz, Magic Madhouse, Game Goblins) and is the next adapter worth writing.

## 2026-11-04 — DexCompare: stores without a feed, BigCommerce and Shopware read from their category pages

The big-store gap report named BigCommerce as the one platform worth an adapter. `apps/dexcompare-sealed/src/lib/storefront-html.ts`
(the same file as MTG Compare's, ported from OP Compare's `lib/bigcommerce.ts`) reads a BigCommerce Stencil category page
(`/<path>/?limit=100&page=N`: one `<article class="card">` per product with its title, price and "Add to Cart" / "Out of stock" button)
and, since Miniature Market turned out to run Shopware 6 rather than Magento, a Shopware listing (`<div class="card product-box">`,
paged with `?p=N`, a `btn-buy` button or a stock-notify form). The importer (`readHtmlStore`) and `scripts/probe-stores.ts`
(`platform: "bigcommerce" | "shopware"`, `collections` as category paths) put such a store through the same `identify()`, currency,
floor, outlier and staleness rules as a Shopify or WooCommerce read. A first page with no product grid is a failed read, never an
empty category, so a theme that draws its grid in the browser can never empty a store's rows. The pages state a currency only
sometimes ("699.95$ AUD", JSON-LD); a page that states another currency is refused, one that states none is taken on the registry's
word, which the probe says in its output.

Probed from a runner the same day (bot User-Agent, robots.txt honoured): **Miniature Market** (US, Shopware, 90 Pokémon sealed) and
**Grand J Games** (AU, BigCommerce: its general Pokémon category, 20 sealed products in the probe's first three pages, plus its
pre-order category) read and were added. Game Goblins (US, BigCommerce) reads but lists one Pokémon product: not added. Magic
Madhouse (UK) serves a bot challenge on every page but its sitemap: out, never worked around. Star City Games, ToyWiz and Game Nerdz
are BigCommerce stores whose grids are drawn by JavaScript (no product in the HTML): not readable this way, and not worth a headless
browser. Their homepages and category pages were fetched once each for this check and nothing else.

## 2026-11-04 — DexCompare: HBT Collectables is removed and banned: they asked not to be linked

HBT Collectables (hbtcollectables.com, AU) answered the store outreach email by sending it to their lawyers as
"unauthorised linking" under their site's terms. The owner's call: take them off every site, apologise, send them
no more visitors. In `apps/dexcompare-sealed` the store leaves `stores.json` and the shipping table, its cached
offers and store stats leave `data/public/`, and it joins `BLOCKED_STORES` (`src/lib/blocked-stores.ts`), which
also drops any row of theirs from an older export at read time and keeps a probe or registry sweep from adding
them back. Both hosts are on RiftCompare's `data/store-vetting/banned.json`. Not a judgement on the store: it
does not want the traffic, so we don't send it. The change rides the next data release.

## 2026-11-04 — List your store: stores come to us

The owner stopped cold email outreach ("not really doing anything") and set the aim: be popular enough that stores
ask us, and encourage the ones that do. Every Compare Empire site now has `/list-your-store` (shared
`ListYourStore.tsx` + the `ListStore` form in `ReportForms.tsx`), linked from the footer, `/contact` and the stores
page: what a store gets (free, no contract, never pays to rank), what we need (a readable shop, own currency,
established), and what happens next (checked within a few days, reply through the store's own contact details).
The request is filed as a `suggest-store` report with `issue: "owner"`; RiftCompare's daily reports triage puts
those first and asks for a reply within two days. No email is asked for (the reports branch is public); no pop-up,
no cold email. RiftCompare and OP Compare keep their `/stores/suggest` page (now the owner pitch) and redirect
`/list-your-store` to it.
## 2026-11-05 — DexCompare: Pickup-only listings are left out, never shown with a shipping price

Ported from MTG Compare (its DECISIONS.md, same date), after a visitor reported a pre-order there shown with the store's measured
postage while the store's page says it is collected in store. The feed reader now carries Shopify's `requires_shipping` per variant
(a variant the store never posts is never the price; the posted one is, even when dearer), and a product whose title, tags or
description say pickup only, in-store only, collection only, no shipping, cannot be shipped or "this item does not ship"
(`src/lib/pickup-only.ts`, Shopify and WooCommerce) is left out of the store's rows altogether. Left out, not labelled: a listing the
store will not post is not a price a visitor elsewhere can pay, and the measured postage does not apply to it. "Pickup available" and
shipping policy ("cannot be shipped to PO boxes", "we do not ship internationally") are not refusals; a rule here may only refuse more,
never loosen, and every wording is in `tests/pickup-only.test.ts`.

## 2026-11-06 — DexCompare: side rails on every regular screen, scrolling through ten popular products

**Decision (owner: "I do not see those ads on the left and right side of the screen … it should appear on regular 16:9
screens … 16:10 even … scrollable … up to 10 products … popular products"):** the side rails now show from 1280px wide,
not 1864px. Below 1864px the shell gives up 160px a side for them (`globals.css`: `.max-w-shell` and `xl:max-w-shell` are
`min(1480px, 100vw - 320px)` from 1280px), so a 1280, 1366, 1440, 1536, 1600 or 1680px window gets a 136px rail on each
side, 12px from the window and from the page; from 1864px the shell is its full 1480px and the rails sit just outside it as
before. Each rail runs from under the header to the window's foot and its list scrolls through up to ten tiles, popular
first, instead of as many as the height fitted (at most six). A window too short for one whole tile shows none.

**Still true:** browser-only (mounted after a matchMedia check, nothing in the server HTML, so no SEO change), fixed (CLS
0; the shell rule is CSS, identical in the server HTML, so nothing moves when the rails mount), labelled Ad, rel
sponsored under their own placements, never a store, never Amazon.

**Cost:** the content column is narrower between 1280 and 1864px (960px at 1280). Pages already lay out at those
widths (a 1024px laptop gets the same), so nothing breaks; revisit if clicks per visit fall on laptops.

DexCompare's eBay rail tops the sealed feed up from the booster box and Elite Trainer Box feeds (each stores at most eight
rows), no listing twice; the TCGplayer rail already had ten (`tcgplayerTiles`).

**Addendum (owner, 2026-11-06: "the home page must have this as well"):** the home page gets the same rails, in the
visitor's suggested or picked region (`SoftSideAds`, the way its header and sidebar follow the visitor).

## 2026-11-06 — The phone dock: the side rails' ads on screens too narrow for them

Owner: "how can we have those [eBay and TCGplayer side rail ads] on mobile phone … like I have a Z Fold 7 … but also iPhones.
How do we get those ads to show on phones in the best way that doesn't interrupt user experience, but will also potentially
get a couple of clicks."

**Pattern:** below the rails' width, one bar along the foot of the screen (`AdDock.tsx`, fed by the rails' own tiles in
`SideAds.tsx`), the phone buy bar's size and rules: 64px plus the safe area, slides on transform only (CLS 0), never on the
first screen (only after 60% of a screen is scrolled), hidden while any other ad unit, the footer, a dialog, the menu or the
keyboard is in view, never on a page with the buy bar (product pages keep their own units), ✕ for the visit. On a phone it
shows one tile at a time with a View button, eBay and TCGplayer taking turns: the next tile peeks at the edge and swipes, and
each time the dock comes back it shows the next one (nothing animates on its own). From 640px (tablets) both sides at once.
Nothing is in the server HTML and nothing is requested until the visitor scrolls a third of a screen: no SEO change.
Placements `listings-dock` / `tcgplayer-strip-dock` (or the site's equivalents) so its clicks can be read on their own.

**Why this pattern (viewport simulation, Playwright, a local build):** Galaxy Z Fold cover screen (411×960, ~21:9), iPhone SE,
iPhone 16 (393×852), iPhone 16 Pro Max (440×956), iPad (820×1180); home, browse, a guide and a product page, stopping every
half screen. Without the dock an ad unit was in view at 8–20% of stops; with it 75–90% on the home page and guides, ~70% on
browse, 0% on product pages (by design). Never two units in a phone screen because of the dock, layout shift unchanged, the
bar is 7% of the Fold cover screen and 10% of an iPhone SE (Better Ads' "large sticky ad" line is 30%). Rejected: an extra
in-flow strip (the pages already have one unit per screen at most and in-flow ads are what the visitor already scrolls past),
a corner chip that opens a sheet (an overlay, and a tap before any product shows), a ticker under the header (covers the top
of the page, where searchers land). Split halves (eBay | TCGplayer) were tried on phones first: at 375px each title was cut to
a word, so phones show one at a time.

**Measure:** the dock's placements against the strips' in the ~11-10 / ~11-17 checks. If pages per visit drop on phones,
raise DOCK_ARM or drop the dock from that site first.

## 2026-11-13: urgent release

Owner asked for every site to be released now: the unpriced-Amazon fix, Fetch as an ordinary store row and the blue TCGplayer button had been merged without a deploy marker. One build, via this commit's subject.

## 2026-11-13: the side rails are off; the ads are the strips inside the page

Owner: visitors looked down, the side banners "don't look as good" and spoil the site's look, so the eBay and TCGplayer (or Amazon) rails come off every site and the page column gets the side space back. The ads that stay are the horizontal strips inside the page and, on small screens, the phone dock (after a scroll, never on a product page). The rail code stays behind one constant (`SIDE_RAILS = false` in the rail component, or `SITE.sideRails` on MotorCompare): nothing is rendered or fetched while it is false, and the CSS that narrowed the column for them is gone. Measured before the change (Vercel Web Analytics, unique visitors, Oct 30 to Nov 5 against Nov 6 to Nov 12, the rails having shipped Nov 6): DexCompare 4,200 to 4,972 with bounce 57% to 43%; RiftCompare 3,399 to 3,179 (its fall was Oct 29, a week before the rails); OP Compare 1,123 to 1,016. The measure to watch next is clicks per placement for the strips, not visitors. Never re-add rails, a floating banner or a gutter ad without the owner.

## 2026-11-16: urgent release of the "Also on Amazon" line

Amazon clicks were about 0 a day since 13 Nov. The owner approved one urgent production build (subject carries the urgent marker) so the unpriced matched line goes live now instead of waiting for the next daily release. One build, no previews.

## 2026-11-17: Quick view always shows the store's name; "Add to cart" is smaller (owner: "you can't even see the store name"; "add to cart seems too big")

From sm up the price row's badges wrap under the name instead of squeezing it (`.or-top` wraps, `.or-name` keeps 4.5rem), and the eBay row uses the same classes (it had its own copy, which let "eBay" and "TCGplayer" shrink to nothing beside the Ad / Best price / Marketplace badges). The cart button is 36px tall at 12px text with a thinner border (`.ce-cart-add.has-label`). Layout and sizing only: no wording, paid-row order or A/B arm changed.

## 2026-11-18: llms.txt points AI agents at the free price file

`/prices.json` already existed, but nothing an agent reads said so. `llms.txt` now has a "Free price data and citing" block: the file, that it is free and open to every origin, the date to quote and a suggested credit line. No new route, no spend.
## 2026-11-18: Feedback asks: "Was this page useful?" in the footer, a /feedback page, counted by the daily triage (owner)

The owner: "We need more feedback so can we find a way to get more". One RiftCompare visitor's note (sort the movers by %
gain or loss) became a feature the same day, but across the network three weeks brought about 58 star ratings and fewer than
ten written notes. Rift's own record also holds "too many popups asking for my opinion", so every ask here is inline.

- `components/FeedbackAsk.tsx` (the same file on every site): one line at the top of the footer, "Was this page useful?
  Yes / No". The tap is sent at once (a vote alone counts); only then does an optional "What would make it better?" box
  open. Never a pop-up, nothing fixed or floating, hidden for the rest of the visit on a page already answered, and in no
  quick view (the Dex / MTG quick-view A/B, 20 Nov to 3 Dec, is untouched).
- `/feedback`: the full form (an idea, something wrong, something missing) and "You asked, we built it", the changes
  visitors' notes have led to; add a line there when a note leads to a change. noindex, linked from the footer and the menu.
- Both post to `/api/report` as kind `feedback` (`lib/reports-github.ts`). A note is an inbox file like any report; a bare
  vote is `votes/<site>/<day>/<time>-up|down-<rand>.json`, counted from its file name by RiftCompare's daily *Reports
  triage*, which now prints a 7-day feedback table per site and flags every note for a look. No email address is asked
  for or kept: the thanks shows the site's inbox for anyone who wants a reply.

## 2026-11-18: TCGplayer's barcode on the sealed product page (DexCompare)

Owner: "any unique identifiers … we should capture … as these are easy SEO results". Search Console (RiftCompare maintenance task
`gsc-identifiers`, 90 days to 15 Nov): KaeYoung's every Google click came from a typed barcode; ScentCompare and Gundam kits show the same.
TCGplayer's catalogue (TCGCSV `extendedData` "UPC") carries a barcode for about half of sealed Pokémon product (485 of 1,024 in
RiftCompare's Pokémon section). `scripts/tcg-barcodes.ts` (a never-failing step before the sealed import) writes
`data/barcodes/tcgplayer.json` (TCGplayer id -> barcode; check digit verified, a code on two or more products dropped, `src/lib/gtin.ts`);
the product page joins it through its TCGplayer offer's URL (`src/lib/barcodes.ts`) and shows "Barcode (UPC/EAN)" and "TCGplayer ID" in
Quick facts, and the Product markup carries `gtin12`/`gtin13` and `productID`. Never from a store title. The quick view and the browse
index (RiftCompare reads its tuple, INDEX_VERSION 1) are unchanged.

## 2026-11-18: the amber of the Amazon button is not Amazon's own orange

The first cut used #FFA41C, which is Amazon's brand orange. Amazon's Associates agreement bars styling that could pass for Amazon, so the button is now a distinct, calmer amber (#F5A524, hover #DC8A0B, border #B7791F, dark text #111): still clearly different from the site's normal buy button, not Amazon's colour.

## DexCompare: ads below content, cross-site blocks off, shorter footer, who runs it (2026-11-19)

Owner, 2026-11-19 (core-update quality pass): "all the ads that can negatively impact our indexing let's remove and have
more strategically placed ads". The two banners no longer open any page: the `[region]` layout draws `LayoutInlineAds`
after the page, the region home places them under the in-stock shelf, product and set pages place them last, and the
landing page after Popular pages. `CompareOtherTcgs` and `FamilyCluster` are off (`CROSS_SITE_BLOCKS`): the one family
link is the footer's `/our-sites`. The footer's DexCompare column is 8 links (was 15) and Explore 8 (was 17, seasonal
pages included). The about page says who runs it (Bill and George), how AI tools are used, and what the group costs
(about A$790 a month, our books, 30 days to 15 Nov 2026). Kept: the phone dock (after a scroll, dismissible) and the
return nudge 50/50 test, which reads 25 Nov and shows only after a visitor comes back from a store.

## 2026-11-19 — DexCompare: a collector-first Premium page, Collection in the phone bar

Owner, 2026-11-19: Premium "very easy to get", with a trial and a page as attractive as RiftCompare's, freemium, never paywalling the
cheapest price; and "replace the menu with My Collection" on the bottom nav. The same page as MTG Compare's (mtgcompare DECISIONS,
2026-11-19) with Dex's facts: a hero with the 14-day trial, six tiles of what ships (collection history and export, 200 alerts, watch
list, no banner ads, one account; deals and price moves marked free), a Free and Premium table and an FAQ. The bottom nav's Menu tab is
now Collection (/collection); the header keeps its menu button on phones. Pokémon single cards (and so cards in the collection) still
wait for the 25 Nov indexing check. No eBay calls.


## 2026-11-21: A Cyber Weekend sign-up under the real drops (owned audience)

The Black Friday and Cyber Monday pages carry one sign-up directly under the real-drops block: the weekly drops email (KeepUpStrip,
placement `black-friday`, email only because the Discord box sits lower on the page) on the sister-alert sites, a free-account
prompt on the account sites. The weekly email has its own Black Friday (27 Nov) and Cyber Monday (30 Nov) editions on RiftCompare's
service (TCGEmpire DECISIONS, same day), so a sign-up before 26 Nov gets the Black Friday one. Inline, never a pop-up; real drops only.


## 2026-11-24: Display ads: a guides-only test (DexCompare)

The owner asked to reconsider display ads (24 Nov; report: /mnt/project-files/strategy/display-ads-2026-11-24.html). In 30 days Dex
earned about A$21 per 1,000 page views from affiliate links, against an estimated A$2 to 4 from AdSense, so an ad on a product page
loses money once it costs more than about 14% of buy clicks. Guides are where people read rather than buy, so the test is there only.
One AdSense unit in a guide (the slot the guides already had), for half of visitors (`GuideAd.tsx`, coin in localStorage `dx_gad`),
nothing for the other half, never for a member, never before 2 Dec 2026 (the A/B freeze), and Google's script is added by the unit
itself, so no other page loads it. Off until `NEXT_PUBLIC_ADSENSE_SLOT_GUIDE` holds the unit's id, which also waits for AdSense to
approve dexcompare.app; unsetting it is the kill switch. Events `gad_seen` and `gad_buy` (with `arm`), once a visit. Keep it only if
ad money per 1,000 guide views is more than the buy clicks it costs (buy clickers lost × about A$0.09 a buy click) and guide pages
do not get slower. Read after 21 days or 300 buy clickers an arm.


## 2026-11-26: Amazon's allowance moves toward DexCompare, spent where visitors click

The owner (25 Nov): Amazon prices on DexCompare are "off", and Dex earns the most, so its share of the network's Amazon Creators API
allowance should be revisited. On the live site, only 3 of the 26 most-visited US product pages showed an Amazon price: 13 had no ASIN
at all (Delta Reign's whole launch, Prismatic Evolutions and Destined Rivals ETBs) and 10 had an ASIN but no price that passed the
checks. The budget was not the limit (the US search spent 3 calls that day): a miss waited 30 days before a retry, so a product Amazon
listed after its first search, like a new set, never got one, and both scripts ranked products by store count, not by what visitors click.

- Order: both Amazon scripts go most-clicked first (data/demand.json, 28 days), then store count (`scripts/amazon-shared.ts`).
- Retries: a miss is searched again after 3 days when the product had 5 or more clicks in 28 days, else after 14 (was 30 for all).
  A miss is searched a second time with Amazon's own title form ("Pokemon TCG: ...") before it is recorded. The classifier still
  decides: a wrong merge stays worse than a missing price.
- Budget (code defaults; env vars can only lower them): searchItems US 800 a day (was 300), other regions 300; getItems at build US
  100 calls (1,000 ASINs, was 30), other regions 50. Dex's US total goes from 330 to 900 a day; the network's US total from about 3,600
  to about 4,200 of Amazon's 8,640 (first 30 days, to about 8 Dec). The 60%-160% price band is unchanged; the build log now says how
  many ASINs were dropped and why (not returned, no new in-stock listing, under 60%, over 160%) so the next change can be measured.
- If Amazon's revenue-based limit bites after 8 Dec, cut MTG, Wargame and Compare Empire first, then KaeYoung and ScentCompare's
  search, and DexCompare last (ops/amazon-rate-limits.md).

## 2026-11-27 — DexCompare: Amazon's own Black Friday saving on the Amazon row

Owner (Black Friday): Amazon runs Black Friday Week through Cyber Monday and an Associates click pays on the whole basket
bought within 24 hours, so a reason to click the Amazon row is worth more this week. Amazon's deals page and category
searches stay out (2026-11-02: every Amazon link goes to one specific product).

- The build's getItems also asks for `offersV2.listings.dealDetails`; if Amazon refuses it on the first batch, the run
  retries without it, so prices never depend on it. `price.savings` already came with the price resource.
- `amazonSaving` (`lib/amazon-creators.ts`, the same as ScentCompare's and KaeYoung's) keeps Amazon's stated percentage
  when it is 5 to 80, in the store's currency and measured against a price Amazon recently charged (was-price or typical
  price, never a list price) or part of a live deal; and a deal badge only for a deal open to everyone (a Prime-only deal
  drops the percentage too), started and not ended, plain words of 40 characters or fewer. The deal's end time rides
  along and the browser hides both when it passes. The build drops the deal resource only when Amazon's error names it.
- Shown only inside `AmazonPrice` on the product page's pinned Amazon row, so it goes with the price after 24 hours. Never a
  deal list, a sort, the best price, an alert, history or the quick view.

## 2026-12-01: DexCompare drops the horizontal banner pair; the side columns carry the ads (owner)

Owner: the A/B tests show extra ads are not winning (ad look A vs B and the eBay pop-up vs none both tied), so cut the stacking
on the heavy-ad sites, and "get rid of the horizontal ones since the vertical ones are all we need". `components/InlineAds.tsx` no
longer draws the TCGplayer + eBay pair: from 1440px (where `GutterAds` shows its eBay column left and TCGplayer column right) it is
hidden; below that, phones and narrow windows keep ONE compact TCGplayer banner (the 20 Nov read had TCGplayer's inline strip earning,
290 clickers in 28 days; the slide-in and top pair were already gone). It also stops the banner's eBay listings request. The pop-up
(once a visit, never while typing, TCGplayer only), the sale bar and the Christmas card are unchanged, and ad-free gating is untouched.

## 2026-12-01: The sale bar's paid link is its button

Owner (1 Dec): "make the see the deals underlined and the ad the actual button for all sites". The partner link (eBay Daily Deals or
TCGplayer's standing offer) is the yellow pill with its "Ad" label inside; our own deals page is an underlined link. Released urgently on the
owner's go (decision card, 1 Dec 07:36 UTC).

## 2026-12-03: Giveaway rounds, winners spotlight and next giveaway (Dex)

Owner (2026-12-03): winners get a spotlight, the next giveaway starts as soon as this one closes, and the rules say what happens
if a winner does not reply. RiftCompare holds the entries, the draw, the claim form and the automatic redraws (TCGEmpire PR "Giveaway
winners spotlight..."); this site keeps a copy of the rounds (`GIVEAWAY`, `GIVEAWAY_NEXT`, `currentGiveaway` in `lib/giveaway.ts`) that must match
RiftCompare's `GIVEAWAYS` entries. The next round opens 15 Dec 2026 00:00 Sydney, closes 14 Feb 2027 23:59, drawn 15 Feb. `/giveaway` is now
`force-dynamic` with a six-hour CDN header (`next.config.js`) so it rolls over and shows the winner (read from RiftCompare's
`/api/giveaway/winners`, chosen name only) without a deploy. Never show an address, email or real name there.

Revision, same day (owner, 2026-12-03): Dex Compare's next-round prize is the Charizard ex 215/197 (Obsidian Flames, TCGplayer 509963, about US$16).

## 2026-12-03: The Premium trial copy is gone (owner)

Owner, 3 Dec: the Premium card trial converted badly and the free week / 3-day pass already give a taste, so it is off network-wide. RiftCompare's checkout (which this site's Premium panel opens) now charges the plan at once (TCGEmpire, `PREMIUM_TRIAL_DAYS` = 0), so every "14 days free", "Start free trial" and "not charged until day 15" line here is replaced by plain Premium copy (US$4.99 a month or US$39.99 a year, cancel any time). Trials already running are unchanged. Merge with the TCGEmpire change so the copy and the checkout agree.

## 2026-12-03: A UAE region on Dex, as a test (owner)

Owner, 3 Dec, after the UAE/Gulf assessment (/mnt/project-files/gulf-expansion/uae-gulf-assessment-2026-12-03.html): add the `ae` region (AED, `en-AE`,
sitemap id 8, `Asia/Dubai` and country AE suggest it) to DexCompare "just to test it out", and spend no eBay quota on it. It copies how Singapore is wired:
the eBay row and strip reuse the US feed and EPN site (eBay has no UAE site), read from listings already fetched, so there are zero new Browse calls, and the
copy says delivery to the UAE is not shown. First store: Colorland Toys (Shopify, AED). Madkicks (UAE, KSA, Kuwait, Qatar pages) and PokéMENA were looked at and not
added: Madkicks' products.json was not readable and PokéMENA is mostly Japanese singles the matcher refuses. No UAE shipping has been measured (`AE` is not in
`PROBE_MARKETS`), and no store here has a confirmed affiliate programme (Amazon.ae pays 4% on toys; Noon's rate is unverified). A region with no priced pre-order
stores is left off pre-order links, which is why those tests skip `ae`. Measure by Search Console clicks from AE after four weeks; the 3 Dec baseline was 3 Rift clicks.

Same day, thin-page rule: a region is indexable only once two or more stores are read in its market (`regionIndexed`, `lib/index-tiers.ts`). Below that, every
page under it is `noindex,follow` (region layout), it leaves the sitemap and the hreflang sets, and the landing page stops advertising it. The UAE has one store
today (Colorland), so it is a quiet test until a second store is added; the product, guide and tool pages were already noindex outside `INDEXED_DETAIL_REGIONS`.

## 2026-12-07: Three Dex guides from this week's demand (trend guide batch)

Owner, 7 Dec: traffic is falling partly because we stopped publishing; write guides on what is hot now and get them indexed. Picked from
`data/demand.json` (7-day buy clicks), not from opinion: the two 30th Celebration Ultra-Premium Collections lead the site and had no
page answering "Day or Night, and where is it cheaper", so `30th-celebration-ultra-premium-collection-day-vs-night` compares the two
live listings; what the boxes hold is ICv2's report of the publisher's announcement (29 packs + 1 Classic Collection pack, the promos
and accessories), linked on the page. "Style may vary", pairs and cases are left out of the comparison. Chaos Rising and Perfect Order
boxes are still among the most-clicked and only had a chase-card guide each, so each gets the shared box-price shape
(`set-booster-box-price.tsx`); Perfect Order is set beside Phantasmal Flames because Ascended Heroes, the set before it, has no booster box.
No pull rates, values or forecasts, as every Dex guide.

## 2026-12-09 — Workflow files are checked before they merge

Bill saw "DexCompare import failed twice in a row". The cause: #523 merged `dexcompare-ebay-import.yml` with a duplicate `env`
key, so GitHub could not read the file and both push runs failed with no job (08:50 and 08:54 UTC); #524 fixed the file. No
scheduled eBay run fired again that day (GitHub starts them 8-12 h late), so at 21:17 the freshness check found eBay rows 16 h
old, went red and started the import itself; that run spent 720 calls on the 4,800 cap with no eBay error and published live
at 21:21. The sealed import never failed. To stop a bad workflow file merging again, `check-workflows.yml` runs
`scripts/check-workflows.py` (every workflow must be valid YAML with no repeated key and a `jobs:` block) on any PR or push
that touches `.github/workflows/`.

## 2026-12-16: DexCompare giveaway: one-tap "watch one price" after entering

Owner, 16 Dec: "work iteratively to improve the website until we are at 95% weekly usage". Of 113 December Dex entrants only 2 held a
watch and about 7% used a site the week after; accounts with a watch come back about three times as often. The entered giveaway panel
now shows three of the visitor's region's most popular in-stock boxes (`/api/picks/<region>`, the landing page's picks, which now carry
the product id) with the product page's own one-tap alert (10% under today's lowest). RiftCompare counts a sister alert as a watch for
the free bonus from the February rounds (TCGEmpire, same day). Nothing opens by itself; events `giveaway_watch` {k: shown|set|error}.
Read: share of February entrants holding a watch, and their 7-day return, in TCGEmpire's `retention-census` (giveaway.* lines).

## 2026-12-16: DexCompare "Split this with friends" card (test x1, 17-31 Dec)

Owner, 16 Dec: "think of new ideas to draw customers in and retain customers and recommend our compare sites to a friend". The share
button sends almost nobody: across every site, shared links brought 7 to 26 visits a week in the four weeks to 14 Dec (growth report),
because people do not forward a price comparison. They do forward a plan: collectors split boxes and cases with friends, and a split is
arranged in a group chat. Under the price table of a product with a fixed pack count of 6 or more (`lib/packs.ts`: bundles, ETBs, boxes,
cases), a card picks a group size (2-8) and shows each person's share of the cheapest in-stock STORE price (never a marketplace row,
never converted, rounded up so the shares cover it, "before postage") and their packs, with any left over to roll for; one button sends
the plan with a link to the product page. The group size rides in the link's `#split=N` hash, so the CDN's one copy serves every friend
and no function runs; nothing is stored. A friend's link opens the card (scrolled into view once) in either arm.
It is the test kit's x1 (off/on, sequential, goal buy clicks as the guard: the card must not cost a buy). The word-of-mouth result is
`split` {k: size|share|arrive} and `share_visit` {medium: split}. Ship to everyone if it does not cost buy clicks and starts 20+
shares in the two weeks; else remove. Same lib on MTG Compare and TCG Prices (`lib/box-split.ts`).

## 2026-12-20: PikaCompare, a kid- and gift-friendly Pokémon site on DexCompare's data (`apps/pikacompare`)

Owner, 20 Dec: make pikacompare.com "kid and gift friendly", different from DexCompare, with every affiliate, but "I don't think I
can give it any eBay quota, so we gotta work around that". So it is a static export (no functions, ~0 Vercel cost beyond one build
on Dex's daily release) that reads Dex's published files at build: prices, stores, Amazon ASINs, popularity and Dex's
already-imported eBay listings, retagged `pika-` under campaign 5339155912 and kept only when fresh (30 h), new and 80-200% of the
reference; else a tagged eBay search with our labelled Estimate. The difference from Dex is real, not cosmetic: the front door is
"what to buy today", nine gift guides by budget (per-region price bands) and age, four parent guides, a gift finder, and
plain-language "what is it / good for" copy on each product; only giftable products get a page (4+ stores in one region or Dex
demand 20+, about 680). It stays `noindex` with no sitemap until it has grown its own content and audience (Reddit, Instagram); the
owner decides when to ask Google. One family link: the footer credit to dexcompare.io.

## 2026-12-20: PikaCompare in Google: guides yes, product pages no

Owner, 20 Dec evening: "highly sophisticated with strong blog posts that are indexed". The site's own writing (home, 9 gift guides,
now 10 parent guides, About) is indexable and in the sitemap; the six new guides answer parents' questions (by age, learning the game,
where to buy, deals today, keeping cards safe, a pack-opening party) with live price blocks. Product pages and the gift finder stay
`noindex, follow` (`PRODUCT_PAGES_IN_GOOGLE`): they list the same products and prices DexCompare already ranks for, and two of our
sites competing for one query, or Google reading one as a copy, would cost Dex. Revisit once Search Console shows the guides indexed.

## 2026-12-22: Nothing uninvited floats over the page any more (owner: "I want all the intrusive stuff removed")

After the pop-ups (2026-12-20) and the top banner (2026-12-21), a live check of every site still found cards that open on their own
over the page. Off here behind a hard `false`: the sign-in/giveaway slide in the corner (`SIGNIN_CORNER_ON`) and the deals bubble, db1 ended early (`DB1.end` 2026-12-22T01:00Z). What stays: ads inside the page (price-table rows, in-page rows and
strips), the bottom nav, the product page's buy bar, and alerts or sign-in a visitor asks for. Turn any back on only with the owner.

## 2026-12-22: PikaCompare: a gift list to send to family, real photos instead of emoji, two gifts a row on phones

Owner, 22 Dec: "our new sites we need opus to show some love to as well"; "clean and easy to understand".

- **My gift list** (`/list`, `lib/gift-list.ts`): "Add to my gift list" on a product page keeps the slug in this browser; "Share this list" makes
  a link that carries the list itself (`/list#g=slug,slug`). Nothing is stored or sent by us (the part after # never reaches a server), so
  the site stays a static export. The person who opens it sees today's prices in their own country. `noindex`, not in the sitemap. Event
  `gift_list` {add, remove, share, copy}. It is the reason to come back and to pass the site on.
- **No emoji as pictures**: budgets, ages and the hero show real product photos of today's picks (`GuidePhoto`), a different product each. The
  region picker lost its flags, which Windows draws as the letters "US".
- Phones showed one giant card per row because the two-column rule sat above the base rule; it now comes last. The home page is 6,900px tall,
  was 13,000. Rows are 4 or 5 cards wide with no orphan at the end.

## 2026-12-25: DexCompare has a price page for every Pokémon card, each marketplace in its own currency (owner)

Owner: "get some card prices on MTG compare and Dex compare ... like MTG stocks ... TCG player, they show it in USD currency. And card
market, they show it in Euro currency ... it's just a reference price". This replaces "no card page of our own" (2026-11-30, 2026-12-07).

- **Pages**: `/card-prices`, `/card-prices/<set>`, `/card-prices/<set>/<card>` and `/card-prices/search`, English cards only. URLs are
  frozen: a set and a card keep the slug they got, and a card TCGplayer drops goes to its set. Menu: Deals > Singles, and the phone menu.
- **Held from Google** (`CARD_PAGES_IN_GOOGLE` false: noindex, in no sitemap, links to a card nofollow). Thousands of thin card pages are
  the shape two of our card sites were marked down for. They are for visitors; the owner decides when Google sees them.
- **Prices**: TCGplayer's market price in US$ (TCGCSV's public daily copy; we have no TCGplayer API key) and Cardmarket's trend price in €
  from its public price guide file (its support wrote on 2026-09-04 that the files may be used "however you see fit"). Never converted, so
  no row is called the cheapest. Card Kingdom sells no Pokémon singles list; CardTrader gives market data on request only.
- **Matching by id only**: TCGdex's open card database (MIT) names both ids, and a pair counts only when it is one to one. Cardmarket does
  not split 1st Edition from Unlimited, so those cards show TCGplayer alone. A figure over ten times off TCGplayer's (five
  from US$20) is refused, and so is any staff, winner or championship stamp: Cardmarket files those with the plain card.
- **Daily** at 16:11 UTC (`dexcompare-card-prices.yml`, no deploy marker). A source unread for 72 hours turns the freshness job red, and
  Cardmarket's column disappears.

## 2026-12-25: a TCGplayer price stays in US$ in every region (owner)

Owner: "even let's say if rifcompare is in Australian mode ... you can only buy it in USD and it ships to Australia. We should keep the
USD there. Like we should indicate it like in the native currency." TCGplayer's ad tiles (rails, inline block, phone strips, dock,
takeover, deals bubble) show the US$ price TCGplayer charges, written "US$" outside the US, and say so in the block's note. This reverses
the ≈ conversion of 2026-12-10 (his earlier ask); a price in a currency the shop does not charge is not a price anyone pays. The history
chart's TCGplayer line is still converted, and labelled so: two currencies cannot share one axis. `tests/ad-native-currency.test.ts`.

## 2026-12-25: One full-screen hero, scroll motion and a morning sun (PikaCompare)

Owner, 25 Dec: the hero should be "just one massive screen, and it filled up the entire screen", with "more scroll animations", graphics
instead of one flat colour, and never a red block. PikaCompare's home page now opens on the same question over a sunburst and paper confetti, then five of today's gifts
for the visitor's region, fanned in 3D and opening as you scroll, and the five budgets as a bar. "What to buy today" carries on from the
next eight picks, so no gift shows twice. The red buttons are blue. Budgets, ages, eBay finds and guides are unchanged.

All of the look is one block at the end of `globals.css` (`show:start` to `show:end`): delete it and the hero's markup to undo. Motion is
CSS scroll timelines only: transforms, nothing fades in or hides, no script, and all of it is off for reduced motion.

## 2026-12-28: Links to our other sites stop counting for Google

The owner's card, 28 Dec: "Yes, one site per game" (YGO, SWU, Fab, Gundam cards and release-date product pages hidden from Google only;
links between our sites stop counting; all stay open, and it can be undone). Why: a dozen of our sites carry the same prices of the same
products and mostly link to each other, and Google has taken most of them out whole. That this is the cause is our best reading, not proven.

- **Links between our own sites are `nofollow`** (DexCompare and PikaCompare). They look and work the same for people. Rift Compare's change waits for
  February (its release push). Undo: take `nofollow` off again; the tests that pin it say where.
- Details: `apps/dexcompare-sealed/DECISIONS.md`, same date.

## 2026-12-29: PikaCompare's new-year guide is about the price of one pack

The owner asked for a guide on every site. DexCompare already covers 2027's releases for collectors, so PikaCompare answers a parent's
question: `/guides/how-much-is-a-pack-of-pokemon-cards`.

- Two live lists, one per region (`src/lib/pack-prices.ts`): the cheapest loose pack of each set since 2025, and the newest set's price
  per pack in each kind of box. A product needs three stores in that region; a region with fewer than three rows says so.
- Pack counts (6, 9, 4 and 36) are DexCompare's sourced ones. The typed figures are US store prices of 29 December 2026 and say so.
- The moving blocks (`src/lib/story.ts`, `src/app/story.css`) are scroll-driven CSS with no script: transforms only, off for reduced motion.
- `tests/pack-guide.test.ts`.

## 2026-12-29 · The home page shows what the site does while you scroll, and the search box can be tried with a tap (owner)

"when you scroll down, it visually like shows you like what our website does ... like the price rows and everything in a very, very like very cool
dynamic visual way", and "some suggestions in the search bar for people to click on ... it kind of auto fills it".

- `components/home/PriceStory.tsx`, right after the ads under the hero: one still stage, four steps set by the scroll (`use-moving-stage.ts`). A
  search is typed, the shops' prices arrive, they fall into order with the cheapest on top, then the price line draws. It answers "is this a shop?"
  by showing: you buy from the store, never from us.
- Every figure is real and in the shop's own currency: a product four or more independent shops have in stock today, five of them spread from the
  cheapest up (none over 1.6 times it, so the gap is not flattering), and its recorded daily prices. No eBay, TCGplayer or Amazon price is in it. No
  such product in a market: no section.
- Only opacity and transform move (the line is revealed by a clip). Nothing is pinned under reduced motion or in a window it does not fit: the steps
  are buttons then. The scene is hidden from screen readers; the four steps and the link to all the prices are words in the HTML.
- `components/home/SearchTries.tsx`: up to four searches under the hero's box. A tap types one letter by letter, as keys would, so the box's own list
  opens. It never sends the search. On a phone the box is not focused, because the keyboard would cover the list.
- Counted as `home_moving` `story:step:N`, `story:open` and `story:try:N`. The shared files are the same on every site; `story-site.tsx` and
  `HomeStory.tsx` are each site's own. `tests/price-story.test.ts`.

## 2026-12-29 · The scroll story sits after the ads and the products (owner)

"the scroll through demo should come after and all the ads and everything should still be the main focus on the homepage"

- `HomeStory` moves from right under the hero to below the ads, the moving prices, the product rows and the guides, just above the page's closing
  text and questions. This replaces the place given in the entry above. The story itself and the searches under the search box are unchanged.
- Never put it above an ad, a price row or a product row again. `tests/home-story-place.test.ts`.

## 2026-12-31 · A fast scroll speeds the home page's scroll animations up and skips none (owner)

"if I scroll relatively or moderately fast then it skips a lot of the animations which sucks - it should just speed it up but not skip them".
Measured: even a steady 500 pixels a second showed step 1 and then nothing until the scroll rested, because a passing scroll was kept from
changing anything (2026-12-29) and then went straight to the last. That rule is gone.

- `components/home/use-moving-stage.ts` (the same file on every site): the steps follow the scroll one after another, up or down, none left out.
  When the scroll is quicker than they are, every animation on the stage runs quicker (its playback rate, at most 6 times, no step under 240 ms)
  and is back at its calm pace once it has caught up. A tap still goes straight there; reduced motion is unchanged.
- The stage stands still a little longer (56% of a screen for a step of the story, was 42; 44% for a board of moving prices where there is one,
  was 38), so that a quick scroll has room for all of them.
- The story's search results had been there before the search was typed (the CSS variable they wait for was out of their reach). They now arrive as
  it is typed, and the typing is a fifth quicker.
- Checked at 500 to 5,000 pixels a second, with thumb flicks on a slowed phone and with a wheel: every step shows up to about 1,500 a second and
  on repeated flicks. A single sweep of three or more screens a second can carry the stage off the screen before its last step.
  `tests/price-story.test.ts`.

## 2027-01-01 · A case priced by the box on pre-order pages, and TCGplayer's shipping abroad on card pages (owner: "All")

Both from the daily ideas.

- `/<region>/preorders/<set>` says what a booster box case comes to a box, beside one box on its own, both the cheapest open pre-order at a store
  and before shipping (`casePerBox`, `lib/preorder-price.ts`; six boxes a case from `lib/packs.ts`). It links the case's own page, names no store
  and claims no saving: the reader sees both prices. Nothing shows without an open case pre-order in that market.
- Single-card pages tell a visitor in Canada, the UK or Australia what TCGplayer Direct charges to ship there (`lib/tcg-direct.ts`,
  `components/TcgDirectRow.tsx`). Browser only, one shared id per country (`dex-<region>-card-tcgplayer-direct`). Singles only, never sealed.

## 2027-01-01: 20% off the first year of Premium until 10 January (owner)

Owner: "lets give a new year discount for premium".

- 20% off the first 12 months of a new Silver or Gold plan, monthly or yearly, after the free trial. Silver US$4.79 a month or US$39.99 a
  year, Gold US$7.99 or US$63.99, then the normal price. Not Diamond, not passes, not a member's change of plan.
- It ends at midnight US Pacific after 10 January 2027 and switches itself off (`lib/premium-sale.ts`, the same file on every site). Pages
  are stored for hours, so the browser reads the clock (`components/plans/sale.tsx`).
- Why 20%: it brings back last year's yearly price without going under what members who joined before 1 January pay.
- RiftCompare's checkout takes it off for this site, so this must not go live before RiftCompare's. `tests/premium-sale.test.ts`.
