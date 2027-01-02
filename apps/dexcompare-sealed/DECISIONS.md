

## 2026-12-02 — Mobile test: buy links go to the product page; stores first (owner)

A phone test of the Chaos Rising Booster Box page (iPhone 14 Pro Max, Safari) found two trust problems, and the owner reversed two earlier calls on the spot:

- **Straight to checkout is gone.** Since 2026-11-06, an in-stock Shopify row linked to the store's `/cart/<variant>:1` checkout permalink. Testers read "View deal" as the product page and landed on a checkout instead, so `offerLink` now returns the store's product URL untouched. A URL that genuinely is a checkout/cart URL is labelled "Go to checkout" instead. Stores still open in a new tab.
- **Marketplaces sit below the stores.** Since 2026-11-26 the labelled Marketplaces block (eBay, TCGplayer, Amazon) sat above the store list, because putting it below had cut paid clicks from 22.9 to 15.7 per 100. Testers read the list as ads above the cheapest store, with the cheapest fourth and below the fold, so the cheapest store leads again and the Marketplaces block moves below the stores, with the Amazon row using the same button style as the others. The paid-click cost is accepted: the list has to read as cheapest first, as promised.
- **Same release:** the store rows show the delivered total (item + shipping) as the main price in the default Price + shipping mode, with the item price secondary, because the list ranks by total while the big number was the item price; stock reads "In stock as of X hours ago" instead of plain "In stock"; the best-price card's empty space under the total-top button is filled with the per-pack, badges and checked lines; the header search expands to the full row while focused; a search on the browse page hides the intro and shrinks the title so results reach the first screen; small labels and tap targets grow (44px where feasible); the quick view's eBay/TCGplayer tiles grow from 56px to 72px; and the last `data-adfree` checks are removed (Premium keeps the ads, 2026-12-01).

## 2026-12-01 — Premium keeps the ads (owner)

The owner found that "no ads" was a Premium perk while most new accounts were on a free pass or the free week, so those visitors saw no eBay or TCGplayer links at all. Those ads are useful to a buyer and are the sites' income, so **members see every ad**. The `data-adfree` flag is never set now (the boot script is empty, the sync only clears a leftover one) and every "no banner ads" line is gone from the Premium copy. The pop-up rules still hold: one a visit, never while typing, no eBay or Amazon in pop-ups.

## 2026-12-01 — Christmas gift ideas in the TCGplayer card (owner)

Bill (2026-12-01): after Cyber Monday the site should be poised around Christmas, with pop-ups that carry suggestions. From the end
of TCGplayer's sale through the offer calendar's Christmas phases, the TCGplayer card is a big, calm gift guide: the calendar's words
(TCGplayer's standing offer only) and four gift ideas, each a tagged TCGplayer search. Once a visit, never while typing, nothing flashes.

## 2026-12-01: The sale bar's paid link is its button

Owner (1 Dec): "make the see the deals underlined and the ad the actual button for all sites". The TCGplayer link is the yellow pill with
its "Ad" label inside; our own deals page is an underlined link. Released urgently on the owner's go (1 Dec 07:36 UTC).

## 2026-12-02: "Share this deal" button retired

The group-chat share button under the best price (DropShare, 23 Nov) logged 2 shares and 0 visits from its links across all nine card sites from 23 Nov to 2 Dec, including Black Friday and Cyber Weekend. Product & UX rule (24 Nov handover): near zero after Cyber Weekend means remove it to cut clutter (UX guard, Bill 23 Nov). The component and its mount are gone; the text helpers in lib stay (tested, cheap) in case a share idea comes back as a test. The regular Share button is unchanged.
## 2026-12-02: A budget shopper with a Deal Score whose formula is on the page

From the pokeprice.gg copy brief (Bill, 2 Dec): pick a budget, a risk level and a type, get a short hand of products with a score and a
reason. DexCompare is sealed-only, so "risk" is defined as the evidence behind a price (Safe: in stock at 3+ stores, Balanced: 2+,
Moonshot: anywhere), never a forecast. The Deal Score (lib/budget.ts) is out of 100: 70 points for how far the cheapest price is under
the median of the stores in stock (30% under or more = all 70; no median = none), 30 points for stores in stock (5+ = all 30). The formula
is printed on the page. Discovery only: no outbound link, no ad, nothing stored; at most 300 compact rows go to the browser. Indexed
only where the tools index is (US, AU). Not done from that brief, on purpose: card-page items (no singles here), graded prices (none).
## 2026-11-06 — Store thumbs up and down, one tally shared by every site

**Decision (owner: "a little mini area where you can rate a shop … thumbs up a store or thumbs down a store … across all
the sites you can now see that these stores are trusted"):** every store row carries two tiny thumbs beside the store's
name (`src/components/StoreVote.tsx`, the same file on every Compare Empire site), with counts once a store has votes and
a green "Trusted" mark from 3 thumbs up and 80% of the votes. RiftCompare keeps the votes and serves one public tally
(`riftcompare.com/api/store-votes`, CDN six hours), keyed by the store's host without "www.", so a shop listed on several
sites shares its thumbs; this site stores nothing and fetches the tally in the browser only (no function, no build
step). One vote per browser per store, a few per network, marketplaces (eBay, Amazon, TCGplayer…) get none. Votes never
order prices, hide a store or decide the cheapest. RiftCompare's DECISIONS.md, 2026-11-06, has the rules; change the
component there first and copy it.

## 2026-11-06 — Buy links open the store's checkout

**Decision (owner: "for all the sites that we can, send them directly to the checkout page, with the item in the
basket"):** an in-stock Shopify store row opens that store's checkout with the priced item in the cart, through
Shopify's cart permalink (`/cart/<variant id>:1`), as RiftCompare, OP Compare and MTG Compare do. `feeds.ts` keeps each
variant's id, `priceOf` names the in-stock variant it priced, and the importer stores it as `?variant=<id>` on the offer
URL (still the product page with that variant picked). `offerLink` turns it into the cart link, tagged
`utm_source=dexcompare&utm_medium=referral&utm_content=checkout`; `offerRef` and its SQL twin strip the variant. Awin
stores keep their tracked link; TCGplayer, eBay, Amazon and non-Shopify stores are unchanged. `lib/checkout-link.ts`,
`tests/checkout-link.test.ts`. Revert by removing the `shopifyCartUrl` block in `offerLink`.

## 2026-11-06 — A cart list on every site

**Decision (owner: "I really like the cart feature … all of our websites"; built on RiftCompare first, TCGEmpire
#346):** every store price row gets an "Add to cart" button, and the header a cart with its count on every width.
`/cart` (static, noindexed, out of the sitemap) groups the lines by store with ONE "Check out at <store>" button per
store: Shopify's cart permalink `/cart/<variant>:<qty>,…`, which fills that store's cart and opens its checkout. The
list lives in the visitor's browser only (`localStorage` `ce_cart_v1`): no account, no database, no function. The page
re-checks each line's price and stock from the store's own `/products/<handle>.js` in the browser (Shopify serves it
with CORS open) and leaves a sold-out line out. A line is cartable only when the row's own buy link already is a cart
permalink (the single-click checkout links), so Awin and partner stores, and rows whose variant we don't know, stay
"manual" lines on their own tracked links; eBay, Amazon, TCGplayer and Cardmarket are never lines. Shared files, the
same in every site (port fixes by hand): `src/lib/cart-list.ts`, `src/components/cart/*` (`cart-config.ts` is the
one per-site file; styles imported once from the root layout), `tests/cart-list.test.ts`.

## 2026-11-06 — Every visitor lands on their own region, the US when we can't tell

The owner, for every site: "all of our websites … should default to the US version, unless it detects the user's
country." `lib/region-boot.ts` (byte-identical in MTG Compare, DexCompare, WargameCompare and CamCompare) now moves
every person, never a crawler, on a regional page of another region to the same page in theirs: the region they picked
(localStorage), else their time zone's, else the US. This reverses the 2026-11-02 rule that moved only visitors who had
picked and offered everyone else a "Switch to <X> prices" line; Compare Empire made the same reversal earlier the same
day. Crawlers still see every regional page as it is, and URLs, titles, canonicals and hreflang are unchanged, so
indexing is untouched. A pick always beats the time zone. `tests/region-boot.test.ts` pins it.

## 2026-11-06 — eBay and Amazon rows are full price rows, on top, outlined

**Decision (owner: "eBay prices and Amazon prices should function exactly like a normal store price row. So you can also
add to cart … if it's in stock … it just sits on the very top. And it has a different colored outline"):** the eBay row
is always the first row, with a green outline, and Amazon the second, with an amber one. Both carry everything a store
row has: the stock line, the store thumbs (one tally per eBay / Amazon domain, `ebay.com.au`, `amazon.com`…) and the
cart button. They are "manual" cart lines on their own tagged links (`src/lib/cart-list.ts`), never a Shopify checkout;
an Amazon line's price is dropped from the visitor's list after 24 hours (Amazon's licence), and the cart then says to
see today's price on Amazon. With no Amazon price the row reads "Also check on Amazon", a tagged link. Unchanged: neither
is counted as a store, "Best price", a deal, an alert price or the reference price; TCGplayer and Cardmarket stay
references (no thumbs, no cart line); no Amazon link in a pop-up.
DexCompare (and MTG Compare, the same tables): the slots are now eBay, Amazon, TCGplayer, then the stores (TCGplayer was second); the eBay listing row shows the "In stock" pill, its shipping under the price.

## 2026-11-06: The quick view carries the tagged Amazon link (owner)

Since 2026-11-02 the quick view showed no Amazon link (or, on KaeYoung and ScentCompare, an "Amazon" row that opened our
own product page), read as Amazon's ban on links in pop-ups. The owner noticed the quick view sends nobody to Amazon and
chose (2026-11-06) to put the product page's own tagged Amazon link there. Amazon's Participation Requirements, item
(o): "You will not post or serve any Special Links … within any pop-up or pop-under windows, transitional page ads, or
layer ads, except for pop-up windows in conjunction with your Site promoting Products closely associated with the
materials on your Site." A quick view the visitor opens for one product, showing that same product, fits the exception;
the owner accepted the remaining risk. The quick view shows the link only (the item's own page where the ASIN is known,
else the tagged search), never Amazon's price: that stays on the product page under the 24-hour licence. Uninvited
overlays (a phone ad dock, a corner card, an exit pop-up) still never carry Amazon, and an Amazon page is never framed
(item (n)).

## 2026-11-07: A case holds a fixed number of units, and eBay far under the median is never the best price

Ported from MTG Compare the same day (an eBay seller's feedback there: a 120-pack sleeved case was a six-box case's "best
price, 26% below the median"; `rowPacks` skips every pack check on a case). `wrongCaseQuantity` (`sealed-title.ts`) refuses a
case title whose stated counts are none of the case's: Booster Box Case 6 boxes / 216 packs, ETB Case 10 / 90, Booster
Bundle Case 10 or 25 bundles / 60 or 150 packs (both are sold as "the case"), and a sleeved booster case. "Booster Case x2",
"Master Case (60 bundles)", "Sleeved Booster Box Case - 144 packs" go; several "Nx" adding up to the case ("5x Koraidon, 5x
Miraidon") stay. It runs in `refusedForType` (import and read) and `identify()`. And an eBay listing under 75% of the
in-stock stores' median (two or more stores) is shown in its row but is never the best price (`ebayFloorFor`,
`ebayMayBeBest`, `ebay-offer-row.ts`). The count is not put in the eBay query: Browse needs every keyword in the title.

## 2026-11-07 — The low-traction cull: tins, blisters, decks and collections must be a comparison

Owner, 2026-11-07: apply Compare Empire's focus cull to every site ("any products that are not trendy, or very low traction or
conversion, we probably want to get rid of"). On 2026-11-07 DexCompare listed 9,358 products; 8,738 were tins, blisters, decks
and collections, 5,725 were in stock nowhere and only 1,346 were in stock at two or more stores in any market. Search Console
had essentially nothing on product pages (the property's 56 days: the home page). Thousands of one-store or no-store pages are
the "Crawled – currently not indexed" pile the SEO audit found.

- `lib/focus.ts` decides what the exporter writes to data/public/: a product stays with search demand (a click or 10+ impressions,
  from the `demand` branch), a set under 120 days old or upcoming, two in-stock sources in one market, or — for core products
  (boxes, ETBs, bundles, packs, cases, Japanese) — any listing at all, so an out-of-print box stays. Tins, blisters, decks and
  collections need the comparison. ≈9,360 → 1,960 products on 2026-11-07's data.
- Neon and the price history keep every product, so one that qualifies again returns at the same URL with its chart.
- A culled product's URL 301s to its type page in the same region (`data/public/culled.json`, `lib/culled.ts`).
- The exporter's half-size guard compares listed rows with the last listed rows once a focused export exists.

## 2026-11-07: Three listings to index a region page; the sitemap lists the core

The owner's Search Console and Bing audit (2026-11-07) found thousands of region product pages "Crawled" or
"Discovered – currently not indexed": the same product exists at seven region URLs, and a page where one or two stores
list it is a store's shelf inside the template, which Google buckets as thin. `productTier` (`src/lib/index-tiers.ts`)
now needs three listings (stores, plus an open marketplace offer) for a region page to be indexable (`MIN_INDEX_LISTINGS`):
0–2 is thin, noindex, follow, out of the sitemap and out of hreflang (the page's `regionAlternates` already advertises
only the regions where `productNoindex` is false). The sitemap's strong tier is now the core: in stock at three or more
stores (`STRONG_IN_STOCK`), or a headline product five or more stores list (`STRONG_HEADLINE_LISTED`); everything between
stays indexable and linked, out of the sitemap. Every page stays live and every URL is unchanged. Loosen the constants
once Search Console shows the core indexed (recheck ~25 Nov). `tests/index-tiers.test.ts`.
## 2026-11-07 — Black Friday strip (owner: "capture all of the Black Friday SEO")

One line under the header on every region page, in the server HTML, linking that region's `/black-friday` from 1 November
to the Saturday after Black Friday, then its `/cyber-monday` to the day after Cyber Monday, then nothing (`saleStrip` in
`lib/black-friday.ts`, tested). The xl header entry switches to Cyber Monday on the same day; the sidebar and footer list
both pages. A link, never a pop-up (pop-up policy: nothing uninvited on a visit's first page), never a countdown or any
BANNED_COPY phrase. The strip covers the widths (phone, lg) where the header has no room for the entry.

## 2026-11-07 — eBay's account-deletion endpoint is back

eBay checks every production keyset's Marketplace Account Deletion endpoint and disables a keyset whose endpoint keeps
failing. DexCompare's keyset is registered at `https://dexcompare.app/api/ebay/marketplace-deletion` (the old site's
route; `archived/dexcompare/EBAY_GROWTH_CHECK.md`), but the sealed port never carried that route over, so the address
fell into `/api/ebay/[region]` and answered 400. Found in the all-keys check after eBay warned about Compare Empire's
endpoint. `src/app/api/ebay/marketplace-deletion/route.ts` answers the challenge with
sha256(code + `EBAY_VERIFICATION_TOKEN` + endpoint) and acknowledges notices; it stores nothing (we hold no eBay user
data). The token must be the same value as on eBay's page, in Vercel Production; a missing token answers 500 so it shows.
`tests/ebay-deletion.test.ts` pins it. Never remove the route while the keyset exists.

## Black Friday guide (2026-11-07)

Owner: get the Black Friday pages indexed and ranking. The sale pages were already in the sitemap and the daily IndexNow
run (it submits the whole sitemap). Added the guide `pokemon-black-friday-2026` in every region. It gives the dates, the newest three
released sets with headline product in stock (the resealed guide's read: cheapest store and middle store price for the
booster box, ETB and bundle), as the prices to read a Black Friday price against, and five checks. It links both sale pages
and they link back to it. It makes no claim about what will be cheaper on the day.

## 2026-11-07 — Why Google sends DexCompare almost nothing, and a sitemap of its best pages only

The owner asked why RiftCompare does well in Google while DexCompare can't reach 50 clicks a day. Search Console (the
`sc-domain:dexcompare.app` property; the old `https://www.dexcompare.app/` property only sees redirects since the apex became
canonical on 2026-10-27) answered it: in 90 days **only the home page has ever had an impression**, all of them for the
search "dexcompare". URL Inspection of 81 sitemap URLs: 79 "URL is unknown to Google", 2 (the home page) indexed. RiftCompare's
sample: 20 of 25 indexed. The pages themselves are fine read as Googlebot (200, self-canonical, 280 ms, price in the server
HTML, no noindex; `crawl-audit-sites`), so it is not a ranking loss to bigger Pokémon sites: Google has not crawled past the
home page since the move. The history explains it: the 5xx months on the old database, two host moves in three days
(apex → www 10-25, www → apex 10-27), and www without DNS from 10-26 until today, so every URL Google knew failed and it cut
the crawl to almost nothing.

What changed:
- **The sitemap names the core only**: each region's most-stocked strong products (`SITEMAP_PRODUCTS` in `lib/index-tiers.ts`:
  US 300, CA and AU 200, UK and EU 150, NZ and SG 60; ~1,100 instead of 2,420) and no store pages (`SITEMAP_STORE_PAGES`; ~900
  URLs). Hubs, guides, tools and seasonal pages are unchanged. Every page left out stays indexable and linked. With a few URLs
  crawled a day, 6,400 listed URLs spread them over store pages and the long tail. The import's live-sitemap floor is 600.
- **RiftCompare's Pokémon section links here with clean URLs** (TCGEmpire, the same day): its ~700 links carried
  `?utm_source=riftcompare…`, which this site's robots.txt disallows (`/*?`), so Googlebot could follow none of them from our
  best-crawled site.
- `www.dexcompare.app` resolves again (owner, 2026-11-07) and 308s every path to the apex, so Google's ~8,900 old www URLs now
  lead somewhere.

Widen `SITEMAP_PRODUCTS` once Search Console shows most listed product pages "Indexed" (recheck ~2026-11-25). Don't flip the
canonical host again: each move resets what Google knows.

## 2026-11-08 — Google indexes the four big regions' products and guides; the footer links one "Our sites" page

The owner's Claude in Chrome audit of Search Console (2026-11-08): nothing blocks Google (clean pages, 169 ms, no host
problems, no manual action), 8,899 URLs "Discovered – currently not indexed", Googlebot spends 70% of its fetches on scripts
and JSON, no outside site links here, and ~9,000 site-wide keyword footer links come from our own sites. CamCompare, newer,
is indexed (2.77K pages) and hides 1,841 thin pages; this site offered all 6,408 to Google, seven regional copies of most
products and of every guide.

- **NZ, SG and EU product, guide and tool pages are `noindex`** (`INDEXED_DETAIL_REGIONS` in `lib/index-tiers.ts`: US, AU,
  UK, CA), out of the sitemap and out of every hreflang set. Their region home, sealed, set and type hubs stay indexable, and
  every page stays for visitors. Products with fewer than three listings were already `noindex` (2026-11-07). The sitemap's
  products: US 300, CA and AU 200, UK 150 (`SITEMAP_PRODUCTS`).
- **The footer links `/our-sites` once** instead of eight keyword-titled sister links on every page; that page lists each
  other site once by its plain name. The other sites' footers still link here site-wide (their own repos; to be changed the
  same way).
- Not changed: the scripts Googlebot fetches (27 per page) are Next's own chunks, and no cheap cut was found.

Never change the host again. Recheck ~2026-11-25; add EU back first when the core is indexed.

## 2026-11-08 — Christmas is one quiet line, not a costume

Owner: "some of the christmas themes on our websites are a bit too much - the theme must match the domain". The
2026-11-01 Christmas look (falling snow, a strand of lights, trees, presents, candy canes, stockings, a Santa hat on the
logo, candy-cane stripes and seasonal palette swaps) is gone, with its art in `public/xmas/`. The season keeps at most ONE
touch, drawn in the site's own colours: the gifts line in the hero (`ChristmasGifts`, `.xmas-pill`), a plain pill that inherits the hero's text colour, with no gift icon or red glow. It still starts and ends by itself (`lib/season.ts`, 1 November to
Boxing Day), and the tests pin that nothing else comes back. Black Friday and Cyber Monday (strip, pages, nav) are
unchanged. The same rule went to every sister site: the site's own identity first.

## 2026-11-08 — Full-width shell and a featured-product hero

Owner, 2026-11-08: "I really like how the KaeYoung and ScentCompare engine works and how they feature some products on the hero and how
it uses the full screen … maybe the same for the DexCompare / MTG Compare engine."

- **Full width.** From 1280px the shell runs from the eBay rail's edge to the TCGplayer rail's (`.max-w-shell` margins of 136px, not a
  max-width: `100vw` counts a desktop scrollbar), so the sidebar sits flush against the left rail; `.page` widened to 1440px.
- **The hero** (landing page and every region home) is two columns from lg: the words, search, region row, shortcuts and stat chips
  on the left; two big product cards on the right (`components/home/HeroCards.tsx`; under the words on a phone, where the type
  shortcuts become one sideways row). Region homes show the first two of `hotPicks` (owner's featuring order, photo first) under the
  same "Hot right now" h2; the landing page shows the default region's two most-stocked (`lib/picks.ts`) and swaps to the visitor's
  region through `/api/picks/<region>`. Same h1 words, links, URLs, titles and metadata; nothing in the cards is a heading.

## 2026-11-08 — Bing's recommendations: short product titles, IndexNow in small batches

Bing ranks this site for real searches already (93 clicks, 451 queries, 129 pages; owner's Webmaster Tools read, 2026-11-08),
so its four recommendations were checked one by one:

- **"Important pages missing from the sitemap"** (`/ca/preorders/delta-reign`, `/uk/this-week`): every region's `this-week` is
  in the sitemap, and so is every open pre-order page. Delta Reign came out on 6 Nov, so its pre-order page left the sitemap and
  is `noindex` on purpose (`lib/preorder-guides.ts`); the set page carries those searches. Bing last read the sitemap on 3 Nov.
- **Titles too long**: a product title is now the fullest rung of a ladder that fits 70 characters (`TITLE_HARD_MAX`,
  `productTitle`): it drops "and on TCGplayer", then the store count, then the price.
- **IndexNow in batch mode**: the daily job sent the whole sitemap in one request. It now sends at most 300 URLs a run, 100 a
  request: URLs never sent first (sitemap order, hubs first), then each again about weekly (`pickUrls`), remembered in the
  Actions cache (never committed). Every price page changes daily, so a lastmod-based pick would still be the whole sitemap.
- **Links from high-quality sites**: not a code change.

The www → apex redirect is Vercel's domain setting and stays as it is.

## 2026-11-08 — The landing page links the pages Bing ranks; the old value checker URL redirects

Google crawls the home page and little else, while Bing already ranks the newest set's pages, the cheapest-packs guide, the
pre-order pages and `/card-value`. `/card-value` was the old singles site's value checker and 404ed: it (and `/bulk-pricer`)
now 301 to `/au/tools/value-checker`, AU like the other legacy redirects. The landing page gains "Popular right now"
(`components/home/PopularPages.tsx`): plain server-rendered links to the newest set in the US, CA, AU and UK, the open
pre-order, cheapest packs, the cheapest-packs guide, Black Friday, the value checker and the by-country guide, so each is one
click from the page Google reads. Only regions whose detail pages are indexed (`INDEXED_DETAIL_REGIONS`).

## 2026-11-08 — The alert form asks, unticked, for a weekly price drops email

Owner, on the 2026-11-08 competitor scan: "implement all of this" (gap #5, a weekly email of the biggest price drops).
The shared `PriceAlertForm.tsx` (byte-identical on every sister site) gains one UNTICKED box, "Also email me this site's
biggest price drops once a week", sent as `weekly` beside the alert. RiftCompare's alert service does the rest
(TCGEmpire DECISIONS.md, "A weekly biggest-drops email for the sister sites"): it rides the same double opt-in, builds
one edition a week from this site's own `/alert-feed.json`, links only to this site's pages (no eBay or Amazon), and
every email has a one-click stop. This site still stores no address and holds no mail key, and nothing new pops up.
## 2026-11-08 — "Is this a good price?": paste a store link

Owner, 2026-11-08 (the competitor scan's gap #7, "implement all of this"), ported from MTG Compare (mtgcompare #106): a visitor
pastes a store's product link at `/<region>/tools/is-this-a-good-price` (`components/tools/LinkChecker.tsx`, `lib/link-check.ts`)
and sees whether it is a good price.

- The browser asks `/api/check/<host>` for that store's listings: our own stored rows, only for a store in `src/data/stores.json`
  (anything else is a 404), force-dynamic and kept by the CDN for a day like the quick view, never ISR. It never fetches the pasted
  page. The product's cheapest and median in-stock prices come from the browse index the browser already loads.
- A link is keyed by host and path (`linkPath`: a Shopify product is `/products/<handle>` from any collection or market prefix); two
  products under one path need the `?variant=` to tell them apart, or there is no answer (a wrong product is worse than none).
- Verdict (`priceVerdict`): within 1% of the cheapest in stock is the best price; under the median fair; within 3% of it typical;
  above it "you can pay less", with the saving. A listing that was out of stock says so instead. eBay, Amazon, marketplaces, stores
  we don't read and unmatched pages fall back to a search from the link's words, and the visitor types the price.
- Pasting a link into the header search opens the checker (`#link=` in the fragment, so the CDN keeps one copy of the page).
## 2026-11-08 — Shop by Pokémon: one hub per Pokémon

Owner approved the competitor scan's search-by-need hubs (2026-11-08). Collectors search "Charizard box" or "Umbreon
collection", not a set name. `/<region>/pokemon/<slug>` lists the sealed products whose OWN NAME names that Pokémon, whole
words only (Mew is not Mewtwo; `lib/pokemon-hubs.ts`, `tests/pokemon-hubs.test.ts`), cheapest first, with the sold-out ones
behind the stock filter like a type page; `/<region>/pokemon` is the index. About 60 Pokémon, from every name on 3+ products
(trainers, sets and mechanics such as "Mega" or "Team Rocket" are not Pokémon and have no hub).

- One scoped read per page (`pokemonPageData`, capped at 400 rows; a Postgres `~*` word-boundary match in db mode), rendered
  per request and held by the CDN for a day like every hub. No ISR, no prewarming.
- Indexed only with 3+ comparable products AND only in the four indexed regions (`INDEXED_DETAIL_REGIONS`: US, AU, UK, CA);
  otherwise `noindex, follow`. The sitemap lists those hubs only; hreflang names only those regions.
- Linked from the header's shop menu, the sidebar, the phone menu and the footer ("Shop by Pokémon").


## 2026-11-08 — Store badges, free price data and My collection (competitor scan)

The owner approved the competitor scan's ideas (Collectr and PriceCharting keep people coming back with "what is my
collection worth"; Scryfall grew on free data credited with a link; price sites earn links from the stores they list).
- **Store badge.** `/list-your-store` ends with "Already listed? Add our badge": the site's plain-HTML "prices compared on"
  badge (an ordinary link: no iframe, script, image or tracking) and its code to copy. `ListYourStore.tsx` takes it as the
  optional `badge` prop and stays the same file in every site. Stores see it when they come to us; nobody is emailed about it
  (cold outreach stays stopped).
- **Per-store badge.** A store's own page ends with "Add this badge to <store>'s site" (`components/StoreBadgeBox.tsx`): the
  same badge, pointing at that store's page here (`storeBadge(…, path)`), so a store that adds it links to its own listing.
- **Free price data.** `/prices.json` (`lib/price-api.ts`): every product's cheapest in-stock price per market, in that
  market's currency, with an absolute link to its comparison; never eBay, never converted. Free for any use with a visible
  link back (the licence and an attribution snippet are in the file and on the widgets page). Built from the same numbers as
  `/alert-feed.json` and served as a static file: no function runs for it and only a release changes it. Open CORS.
- **My collection.** "I own this" on the product page (`components/vault`, `lib/vault.ts`, the same files in every site)
  keeps a list in the browser only (`ce_vault_v1`: no account, no database, nothing sent to us). `/collection` (a static,
  noindex shell) values it from `/prices.json` in the market each item was added in, one total per market (never converted):
  worth today, the change since the items were added, the change since the last look (one total per market and day in
  `ce_vault_days_v1`), and a share line with the real totals (`utm_medium=collection`). Values are the price to buy it again
  at a store, and the page says so. Linked from the footer.

## 2026-11-09 — The product share card draws the spread as a stats chart

Owner, 2026-11-09: the link preview for a product should look like a graph of stats, to go with a Reddit post. Where six or more
stores have the product in stock in the region, `/og/p/<region>/<slug>` (the product page's og:image) now draws `lib/og-card-stats.tsx`:
four tiles (cheapest, median, dearest, dearest vs cheapest) over one bar per store, cheapest to dearest, with the median dashed.
Fewer than six stores, or no real gap, keep the earlier text card, so a thin product never gets a chart of two bars. The prices are the
page's own in-stock store offers (never eBay or TCGplayer, never converted); caching is unchanged (drawn on first share, kept by the CDN
for a day). Reddit freezes a post's thumbnail, so this had to be live before the post (released with `[deploy][urgent]` at the owner's
request, the one case the 12 hour gate allows).

## 2026-11-09: Paid featured listings, US$100 a week (owner)

Owner: "the ability to have a featured listing on dexcompare and for people to pay for a direct spot on the website via Stripe.
$100 per featured listing per week", the link "any website or eBay or etc.". Built as RiftCompare's shared service (its
DECISIONS.md, same date) because this site has no database, no mail key and no Stripe.

- `/advertise` (static, in the footer and sitemap) holds the form (`FeatureListingForm`): title, blurb, link, photo address,
  price text, region, 1 to 4 weeks, email, and a box confirming the listing is legal and theirs. It posts to
  `riftcompare.com/api/sister-ads` and sends the visitor to Stripe Checkout; the card is held, not charged, until the owner
  approves, so a refused listing costs the seller nothing. `/advertise/thanks` is noindex.
- The banner (`FeaturedAds`, region home only) is drawn in the browser from `riftcompare.com/api/sister-ads/dex` once the page
  is idle: no release is needed to start an ad and none to end it (the banner checks each ad's own dates), nothing is reserved
  when there are none (no layout shift), and no pop-up. At most three at once.
- Labelled "Featured listing", "Paid link", "Not part of the comparison"; link `rel="sponsored nofollow noopener"`. Never a
  price row, best price, deal, alert or ranking input. `tests/featured-ads.test.ts` pins the label, the dates and the service.

## 2026-11-09: open the product page of the cheapest in-stock rows (Reddit: "the cheapest stores have no stock")

A Reddit commenter on the Delta Reign ETB post said the cheapest "in stock" stores had none, and opening them by hand proved it:
Dynamic Card Collectors (US$75.00, "In Store Only"), Wulf Gaming (US$84.99, "Available in store only", theme script holds stock under
a metafield threshold for the counter) and CARDPOPUSA (US$79.99, banner "Online ordering temporarily unavailable", no add-to-cart).
Their Shopify feeds say `available: true`, `requires_shipping: true` and carry no pickup wording, so `pickup-only.ts` (2026-11-05)
could not see them: the signal is only on the rendered page.

- `verifyCheapestPages` (importer.ts, after `demoteSuspectStores`) opens the page of each product's and market's cheapest in-stock
  store rows (4 must pass, up to 10 tries, 350 ms apart per store, robots.txt honoured, 25 minute budget) and writes a row whose page
  says so as sold out. `pageStockVerdict` (page-stock-check.ts) reads only server-rendered text and markup, never script text (Wulf's
  "Not sold online" sits in the JS of every page). A shop-wide notice writes every row of that shop as sold out.
- Fails open: an unreadable page leaves the feed's answer. Rules may only refuse more. Add the real wording to
  `tests/page-stock-check.test.ts` for every store that turns up. `SKIP_PAGE_CHECK=1` skips it. The import summary shows the count.
- Not covered: "preorder" or "presale" wording (Kitchen Table's page still says "Presale item" after release day, with a live add-to-cart),
  and stock only a script reveals. Both are left as the feed says.

## 2026-11-09: Navigation audit: browse sets by series (era), not only by newest

Bill: navigation is very important; a collector deep in one space wants to get to it fast. Product type (ETB, booster box, UPC,
Japanese, "Shop by Pokémon") was already one click, but sets were a flat list of the newest eight: a collector who thinks "Scarlet &
Violet" or "Sword & Shield" had to open the sets page and scroll. Reference: SportsCardCompare's sport/brand menus (waxcompare #13),
ported to this niche's own dimension, the era. Same change as MTG Compare's (the two share this engine).

- The header's "Sets" item now opens a dropdown (`setsMenuColumns`, ShopMenu.tsx): one column per series (up to four), its newest
  sets under it, heading and "All <series> sets" to that series' block on `/sets` (`/sets#scarlet-and-violet`; the page already had
  the ids and the chip row). The sidebar and phone menu get a "Sets by series" group from the same `navGroups` list.
- No new page, no new read: the lists come from `sets.ts`, and a set (or series) no store lists in the region is left out (`listed`).
  URLs, titles, canonicals, h1s and JSON-LD are untouched.
- Not done: a `/series/<slug>` hub or a series filter on the browse grid (new indexable pages, owner's call); the side rails and the
  footer's "Our sites" link fall short of the rubric's "no clutter" item but are the owner's own revenue and family decisions.

## 2026-11-09: one mega-menu component for the header dropdowns (owner)

- Bill: navigation like the best modern sites, one shared pattern across the Dex / MTG engine family. `components/NavMenu.tsx` (the same
  file in DexCompare, MTG, Gundam, Wargame, YGO and Bandai; keep them identical) wraps every header dropdown: the panel is always in the
  server's HTML as plain links (closed it is only `invisible`, so crawlers read it and keyboards skip it), it opens on hover with intent
  (90 ms in, 200 ms grace out), a chevron button toggles it for touch and click, focus into the item opens it, ArrowDown/Up/Home/End move
  through the links, Escape closes and returns focus, focus leaving or a press outside closes it, one menu open at a time, a navigation
  closes it (`aria-expanded`, `aria-controls`, `aria-haspopup`). The label stays a real link.
- Header is now Deals, All sealed, Sets, Pokémon, Guides, Stores (Black Friday after Deals in season), the first five dropdowns. New:
  Deals (best prices, stock and moves, coming soon: the open pre-order hub and the release calendar, which replaces the "Releases" item
  that used to turn into the hub), Pokémon (Charizard, Pikachu, Eevee, Umbreon, Mewtwo, Gengar, Lucario, Greninja hubs, every Pokémon,
  Japanese boxes) and Guides (guides, tools, Price Duel, creators, forum). Product type, Japanese and sets by era already existed.
- No URL, title, canonical, h1 or JSON-LD changed; no read or page added; the phone menu and the sidebar are unchanged.
- Not done: removing the side panel (the menus do not yet cover its deep groups, and it carries the current-section state for the
  deep levels; revisit once the menus have been in use), a phone bottom sheet (the `<dialog>` menu stays), and the side rails and
  footer links, which are the owner's own decisions. Deals is a hover menu: nothing is added to the deploy cadence.

## 2026-11-09 — A store's damaged-box variant is never its price; the shipping probe reads a $250 and a $400 cart

A store (Collectors Guild Australia) asked for two things: the delivered price (A$249.95 + A$9.99 standard delivery) rather than "Shipping
at checkout", and standard boxes compared apart from boxes sold with cosmetic damage.

- `priceOf` picks a listing's cheapest orderable variant, so a store selling "Damaged Box" and "Standard" as options of one product put the
  damaged copy's lower price on the page. A variant whose title reads as damage (`DAMAGED_VARIANT`) is now dropped when the store lists
  others, and a product whose every variant is damaged has no listing. We do not build a per-condition price list: damaged stock stays out
  of the comparison (title rules already refuse it), so every price on a page is for an intact box.
- Shipping: the measurement already existed and shows `+ $9.99 shipping` once a store's measured carts bracket the price. This store's carts
  were $149.95 ($9.99) and $464.95 (free), so a $249.95 row read "Free–$9.99". The ladder is now 40/80/150/250/400 (was 300) so more rows
  fall between two measured carts of the same quote; the next weekly run writes the new points. A quote is never guessed.

## 2026-11-10: DexCompare Premium, a RiftCompare Premium account that works here (owner)

Owner (Bill): build DexCompare Premium now, one account for RiftCompare and DexCompare, whatever is easiest; free price alerts and
the weekly drops email keep running. This site has no accounts, no Stripe and no database, so it holds nothing: RiftCompare's
DECISIONS.md, same date, has the server half.

- `/premium` (static, footer link) offers "Start 14-day free trial" (riftcompare.com/premium) and "sign in"
  (riftcompare.com/sister-premium/dex). That sign-in returns to `/premium/return#t=<token>`; the token lives in the URL fragment,
  is stored in localStorage (`dex_premium_v1`) and the fragment is removed (`lib/premium-member.ts`). The browser asks
  `riftcompare.com/api/sister-premium/status` (at most hourly) what it is worth; RiftCompare re-reads the account each time, so a
  lapsed member loses the extras at the next check. No page reads a cookie, header or session; pages stay static and CDN-cached.
- Members get: a "Tell me when it's back in stock" button on a product with no in-stock price in the visitor's region
  (`RestockAlert`, shown under the price-alert form, never a pop-up; non-members see one quiet line to /premium), up to 200 price
  alerts, and `/watches` (noindex), their watches with stop buttons. Free alerts stay free and ungated.
- Not done on purpose: ad-free (the eBay and TCGplayer rails are this site's income), faster restock checks (imports run about
  twice a day), a synced collection (sealed only, so a vault is thin), the cheapest-delivered basket planner (next, if members ask).
- Pinned by `tests/premium-member.test.ts`.
## 2026-11-10: Product page weight cut by 42% (site review X1)

Measured on a local production build with today's data: /us/p/delta-reign-booster-box was 811 KB of HTML (297 KB of it the React
payload), /ca the same. 330 KB was the 82-row price table: ~4 KB a row, ~1.5 KB of it the store thumbs' inline styles and SVG, the
rest utility class lists, the shipping sentence twice (tooltip and screen-reader text) and a cart icon. Flags were ~2 KB of inline
SVG each, ~16 a page, in the HTML and again in the payload. After: 474 KB (239 KB payload), every store row and link still in the
server HTML, and the title, meta tags, canonical, hreflang, JSON-LD, headings and the set of links byte-identical (compared).

- Rows past `FULL_ROWS` (20, `lib/ebay-offer-row.ts`) in the server's price order are lean (`OfferRows.tsx` LeanRow): store, stock
  pill, price, button. Their data drops the listing title, cart line, per-pack price, host and shipping text; the shipping cents
  stay, so "Price + shipping" still ranks them. Every row is still visible (the owner's 2026-10-24 "all there visible").
- The row's cells, `StockPill` and `ProductCard` use short classes from `globals.css` (`.or-*`, `.sp-*`, `.pc-*`) built with
  `@apply` from the same utilities, so they look the same. `StoreVote` reads `components/store-vote.css` (imported by the root
  layout, never by the component, so node tests can load it).
- The shipping sentence is said once, in "How these prices work", not on every row.
- `Flag` is an `<img>` of `public/flags/<code>.svg`, written from `FLAGS` by `scripts/write-flags.tsx`.
- Not done, and why: the review asked for the rows as a server-only component so they are "not serialised a second time". In the
  App Router a server component's output is in the RSC payload too (as an element tree, ~3x the size of the row data the client
  list takes now), and the rows must stay a client list because "Price + shipping" re-ranks them and the eBay row is placed among
  them in the browser. Trimming the row data was the way to shrink the payload. The 300 KB target needs the header, footer and
  side rails slimmed next; they are the same on every page.

## 2026-11-10: Canada and UK already show every paid row the US does (site review DEX-1)

The review asked why Canada (1,218 visitors, under A$5.25) and the UK (820, A$10.06) earn so little beside the US (1,637, A$551)
and to add whatever paid rows /ca and /uk lack. Checked on a local build of /us, /ca, /uk and /au /p/delta-reign-booster-box and
their quick views (/api/quick/<region>/<slug>):

| Paid row, in order | US | CA | UK |
|---|---|---|---|
| eBay (that country's eBay, a priced listing in the browser) | ebay.com, `dex-us-…` | ebay.ca, `dex-ca-…` | ebay.co.uk, `dex-uk-…` |
| Amazon | amazon.com, priced (US credential) | amazon.ca search, `compareempire-20` + `dex-ca-amazon-table` | amazon.co.uk search, `compareempi03-21` + `dex-uk-amazon-table` |
| TCGplayer | ranked US$ offer through /go, `sharedid=dex-us-…` | US$ offer, "ships from the US", `sharedid=dex-ca-…` | same, `sharedid=dex-uk-…` |

Every row is present, pinned in the same order and tagged per region, on the product page and in the quick view. Nothing was missing
to add. The gap is elsewhere: in the US the TCGplayer row is a comparable price (often the best one) in the buyer's own currency,
while in Canada and the UK it is a US$ price shipped from the US, and Amazon CA and UK show a search instead of a price because
Amazon refuses the AU credential for their tags (`data/amazon/status-ca.json`, `status-uk.json`: "InvalidAssociate"). The import
workflow now passes `AMAZON_CREATORS_CA_*`, `_UK_*` and `_EU_*` through, so their prices appear as soon as those accounts' own
Creators API credentials exist (GitHub secrets and Vercel Production, through the owner's secrets script).

## 2026-11-10: Hubs get a data-built summary and a FAQ (SEO indexing plan, SEO-1)

- Google fetched `/us/type/booster-boxes` on 9 Nov (canonical right, fetch fine) and left it "Crawled, currently not indexed":
  787 characters of prose in 565 KB of HTML. That is a verdict on the page, so more indexing requests cannot change it. The type
  hubs, set hubs and region homes now carry a server-rendered summary and four to six FAQ answers, all computed from the rows
  the page already loads (`lib/hub-summary.ts`, `components/HubSummary.tsx`): the cheapest in-stock product and its price and
  store count, the middle price, the spread, how many products two or more stores stock and how many sit at least 10% under their
  stores' middle price, the cheapest pack, and how prices are read. About 2,300 characters on the US booster box hub, different
  in each region because the numbers are.
- Every number comes from the data files; the copy says "today" and "right now" and is tested against `BANNED_COPY` (no pull
  rates, expected value, investment or trend claims). A hub with too little data says less, not filler: each sentence and
  each question exists only when its number does. On a hub that loads only its cheapest rows (a type hub's 48) the spread says
  "among the cheapest N shown", and the region home says "among the newest booster boxes and ETBs", never "the cheapest" of
  the whole market. The cheapest store is named by its in-stock store count, not its name (the cards do not carry it).
- The FAQPage JSON-LD goes with the visible answers (`<details>`, in the server HTML). Titles, descriptions, URLs, canonicals,
  hreflang and the sitemap are untouched, and this does not redo the page-weight work (site review X1). No indexing request or
  sitemap resubmit for Dex; the rechecks stay 14 and 25 Nov. Pinned by `tests/hub-summary.test.ts`, on the committed data files.

## 2026-11-10: The Premium corner card and the announcement post (owner)

Owner: "the slider that RiftCompare used to use, pointing to Premium", a Premium post, and Premium used as soon as possible. `PremiumCorner`
(root layout, browser only) is one small card at the foot of the page, never a modal: it arms on the third distinct page of a visit, shows only
after the visitor has scrolled half a screen, never for a member, on the Premium or watches pages, on a product page (the buy bar), or while the
rating card or a dialog is open. It carries `data-ad`, so the phone dock yields to it and a visit holds one unit at a time. ✕ silences it 14 days,
opening Premium 30; it shows at most once a visit. RiftCompare removed its own sliders on 2026-11-03 (owner), so this is Dex's alone, at the owner's
2026-11-10 request. The post is a static page, `/premium/restock-alerts` (not a guide: guides need a live price block), in the sitemap with `/premium`.

## 2026-11-10: The weekly price chart (X3)

A dated page per week and region, `/<region>/charts/<YYYY-MM-DD>` (the week's last day, a Sunday), the same as MTG Compare's
(ported from `Specifxx/mtgcompare`, same engine): the 20 products whose cheapest in-stock price rose most that week with last
week's rank (▲, ▼, = or New), and the 10 biggest falls. `/<region>/charts` shows the latest week, canonical on the dated page.
It gives creators and Reddit posts one permanent link per week with real numbers. Pure, from `data/public/price-history.json`
alone (`lib/weekly-chart.ts`), so a past week draws exactly as it was. Real moves only: in stock at 2+ stores on both days, a
move of 5% to under 50%. A week with fewer than 5 such moves publishes nothing. Published weeks in indexed regions are in the
sitemap; the share image (`/og/charts/<region>/<week>`) is static. The home's chips and `/creators` link it.
`tests/weekly-chart.test.ts`.

## 2026-11-10: Premium signs in and pays on DexCompare, a Premium button and a home-page slider (owner)

The owner looked at the first Premium release and asked for three changes: "a nice Premium button … on the homepage that people can
see", "a slider", and sign-in "via DexCompare … I don't want them to go into the RiftCompare website to sign in, because that's very
dodgy". So:

- **Sign-in is `/account`** (noindex): "Continue with Google" (Google Identity Services, DexCompare's own Google client, its public id in
  `NEXT_PUBLIC_DEX_GOOGLE_CLIENT_ID` / `DEX_GOOGLE_CLIENT_ID`) or an emailed 20-minute link from alerts@dexcompare.app that lands on
  `/account/verify#c=…`. The browser sends Google's ID token or the link's code to RiftCompare's `/api/sister-premium/sign-in` (exact-origin
  CORS), which checks it, finds or creates the RiftCompare account (the admin and Stripe stay there) and answers with this site's
  session token. No password, no secret on this site, and the visitor never sees riftcompare.com.
- **Checkout and billing open from `/premium`**: a Monthly / Yearly picker, "Start 14-day free trial" asks RiftCompare's
  `/api/sister-premium/checkout` for a Stripe Checkout session that returns to `/premium?welcome=1`; a member gets "Manage billing"
  (Stripe's portal, back to `/premium`). Signed out, the trial button signs in first and comes back with the plan kept.
- **A Premium button in the header** at every width (a star alone on a phone) and "Premium" in the menu's More group.
- **The slider is in-page** (`PremiumSlides`, home and region home): a banner in the page's flow that turns through three slides, first
  slide in the server HTML, paused on hover, focus and reduced motion, hidden for a member. Not fixed, not a pop-up. The corner card now
  arms on a visit's second page (was third), after a smaller scroll, still once a visit and silenced by ✕.
- `/premium/return` stays for any old RiftCompare link still in flight; nothing links to it.

## 2026-11-10: The sweep's calls move from eBay.de to Australia and the UK (owner: "use the recommendation")

The catalogue sweep shared its 2,100 calls by product count × audience weight, which gave US 912, EU (eBay.de) 459, UK 339,
CA 214 and AU 176. Measured over the 30 days to 11 Nov (`/mnt/project-files/strategy/ebay-site-region-split-2026-11-10.html`):
Australia earned A$72.72, 28% of the site's eBay money, at A$0.41 per daily sweep call against A$0.11 in the US and the EU and
A$0.07 in the UK, and its searches stopped on budget, not on eBay's last page (788 of 2,640 Australian products had a listing).
eBay.de matched 4% of the listings it read. The owner approved the recommended split on 2026-11-10.

- `SWEEP_SHARE` in `src/lib/ebay-sweep.ts` is now a fixed split: **US 912, UK 400, EU 300, AU 274, CA 214** of the default 2,100
  (proportional to a smaller sweep). Product counts no longer decide it. The US keeps the most and is still swept first
  (`MARKETPLACE_ORDER`); what a marketplace leaves unspent still rolls forward to the next by the same shares.
- `MARKET_WEIGHT` is unchanged: it still ranks which fixed and per-product feeds the budget buys first.
- The run cap, the keyset (shared with OP Compare) and the fixed feeds do not change. `tests/ebay-sweep.test.ts` pins the split.
- Recheck about 24 Nov: eBay earnings by tag (dex-au-*, dex-uk-*, dex-eu-*) against the 30 days to 11 Nov, and the job log's
  Sweep table for each marketplace's pages and why it stopped.

## 2026-11-12: front pages feature the dearer products

Owner: "promote the more expensive items, so when users buy them we get more commission". Where the site chooses what to FEATURE (the landing page's five picks and side-rail TCGplayer tiles, the region home's hero cards, deals rail, pre-order grid and TCGplayer strip) it keeps only products at or above US$100 (`FEATURE_MIN_USD_CENTS`, `lib/feature-floor.ts`; other markets through `roughUsdCents`) and puts the dearer first. Real US data of 2026-11-12: median in-stock product $53, top quartile from $140; booster boxes $460, Elite Trainer Boxes $155, Pokémon Center ETBs $250, cases $1,200+; booster bundles $70, tins $42, decks, blisters and packs under $100. So the floor keeps boxes, ETBs, cases and Ultra-Premium Collections and drops the cheap tail. The deals rail ranks by the saving in money, not percent. Cheap products stay listed, searchable and linked from their type and set pages; URLs, titles, metadata, JSON-LD, the sitemap and each product's price-ordered store rows are unchanged, the reference price stays TCGplayer's market, eBay is still never a deal, and no commission rate is read. The landing hero tops up to five picks if fewer clear the floor; the pre-order grid falls back to every pre-order when none does. To change the bar, change the one constant.

## 2026-11-12: a tasteful Christmas layer (owner: "more festive again", after the 8 November tone-down)

On 2026-11-08 the owner had the over-the-top Christmas theme stripped ("the theme must match the domain"); on 2026-11-12 he asked for
it to be more festive again. Accents only, behind the existing season window (1 November to 26 December, the visitor's date, `?season=`):

- **A gift-guide banner** in the landing hero replaces the small gifts pill (`components/season/ChristmasGifts.tsx`): one line of server
  HTML, an inline `currentColor` gift icon, "Christmas gift guide" (not a heading) and, from 2xl, a short subline, linking the EXISTING
  `/us/guides/pokemon-tcg-christmas-gift-guide`. A cranberry-then-pine 3px left edge; the card colours are the site's own.
- **A 3px two-tone hairline** at the top of the page (`body` border, a hard-stop gradient, cranberry then pine), pure CSS, with
  `--xmas-red` and `--xmas-green` tokens that are lighter in the dark theme. The Black Friday strip takes the cranberry token as a left
  edge; the old gifts pill (kept in the shared CSS block) takes the pine one. No new elements.
- **One off switch**: `CHRISTMAS_FESTIVE_LAYER` in `lib/season.ts`. It gates the banner markup and `data-festive` on `<html>`, which the CSS keys
  on. False after New Year removes it; the window closing on 26 December does it anyway. The window logic is unchanged.
- Still absent, and pinned by `tests/christmas.test.ts`: snow, flakes, lights, hats, candy stripes, canvas, animation, palette swaps, pop-ups,
  side rails, images, webfonts, extra requests. No URL, title, meta or heading changed; no `revalidate` touched.


## 2026-11-12: the festive layer is released urgently (owner)

The owner said to deploy the festive layer urgently once every site had it, so this merge carries `[deploy] [urgent]` in its subject: one production build now, instead of waiting for the next release. No other change.

## 2026-11-12: a sign-up people can see (price alert beside the best price, a weekly-drops box on the hubs)

Owner, 2026-11-12: growth has stalled and he wants it fixed with no work from him. Measured the same day: DexCompare had 4,958
visitors in the week to 11 Nov, most of them from Reddit posts, and RiftCompare's alert service counted 0 alerts and 0 weekly
subscribers for this site since alerts launched on 2 Nov. The only sign-up was a text link under the whole price table, 4,237
pixels down a product page. Every visitor has to be won again, so nothing compounds.

- **The price alert moves under the best price.** `PriceAlertForm` gets `prominent`: a real button (`btn-ghost`, a bell) in the
  server HTML right under the best-price card, on in-stock and sold-out products alike ("Email me when a store has it at my
  price" when nothing is in stock). The form still opens in place on a tap, never by itself, and its fields, copy, unticked
  weekly box and privacy line are unchanged. The old link under the table is gone (one form per page). Premium's
  back-in-stock watch stays where it was and stays Premium.
- **A weekly-drops box on the hubs** (`WeeklyDropsBox`): the region home (above the first eBay strip), deals, a set's page (after
  its products), price moves and this week. One email field. It posts `kind: "weekly"` to the alert service: no product, no
  price, no alert; the same double opt-in (one confirmation, nothing else until the click). No heading tag, so each page's
  outline is unchanged; a fixed height in the server HTML, so nothing moves; never a pop-up, never on a product page.
- **Drawn from 14 Nov** (`lib/weekly-box.ts`): the service takes `kind: "weekly"` from RiftCompare's release after 12 Nov, so
  the server leaves the box out until then rather than show a form that would answer with an error.
- **Counted**: `alert_open`, `alert_created` and `weekly_signup` (placement, region) in Web Analytics; RiftCompare's Monday report
  lists alerts and weekly subscribers per site.
- Unchanged: every URL, title, meta, canonical, JSON-LD and heading; no address is stored here; no pop-up.
- Measure on 19 Nov: sign-ups per 100 visitors. If it captures here and on MTG Compare, the other sister sites get the same.

## 2026-11-12: invite-only, raffle and lottery listings are never a price

- **Why**: a visitor reported that most of the cheapest prices were invite-only offers nobody can simply buy.
- **Rule**: `src/lib/invite-only.ts` reads the title, link, tags, description and option names (Shopify) or name, description and link
  (Woo). "Invite only", "by invitation", "request an invite", raffle, lottery, ballot and draw entries are dropped by `priceOf`; the public-data
  reader also drops any such Offer row an older export holds, so it takes effect on the next release without waiting for an import. Rules may only refuse more.
- **Measured in the committed export (85,142 offers)**: 1 row matched (cellysports, CA, a raffle page at C$399.99). Tags and descriptions are
  not kept in the export, so the live importer is what finds the rest; Amazon was already filtered (only IN_STOCK / IN_STOCK_SCARCE listings).

## 2026-11-12: gated releases (GameOn) and Spanish "ES" editions

- GameOn.games (UK) gates its releases behind a "Gatekeeper" (account age, prior order, raffle entry) that the Shopify feed does not mention
  (tag only "Pre-order"): its ETBs showed £49.99 against a £109.99 market and were the UK cheapest. `GATED_RELEASES` in
  `src/lib/invite-only.ts` leaves that store's Pre-order-tagged products out at import, and the reader drops its in-stock rows from older exports.
  Add a store there when its page shows the same gate. Fetching each cheap row's page HTML for gate wording was not done (a request per row).
- A title ending "<box|bundle|display|deck|…> ES" is the Spanish edition (Devastation Store's "Stellar Crown - Booster Box ES" had been
  matched to the English box at US$150 against a US$319.99 median): refused as foreign (8 rows in the export).

## 2026-11-12 — Amazon only where Amazon carries the product (owner)

The owner: no Amazon where Amazon doesn't sell the item (RiftCompare first). `amazonCarries` (lib/amazon.ts) hides the product page's and quick view's Amazon row
for cases and Japanese editions unless the import found a real ASIN.

## 2026-11-12: the page check also refuses gated sales

- Reddit (r/PokemonDealsUK, Delta Reign ETB): several of the UK's cheapest stores sell only by raffle, lottery or after attending shop events, and
  a store's feed cannot say so. `pageStockVerdict` (`src/lib/page-stock-check.ts`), which already opens the page of the cheapest in-stock rows at
  import, now also writes a row as sold out when its page carries gate wording (raffle entry, enter the raffle, sign in to view this release,
  account at least N days old, N prior orders, spent at least £N, invite only, must attend events, GameOn's `gate_keeper` markup). Only wording a gate
  uses counts; a bare "raffle" in a footer does not. Fails open like the rest of the check.
- Not done: comparing a page's own price with the feed's (themes show the default variant, Markets can change the currency; a wrong guess would
  hide good prices). Prices and stock are as fresh as the import, which runs at 08:47 and 20:47 UTC; the page check re-reads the cheapest rows then.
- Also gated by store (`GATED_RELEASES`): Thistle Tavern (tag "<Game> Player": sign in, three event tickets in 56 days) and Obsidia TCG (tag "lottery",
  "allocated via the Lottery System"). On the Delta Reign UK ETB the three cheapest "in stock" rows (GameOn £49.99, Obsidia £54.95, Thistle £58.00)
  were all gated; the first price anyone could pay was £79.95.

## 2026-11-12 — A calmer palette: three colours, three jobs (owner left the design to us)

The owner: "way too much going on … too many colors … I click on the quick view pop up and I see all the colored rows … this is a bit much",
and left the redesign to us. Counted on the US home page and the quick view before the change: 14 competing accents (the gold Premium button, the
blue-to-purple Premium card, the maroon sale strip, violet pre-order cards, eBay-blue and TCGplayer-blue buttons and price tags, a blue-tinted ad
box, green stock pills on every card and row, green, amber and sky-blue row outlines, orange chips, links and motes). The rule now:

- **Orange (`--brand`) is the one thing to press**: the Search button and the best price's button, plus section links. A price table has ONE
  filled orange button. Every other buy button (`.btn-soft`: the other stores, and the pinned eBay, Amazon and TCGplayer rows) is neutral.
- **Green (`--open`) is money**: a saving ("16% below the median", "Save 16%") and the best-price row (`.or-hl`: a raised ground, a 3px green
  edge, the "Best price" badge). Stock is a 6px dot beside grey words (`.sp-*`), not a tinted pill, and nothing pulses.
- **Everything else is neutral.** The row outlines of 2026-11-06 and 11-07 are gone (the classes stay as hooks); the rows keep their order, their
  "Ad" / "Marketplace" tags and every link. Ads (`.ad-box`, `.btn-ad`, the TCGplayer strip, the mini pair) are a dashed neutral box with the
  "Ad" label and an ink-filled button: as easy to see and press as the blue one, without a new hue. Logos (eBay, TCGplayer) keep their colours.
  Premium is the site's own card with a gold star; the pre-order and sale cards are plain cards; the hero's drifting motes are neutral (a click's
  sparks keep the brand colours); the region chip in use is the ink chip.
- **Quick view, phone**: the eBay + TCGplayer mini pair follows the price table below `sm` (it had pushed every store's price off the sheet's
  first screen); from `sm` it still leads. The footer's "See price history and details" is a ghost button, so it no longer outshouts the buy buttons.
- The hero's type chips are one sideways row at every width (they were five wrapped rows on a desktop).
- Unchanged: URLs, titles, metadata, headings, text, JSON-LD and every link in the server HTML; the festive hairline and gift-guide card; the
  headline's accent word. Classes and tokens only, so the light theme follows.
- Measure a week on (19 Nov): outbound clicks per placement (`product-table`, `quickview-table`, the eBay and TCGplayer placements) against the
  week before. If the pinned eBay row's clicks fall, give that row's button the ink fill (`.btn-ad`) before bringing any outline back.

## 2026-11-12: Only eBay and TCGplayer are paid rows

Owner: "we just want eBay and TCGplayer as the paid links at the top. That is why our revenue is declining." The DexCompare sealed
product table's pinned Amazon row now exists only when this build fetched a real Amazon price (`amazonRow` returns null
otherwise). `tests/paid-rows.test.ts` pins it.

## 2026-11-13: The Ultra-Premium Collections (UPC) are a hub, not a guide

UPC searches had no page of their own. A guide shipped first (#201) and the owner asked for a hub, like Rift Compare's hubs: new route
`/<region>/ultra-premium-collections` (the 30th Celebration Day and Night boxes side by side with their photos and store counts, every
curated UPC in stock cheapest first, sold out after, what is inside, a short FAQ, the eBay strip and the US TCGplayer link, no Amazon).
It reads the type page's one capped query and lists only the twelve curated names (`UPC_NAMES`), never a store-noise duplicate. The
guide URL 301s to the hub (`next.config.js`) and the guide is gone from the registry. Own share card `/og/upc` (the two box photos in
`public/upc/`, TCGplayer's, saved once; no price on it, since Reddit and X freeze the image). The only outside facts are the 30th
Celebration's release date, US list price and contents, attributed to ICv2 and Cardlines; no aftermarket multiple is quoted. The type
page stays (it lists everything of the type); the hub is the curated landing page. Measure Search Console impressions for "pokemon upc"
and clicks on the hub a week on (20 Nov).

## 2026-11-13: one horizontal in-page ad block in place of the side rails

Owner: with the side rails off (the side rails were switched off earlier on 2026-11-13), replace them with ONE bigger, subtler, horizontal ad block inside the page that looks native: the site's own
dashed `.ad-box`, a small "Ad" pill, six larger tiles (172px pictures, the logo word, two title lines, price and "View"), eBay's and TCGplayer's taking
turns, eBay first, scrolling sideways when the column is narrower (`.scroller`). No pop-up, nothing fixed, no side space.

- **Where, once a page** (`components/InlineAds.tsx`): the region home between sections (where the TCGplayer strip was), below a product page's "More
  from <set>" and below a set page's grid, never beside a buy button or above a price; every other region page gets it from the layout directly above
  the footer. The pre-footer eBay strip, the pre-footer TCGplayer strip and `TcgplayerStrip` are gone (replaced, so a page has one such block). The
  page's own eBay strips, the quick view's mini pair and the in-feed tiles are unchanged; the in-feed tiles still start past the 6th listing.
- **Browser only, CLS 0:** the server HTML holds an empty box of the block's height; tiles are fetched (the sealed feed the strips share, CDN-cached) and
  drawn when it nears the viewport; under three tiles the box is removed. The phone dock stays and yields to the block (`[data-ad]`).
- **Paid links:** eBay and TCGplayer only (no Amazon in the block); `rel` sponsored; placements `listings-inline` and `tcgplayer-strip-inline` (the side
  placements are removed). Never a store row, best price, deal or alert. `tests/side-ads.test.ts` pins it. The rail code (`SIDE_RAILS`, the two rails) is deleted.

## 2026-11-13: A bot on /go is sent on unrecorded and untagged

Found while checking why earnings fell: Vercel shows 30,819 `go_click` events for 6 to 12 November against 3,990 the week before
(about 500 a day until 9 November, then 3,740, 12,436 and 12,018 on 10, 11 and 12 November), nearly all `product-table`, from more
"devices" than the site had visitors. A crawler that ignores robots.txt and sends a browser's User-Agent was opening every /go link;
the same days Impact counted thousands of TCGplayer clicks with no sales on the card sites. The old check in `src/app/go/route.ts`
only looked for "bot" in the User-Agent. `/go` now uses the card sites' rule (`src/lib/bot-click.ts` `looksLikeBot`: no User-Agent,
a crawler's name, no Accept-Language or no Sec-Fetch-Mode): such a request is still redirected, but no event is recorded and a
TCGplayer link goes to TCGplayer's own page instead of our Impact link (`untaggedDest`), so the network never counts it as our
click. The rule may only mark obvious bots; a person is never refused a link. `tests/click-events.test.ts` pins it. Check after the
next release that `go_click` is back near `buy_click`'s TCGplayer and store count.

## 2026-11-13: the price alert button is in the quick view too

Measured 6–12 Nov: 2,735 of 5,092 buy clicks started in the quick view (`quickview-table`), against about 1,000 from the product page, and the "Email me when the price drops" button (2026-11-12) was on the product page only; it had no taps in its first day and a half. Most visitors compare in the panel and never open the page. The quick route now sends `alert` (the service's site key, the product id, the region's lowest in-stock store price and its market) and `QuickView` draws the same `PriceAlertForm` above its footer link: a button, the form opens in place on a tap, never by itself (no pop-up inside the pop-up). A response the CDN kept from before has no `alert` and draws nothing. `QuickView` takes the site key from the route, never from `lib/alert-feed.ts`, which reads files. `tests/quick-view-alert.test.ts`.

## 2026-11-13: the home pages are trimmed: no Premium promo, no "how it works", no guides list; ten products

Owner: "get rid of Dex Compare Premium from the homepage. No point crowding all the spot on the homepage … how it works as well … the guides,
we probably don't need that as well … fill it with more actual product details."

- **Landing page** (`app/(site)/page.tsx`): the Premium slides, the "how DexCompare ranks stores / How it works" paragraph and the "New Pokémon TCG
  set guides" list are gone. "Most stocked in <region> today" is ten products, two rows of five (ten rows on a phone), from the same pool
  (`lib/picks.ts` `PICK_SLOTS`, the region's newest in-stock booster boxes and Elite Trainer Boxes, up to sixteen); the second row's photos load
  lazily. The hero, the hot buttons and "Popular right now" stay.
- **Region homes** (`app/[region]/page.tsx`): the Premium slides, the "New Pokémon set guides" section and "How DexCompare works" are gone; the
  product rails, deals, latest sets, the market report, the set index, the summary and the FAQ stay.
- **Nothing is deleted from the site.** Premium stays live at `/premium` (header, account menu, product pages), how it works is on `/about`, and
  the guides are on each region's guides index, linked from the header, the sidebar and the landing page's "Buying guides" button. This reverses
  the 2026-11-03 "newest guides one hop from the landing page" link block; the guides stay in the sitemap.

URLs, titles, metadata, h1s and JSON-LD are unchanged. Released with `[deploy] [urgent]` in the merge subject, as the owner asked.

## 2026-11-13: the minimal look: one navigation, a hero of words and a search, products first

Owner: "we're making things too complicated, and before it was simplicity that was driving it … get rid of the products on the hero …
cull the features that we show and all the display aesthetics … we can be minimalistic, dynamic, aesthetic and smooth without having
everything there", and of the ads, "I don't know if it's best practice". A review of every page type, then this. It builds on the trim
above (same day) and reverses the 2026-11-08 featured cards in the hero.

- **One navigation.** The desktop sidebar (`SideNav.tsx`, deleted) repeated the header's menus down the left of every page. The header is
  the site's only navigation now: five sections (Deals, All sealed, Sets, Pokémon, Guides), each with its menu, the search with the row's
  spare room, Premium, region, cart. Stores and the weekly chart moved into the Guides menu, both sale pages lead the Deals menu in
  season, and the All sealed menu lists eight sets (as the phone menu does), so no page lost a site-wide link: compared link by link on 28
  pages, only home-only blocks' links left the three region homes. eBay's sponsored link is out of the header: no ad in the navigation.
  The page is one centred column, 1200px (`max-w-page`; it was 1440px beside a 240px sidebar).
- **The hero has no product, on the landing page and on every region home** (`components/home/Hero.tsx`): the same h1, one line under it,
  the search, the region row and six ways in (booster boxes, ETBs, bundles, pre-orders, deals, all sets), centred, on a ground of two
  CSS gradients. The open pre-order hub is its one pill. `HeroCards`, `SoftHeroCards`, `HeroSparks`, `HypeNow` and `CreatorsCornerBadge` are
  deleted, not hidden.
- **A region home was twenty blocks, one after another; it is six.** The hero; ONE shelf, "In stock today", whose lists (booster boxes,
  Elite Trainer Boxes, deals, pre-orders) sit behind tabs (`Tabs.tsx`: every panel is server-rendered and stays in the HTML, a tab only
  chooses which shows, no request); the latest sets; the weekly email; the page's one ad block; then the reading matter (this week's
  prices, the seven regions compared, every set, today's summary) as closed `<details>` with their `<h2>` in the summary (`Fold.tsx`),
  with the questions and the other TCGs under it. Gone from the page, each still one click away: the creators badge (Guides menu,
  footer), the type chips (All sealed menu), the pre-order and sale cards (the hero's pill; the strip under the header), the hype buttons
  (Pokémon menu), both eBay strips, the older-sets rows (Deals menu, "Older sets in stock") and the reviews row (the footer's).
- **List pages show products first.** A type page's intro, facts table and summary, and a set page's sentence, per-pack strip and summary,
  sat between the headline and the grid; they are under it now (folds, or the page's "About"). The set header lost its box.
- **The product card** is the photo, the name, one stock line ("In stock · 12 stores") and the price, with the per-pack price beside it
  and at most one badge on the photo (−N% under the median, else "Below MSRP"). No frame, type pill, series line, second stock line or
  "Compare N prices" cue. It is still one link with the same `data-qv*`, so the quick view and its buy rows are untouched, and so is the
  product page (the page that earns) apart from the missing sidebar.
- **Ads: the trade-off.** A page keeps ONE in-page block under what the visitor came for, the list pages' in-grid strip and the phone
  dock. The header link and the region home's two strips are gone. Measured before deciding: rails and banners had 163 eBay clicks and no
  sale in the week to 12 November; the earnings come from the product page's and the quick view's rows, which did not change. Recheck
  clicks and earnings per placement on 19 November; if the home's strips earned, one comes back under the shelf.
- **Motion is CSS only** (`globals.css`, "Motion."): the hero's parts rise in turn on load (the h1 moves 10px but is never transparent, so
  the largest paint is not held back), sections rise as they scroll in only where the browser ties it to the scroll position
  (`animation-timeline: view()`), tabs and folds fade in, the header takes its line once the page moves under it. Transforms and opacity
  only, nothing in the layout moves, all of it off for `prefers-reduced-motion`. No animation library, no scroll listener, no observer.
- **Found on the way, and fixed: every region page was wider than a phone's screen.** A visually hidden label inside a sideways scroller
  that is not positioned is not clipped by it and counts toward the page's width. On a 390px phone the layout was 962px wide on every
  region page once the ad block's tiles loaded, and 658px on a product page from its first paint, so the page slid sideways and the buy
  bar's and the dock's buttons were off the screen. `:where(.scroller, .overflow-x-auto, .overflow-x-scroll) { position: relative }`:
  390px on every page now. The other sites using this block have the same fault (a separate thread has them).
- **Measured, old build against new, same data** (US region; phone 390px, desktop 1440px): the region home's page height 24,409px →
  6,539px on a phone and 13,588px → 4,464px on a desktop; its HTML 450,857 → 364,046 bytes, elements 2,121 → 1,639, links 427 → 350,
  first-load JS 155 → 139 kB. Landing page: 4,755px → 3,904px on a phone, 165,028 → 138,938 bytes, 895 → 714 elements. A type page 1,916
  → 1,604 elements, a set page 1,347 → 1,180, the product page 2,512 → 2,376 (its JS unchanged at 145 kB).
- `tests/minimal-look.test.ts` pins the hero (no product, no ad, no script), the shelf (every panel in the HTML), the folds, the region
  home's order and outline, one h1, valid JSON-LD, and the motion rules; `shell`, `shop-menu`, `black-friday`, `side-ads`, `hot-ui`, `geo`
  and `base-components` are updated for the new markup. MTG Compare and YGO Compare take the same look the same day.

URLs, titles, metadata, h1s and JSON-LD are unchanged (compared field by field on 28 pages against the build before). Released with
`[deploy] [urgent]` in the merge subject, as the owner asked.

## 2026-11-13: "+ I own this" has its padding: the collection's button and link carry their class's weight

Found while checking the minimal look, old build against new (Lighthouse, then a walk of the product page). The redesign changed
nothing here: the fault is as old as the collection. `vault.css` wrote the button as `:where(.ce-vault-btn)`, which weighs nothing,
and Tailwind's preflight styles a bare `<button>` (padding 0, the parent's size and weight) and a bare `<a>` (the parent's colour):
one element out-weighs a `:where()`. So "+ I own this" and "Share my collection" drew with no padding, their words against the
border, at 16px and weight 400 where the file asks for 14.4px, 14px and 700, and "See my collection →" was the text's colour, not
the accent. The two rules are written with their class now (`.ce-vault-btn`, `.ce-vault-link`). Measured on a fresh build: the
button is 111.8×40px with 14.4px of padding (it was 91.2×40px with none), and the link is the accent, which reads at 4.5:1 or
better on the page's ground in both themes.

`tests/vault.test.ts` reads the reset from `tailwindcss` itself and the elements from the components' markup, and fails on any
`:where()` rule in `vault.css` that the reset beats (six lines on the old file). `cart.css` is written the same way and is left
alone: its add button is an icon, where the lost padding and size show nothing, and its class's weight would out-rank the
`text-muted` the price rows put on it. MTG Compare and YGO Compare took the same fix the same day; the file is also on Gundam, Bandai, Lorcana,
Cyberpunk and SportsCardCompare, which this change did not touch (reported). No deploy marker: it rides the next release.

## 2026-11-14: A/B tests in the quick view: three 50/50 splits, 20 November to 3 December

The owner (2026-11-14): "we need to do some A/B testing to determine what is the best way for us to earn more revenue". Measured
first, 7-13 November: 4,790 visitors, 4,595 buy clicks, 2,437 of them (53%) inside the quick view; TCGplayer 485 clicks, eBay 640,
Amazon 293, and about two in three clicks to stores with no programme. TCGplayer earned A$0.73 a click here and eBay A$0.13 (30
days to 11 November).

**Where: the quick view only** (`src/lib/ab.ts`, `src/lib/ab-client.tsx`). The panel is drawn in the browser after a tap and is
in no page's server HTML, so a split there needs no cookie on the server, no second URL and no cache key, and changes nothing a
crawler reads: every page, title, link and price in the HTML is the same for everyone. The product page's own table always draws
the control (`tests/ab.test.ts` fails if a page starts a test). The visitor's three coin tosses live in their own `localStorage`
(`ab1`); a browser that keeps nothing is left out.

**The three tests**, independent, each 50/50:

- `order` (US only, where TCGplayer's row is a real US$ offer): eBay's row then TCGplayer's (the control, the owner's order of
  2026-11-06), against TCGplayer's priced row first, eBay's under it. Both stay pinned above the stores; "Best price" and the
  stores' order do not move.
- `mini` (phones only): the small eBay + TCGplayer pair under the price rows (the control, since the calm palette of
  2026-11-12), against above them, as on a desktop.
- `cta` (everyone): TCGplayer's priced row's button says "View deal" (the control), against "Buy now". "View on TCGplayer" was
  tried and dropped before it shipped: the wider button cut the store's name to "TC…" on a 390px phone.

**What is counted.** `ab_seen` once a visit when a quick view shows its prices, then, once a visit each, `ab_paid` (a click on
any link that pays) and the kind of link: `ab_tcg`, `ab_ebay`, `ab_amazon`, `ab_store`, `ab_mini_tcg`, `ab_mini_ebay`. One
property, `k` = `<region>:<order><mini><cta>` (`us:ab-`; `-` where a test does not apply to the visit), because Vercel keeps two
properties and its API cannot cross them. Counts are visits, so each result is a share of the visits that saw. `buy_click` is
unchanged and still counts every click.

**Fixed dates, decided before any number is seen.** Nothing is split or sent before 20 November 00:00 UTC, so the 19 November
rechecks of the 12-13 November redesigns read an untouched site, and nothing from 4 December 00:00 UTC: fourteen whole days, two
of each weekday, Black Friday inside both arms alike. No stopping early on a good-looking day. The read: `order` and `cta` on the
share of visits with a TCGplayer click, `mini` on the share with any paid click, two-sided two-proportion test, p under 0.05; for
`order` the eBay clicks lost are set against the TCGplayer clicks won at each network's own earnings per click for the fortnight.
A test that does not reach p under 0.05 keeps the control. RiftCompare's earnings refresh reads the events for DexCompare and MTG
Compare (its `lib/earnings/ab-test.ts`) and the Monday report and Empire HQ show them. A winner ships as an ordinary change to
every visitor, then to the other card sites. No deploy marker: it rides the next release, well before the 20th.

Not tested, on purpose: the price alert button (its own recheck is 19 November), anything that hides, delays or re-ranks a store's
price, a pop-up, and Amazon without a price. YGO Compare (362 visitors, 74 buy clicks that week) is too small to split.

## 2026-11-14: A polish pass: focus rings, chips, the empty search, the phone menu's title, an empty price history

The owner asked for the sites to look better and feel friendlier, without review. The pages were walked as a first-time visitor on a
390px phone and at 1440px, in both themes (home, a region home, the full list, a set, an in-stock and a sold-out product, a search
with and without results, the 404, the phone menu), with the page width, tap targets and text contrast measured by script. No page
was wider than the phone and no text was under 4.5:1 in either theme (only the eBay and TCGplayer marks' own letters are, and they
are logos). What was found and changed:

- **The focus ring squared every pill.** `:focus-visible` set `border-radius: 6px` after the utilities, so a keyboard turned each
  round button, chip and search box into a 6px rectangle for as long as it was focused (measured: 9999px to 6px). The ring now
  follows the element's own corners; a bare text link keeps the soft 6px through a `:where()` rule that weighs nothing.
- **Chips.** `.chip` is a 20px radius instead of 9999px: a one-line chip is the same pill, and a chip whose words wrap on a phone
  (a guide's whole title under "Keep exploring") is a soft rectangle, not a stretched lozenge. On a touch screen a chip is 40px
  tall (the set and type chips were 32px); a mouse keeps the compact row. Chips, the hero's ways in and the set tiles give a
  little under a press (a transform, off for reduced motion).
- **A search that finds nothing** said "Nothing matches those filters. Try fewer words, another set, or every type." to someone
  who typed a word and used no filter, with "Clear filters" twice, a thumb apart. It now names the search ("We couldn't find
  "zzqqxx"."), says what to try in one line, has one clear button ("Clear the search" when nothing else is set) and, under the
  eBay unit, three pages every region has (sets, deals, releases: the header's own links). The eBay unit is the same markup in
  the same place (the count row keeps its 44px; the two lines above it are one line each, as before).
- **The phone menu's title** read "DexCompare Unite…". It is the flag and the region's name now, never cut; the mark beside it
  says whose menu it is.
- **"Price history" over nothing.** A product with a month of snapshots but under two days in stock drew the heading and no
  chart. The chart's place now says so in one line (how many snapshots, that no store had it in stock, that the history starts
  when it is back). Under `MIN_DAYS` there is still no section at all. The h2 is where it was.
- **The best-price card's last line** began mid-sentence ("up to $160.99 — you save …"). It reads "Stores ask up to $160.99 —
  you save …"; the figures are the same.
- **Small things.** The region hero's line of facts breaks where we choose on a phone (the second dot ended the first line on
  its own); the hero's pill and Christmas line are 40px targets (29px); a section's "See all →" is a 40px target without moving;
  the list's Set and Sort selects have their own chevron, set in from the pill's curve; a disabled button shows it.

**Not changed, on purpose.** No paid link, ad block, pinned eBay / TCGplayer / Amazon row, affiliate tag or placement name was
added, removed, moved, reordered, restyled or reworded, and the quick view and its A/B tests (`lib/ab.ts`) were not touched: the
price rows' classes (`.or-*`), which the quick view shares, are as they were. No URL, redirect, title, description, canonical,
robots, Open Graph, JSON-LD, h1 or h2 changed: fifteen pages' server HTML were compared field by field against the build before,
with every `rel="sponsored"` link and every price row byte for byte the same. So the 19 November recheck of clicks per placement
reads the same placements as last week. No new colour, block, font, library or client script.

**Seen and left** (reported to the owner): on a 390px phone a price row cuts the store's name ("Larry'…") and its per-pack and
shipping notes ("≈ $… + $14…") because the button's column sets the width of the name's; fixing it re-lays the rows the quick
view's tests run in, so it waits for 4 December. The store thumbs are 20×16px (the owner's call, 2026-11-13). A product URL that
404s is drawn by Next's error shell without the theme script, so a visitor who chose the light theme sees that one page dark.

`tests/polish.test.ts` pins the focus rule, the chip, the empty search, the chart's line and the menu's title. No deploy marker:
it rides the next release.

## 2026-11-14: Indexing round: the product page reads every store, Pokémon hubs get words, products link their neighbours

Search Console still calls the hubs "Crawled, currently not indexed", and on 14 November 2 of 20 sampled sitemap URLs were indexed.
Measured before choosing, on a local production build of today's data and a crawl of all 1,842 sitemap URLs: every URL answers 200,
none is noindex, every canonical is its own, hreflang is reciprocal, and there is one h1 a page. The 10 November work holds: a type
hub is 367 KB with 2,600 characters of prose, a set hub 315 KB with 3,000, a product page 424 KB with 4,800 and a Product +
AggregateOffer block. Three things were still wrong.

- **The product page lost stores, and sometimes the cheapest one.** `productPage` (`lib/data.ts`) read `take: 80` offers with no
  order. 89 product pages (US and Canada's most-stocked boxes, ETBs and bundles, the top of the sitemap) have more than 80 listings,
  up to 136, so each kept 80 arbitrary stores: 1,126 in-stock rows were missing, and on 23 pages the cheapest in-stock store was
  one of them. Delta Reign Booster Box said "from $169.97 at 58 US stores" in its title, best price, quick view and JSON-LD while
  its hub card and its own FAQ said $168.99 and 73 stores; Chaos Rising ETB said $66.99 against $49.99. The read is now ordered (in
  stock first, cheapest first) before a cap of 200 (`PRODUCT_OFFERS_TAKE`), so every store is a row and the page agrees with the
  import's counts. `setOfferGroups` (the pre-order pages, 40 a product) is ordered the same way. The cost: those 89 pages grow by
  about 1.4 KB a store (lean rows); the heaviest went from 435 KB to 509 KB, the median product page from 349 KB to 355 KB. The
  quick view, the share image and the widget read the same loader and are right now too; nothing in the quick view's own code,
  its paid rows or `lib/ab.ts` changed. `tests/product-offers-cap.test.ts`.
- **The Pokémon hubs were the thinnest pages in the sitemap**: 146 listed, a median of 171 characters of prose. They carry the type
  hubs' data-built summary and questions now (`hubSummary`, with its FAQPage markup), in a fold under the products: 1,900
  characters at the median, different in each region. The index page says how many Pokémon it lists and which have the most
  products. The 3-product rule and the titles are unchanged. `tests/pokemon-hubs.test.ts`.
- **Product pages were weakly linked.** 339 of the 850 listed product pages had five or fewer sitemap pages linking them, 133 had
  three or fewer: a type hub shows its 48 cheapest, and "More from <set>" is the same set again. "Other <type> in <region>"
  (`lib/type-neighbours.ts`) puts a type's in-stock, indexable products in one fixed order (release date, then slug) and links
  the three on either side (at either end the window slides inward, so the newest box never links a 2014 one), so each is linked
  from six other product pages, three at the two ends, instead of every page linking the newest sets. Plain links with the import's lowest price and store count, no photos, about 2.5 KB; on an in-stock product with no set
  the links sit under the existing "More <type>" rail. After: 107 pages with five or fewer, 32 with three or fewer, the median
  7 to 11 (counting sitemap pages only). `tests/type-neighbours.test.ts`.

Looked at and left: the sitemap's `lastmod` is the import time on every data page (the data files carry no per-product change
time, and the prices do change with each import); guides share a title across the four indexed regions (hreflang covers it); the
intro counts store rows (108) where the FAQ counts the import's deduplicated stores (104). URLs, titles' wording, canonicals,
hreflang and the sitemap are unchanged. The 19 November recheck of clicks per placement will read product pages with these two
additions; the A/B tests (from 20 November) see the same rows in both arms. No deploy marker: it rides the next release.

## 2026-11-14: Inner pages speak the home page's language

The owner asked for every page, not only the home page, to look as calm and finished. One shared set of classes in `globals.css`
("Inner pages") now draws every non-home page, and the pages use it instead of their own one-off sizes and colours.

- **Page header, everywhere.** One headline size (`.ph-h1`, the hero's voice a step down; `.ph-h1-sm` for a product's long name),
  one line under it (`.ph-lede`), one line of facts (`.ph-meta`). Used by about, the legal pages, guides and their index, sets,
  releases, stores, tools, deals and the sale pages, the Pokémon hubs, the weekly chart, the 404 and the error page.
- **Sections** use the home shelf's heading (`.sec-h2`, `.sub-h2`) in place of six hand-written heading sizes.
- **Calm palette on inner pages.** The purple pre-order fills, the green stock-count bars and numbers on the store list, the
  red pack badges in guides and the green tint behind the product's value line are neutral now; green stays for money, the brand
  colour for the thing to press. Links drawn as tiles (`.tile`) lift slightly on hover (transform only, 200 ms, off under reduced
  motion); asides are a neutral hairline box (`.note`); small labels are the neutral `.tag`.
- **Reading pages.** `.prose-dex` has a 68-character measure, 16/17px text, a clear h2/h3 step, quiet list markers, and tables that
  scroll inside their own box. The product page's "About" uses it, and its questions fold into the same `details` rows as the hubs'
  (the answers stay in the server HTML).
- **Guide cards** take the product card's shape (picture on its plate, words on the page's ground); the 404 offers its ways on as
  chips and a wider search.

**Not changed, on purpose.** No paid link, ad block, pinned eBay / TCGplayer / Amazon row, affiliate tag or placement name was
added, removed, moved, reordered or reworded, and the quick view (A/B test from 20 November) was not touched. No URL, title,
description, canonical, robots, Open Graph, JSON-LD, h1 or h2 changed: 17 pages' server HTML were compared against `main` (title,
meta, canonical and hreflang, JSON-LD, h1/h2, the set of internal links, every `rel="sponsored"` link with its words, every
word of text) and are identical. So the 19 November recheck of clicks per placement is unaffected. No new colour, font, library
or client script; no revalidate or data read changed. No deploy marker: it rides the next release.

## 2026-11-14: Paid ad visits tag their affiliate clicks (`fbad`)

Owner: "with the ads, we got to make sure that we keep track to see if they actually are giving us ROI." The A$35 Meta
test (14-21 Nov, US) sends visitors with `utm_source=facebook&utm_medium=paid&utm_campaign=dex-test-2026-11`. A sale
carries back only its click's sub-id, so `lib/paid-visit.ts` (the same file as RiftCompare's and the card engine's)
remembers a paid landing for the tab and adds `-fbad` to the `customid` / `sharedid` / `subId1` / `ascsubtag` of every
affiliate link that visitor opens; only the value is edited, the rest of the URL stays byte for byte. Organic visits
are untouched. RiftCompare's earnings dashboard ("Ad tests") sums the `dex-…-fbad` sales against the ad's spend.
`SiteAnalytics` now keeps `utm_source`, `utm_medium` and `utm_campaign` (nothing else) so Vercel can count the ad's
visitors; search text is still dropped.

## 2026-11-14: The price rows' cart button says "Add to cart"

The owner, opening the price rows: "there needs to be an add to cart button ... right now, it just sends it to the site". The
cart button was already on every store row, but as a bare grey cart icon on a computer (lost on the tinted best-price row) and
as small coloured text on a phone, so it read as decoration. `CartAddButton` now carries its words by default ("Add to cart",
"In cart" once added; "Add" beside the icon below 640px where a row has no room), with a firmer neutral border, and the phone's
text button (`inline`) is drawn as a bordered button (`cart.css`). Neutral, never a new colour: the buy button stays the one
filled action and the calm three-colour rule holds. Nothing else moved: which rows can be added (open store rows, eBay and
Amazon with a live price; never a marketplace or a search row), the line's buy link and its affiliate tag, the row order, the
buy button and every placement are unchanged. A caller can still ask for the bare icon (`label={false}`).

The quick view gets the same labelled button (owner, 2026-11-14: "there needs to be [one] on the quick view pop-ups"),
over the A/B freeze on his say-so. Its tests (20 November to 3 December) start after this ships and the button is the same in
every arm, so the arms still differ only in what each test changes; the paid rows' order and wording are untouched.

### 2026-11-14 — On a phone, a price row's two buttons get their own line

With "Add to cart" beside the store's button, a phone row's second column took the store's name down to one letter ("T  BEST
PRICE" on the cheapest row). Below 640px a full row is now name and stock, price, host, then the cart button and the store's
button side by side at full width (`globals.css`, after `.or-act`). The name keeps the whole row and the cart button says "Add to
cart" in full. Lean rows, the order of rows and every paid row's wording are unchanged.

## 2026-11-14: Inner-page redesign reviewed; the creators page and the two shared store pages join it

An independent review of today's design work (#214 polish, #216 inner pages) against a build of the commit before it
(62165d2), at 390x844 and 1440x900 in dark and light: 23 URLs' server HTML (every page type, three product pages, 404)
kept their title, meta description, robots, canonical, hreflang, Open Graph, JSON-LD, h1, h2s, internal links and words;
the only differences are #215's (every store read, so store counts, new "Other <type>" links and the Pokémon hub FAQ).
14 page types in both themes: no horizontal overflow, no layout shift over 0.01, no console or hydration errors, focus
visible, no new text under 4.5:1 (the TCGplayer logo's blue word was under it before too), and the hover lift is off under
reduced motion. Sitemap (1,842 URLs, a 60-URL sample all 200 and indexable), robots.txt and the 404 status are sound.

What this entry changes, the pages #216 left in their old look:

- `/creators`: the hero is the inner pages' header (eyebrow, `ph-h1`, `ph-lede`, the same two buttons) instead of a framed
  box with blurred brand and spark blobs and three tilted gradient placeholder cards; "love" is no longer brand-coloured
  (the brand colour is for what is pressed); the tipping box is a `note` with a neutral icon instead of a spark gradient;
  the open-spot tiles' icon is neutral and their hover no longer tints; "Option N" labels are plain eyebrows; section
  headings use `sec-h2` / `sub-h2`.
- `/how-we-pick-stores` and `/list-your-store`: the page draws the h1 (same words) through `.prose-dex h1`, and the shared
  component, which every Compare Empire repo carries byte for byte, is called with its own `showTitle={false}` instead
  of drawing a hand-sized inline h1. The component file is unchanged.
- `.gc-thumb` (guide cards) moves in 200 ms, not 300, inside the 120 to 220 ms motion rule.

No paid link, ad block, placement name, affiliate tag, row order, URL, redirect, title, meta description, canonical,
robots, Open Graph or JSON-LD changed, and the quick view is untouched, so the 19 November clicks-per-placement recheck is
unaffected. Premium and sign-in keep their look (Premium is a sales page; changing it is the owner's call).

## 2026-11-14: the one ad block moves up under the shelf

Owner: eBay clicks dropped right after the minimal redesign and he asked for eBay ads back on the home page. The home pages' one native ad block (eBay and TCGplayer, labelled Ad) had been pushed to the very bottom, under the sets, and the landing page had none; the landing page now draws it (in the visitor's region) under its products. It now sits directly under the product shelf. Still one block a page, still browser-only with its height reserved, no pop-up, no rail, quick view untouched, same placements and customid tags. Click numbers by placement were not readable from the build container; the 19 November recheck stands.

## 2026-11-15: /go counts only a click made on our own pages

The 13 Nov guard cut the crawler's go_clicks from about 12,000 a day to 2,835 on 14 Nov, but that is still more devices clicking (1,381) than the site had visitors (632): 2,383 of the clicks were Chrome on a Mac, spread across the US, Germany, France, Brazil, Singapore, India and Hong Kong, about one per store. It now sends a full browser's headers, so `looksLikeBot` also reads `Sec-Fetch-Site`: a `/go` link exists only on our own pages (no email, feed or widget carries one), so a person's click is `same-origin`, while a collected URL opened directly is `none` and one followed from elsewhere `cross-site`. Those are sent on unrecorded and untagged, as before; an absent header changes nothing. If a crawler ever drives real clicks inside a page this will not catch it; the measure is go_click devices against visitors.

## 2026-11-16: Dex Premium gets real value: no banner ads, a year of collection history, a spreadsheet export

Owner: Dex Premium "had nothing". It held back-in-stock alerts, 200 alerts and a watch list, and said it removed no ads. Members now also get: no banner ads (the inline eBay/TCGplayer strips and the phone dock; `html[data-adfree]`, set before first paint from the cached membership and re-checked hourly by `AdFreeSync`), a 365-day collection value history with a line (free keeps 60 days), and a CSV export of the collection. All client-side, no new backend, no cost. Rules kept: the cheapest price and the store order never change, price tables and their paid rows stay (so the 20 Nov to 3 Dec quick-view A/B is untouched), no pop-up (the free collection page shows one inline line linking /premium), one CDN copy of every page.

## 2026-11-16: An all-nines placeholder price is not "in stock" (Data Quality audit)

Audit of the committed public data (offers.json, 16 Nov): 24 in-stock store rows sat at US$999.99 or US$9,999 (a store hiding a product it cannot sell: a A$9,999 Battle Partners booster box next to A$155 ones; MTG Compare has the same 24). The existing high-outlier rule skips types and old sets on purpose (out-of-print boxes really do ask 3x), so these survived. `demotePlaceholderPrices` (importer.ts) writes a store row at 99999, 999999 or 9999999 cents as sold out when the market median is under a third of it, or, with no median, when it is US$9,999.99 or more. The row and its price stay on the page, as sold out. It runs before `dropLowOutliers`, so later medians no longer count it. A real ask near the market's, or a lone US$999.99, is kept. Not touched: the rows from stores unread for 72 hours, which the page already shows as "Not checked recently" (6 stores on Dex, 6 on MTG on 16 Nov).

## 2026-11-16: Rows test: does listing every store bury the clicks that pay? (Logical / business strategy team)

Question (owner): the more stores we list, the fewer people may click our paid links, so store count could cost money. Evidence so far is only correlational: Dex buy clicks to payers (eBay, TCGplayer, Amazon) were 23%, 29%, 28%, 29% in the four Sydney weeks to 15 Nov (Vercel `buy_click` retailer values, matched by name), and by market the long-store-list markets (UK, CA) show the lowest payer share, but those markets also have no priced TCGplayer or Amazon row, so nothing can be concluded without a test. Since 2026-10-24 (owner: "I want it to be all there visible") every store row is drawn (`VISIBLE_ROWS` 1000).

Test (`lib/rows-test.ts`, `rows-test-client.tsx`, `tests/rows-test.test.ts`): on the PRODUCT PAGE's price table only, 20 Nov to 18 Dec (moved from 17 Nov so the 19 Nov rechecks read an untouched site), 50/50 by a coin in localStorage `rt1`. A: every row (today). B: the pinned rows (eBay, Amazon, TCGplayer) and the cheapest five stores; the rest behind the table's own "Show N more stores" row, one tap away. Only tables with nine or more stores are in the test, so every visit counted could have seen a difference. Cheapest price, order, wording and every pinned row are untouched. The server HTML is the control for everyone; arm B collapses after the page runs (no cloaking). Never the quick view (its tests run 20 Nov to 3 Dec) and never the pre-order page.

Events, one property `k` = `<region>:<arm>`, each once a visit: `rt_seen`, `rt_paid`, `rt_store`, `rt_more`. Primary: rt_paid / rt_seen. Guardrail: (rt_paid + rt_store) / rt_seen must not fall, because affiliate stores pay too. Decide at p < 0.05 two-sided after the full four weeks, never early; no verdict = A stays. Revert B if guardrail visits fall more than 5% with p < 0.1. No spend, no deploy marker: it rides the next release.


## 2026-11-16: A small unpriced "Also on Amazon" link under the product table

The 2026-11-12 rule (Amazon row only with a real price) took Amazon buy clicks from about 40 a day on Dex (about 100 across the sites) to
zero on 13 Nov, and Amazon earnings with them (US$7-12 a day at the 7-12 Nov rate). Not a row: one line under the product page's price table,
"Also on Amazon", only where Amazon sells the item (a known ASIN, else a type Amazon carries), unpriced and labelled paid, hidden when the
priced row shows. Never the quick view (A/B window 20 Nov-3 Dec), never pinned, best, a deal or an alert; the shared region tag, placement
`amazon-below-table`. Read clicks per day against 7-12 Nov. `tests/paid-rows.test.ts` pins it.

## 2026-11-17: "Check on Amazon" is a row again, an ordinary last one

Owner: "I don't really see any Amazon prices on DexCompare or any of our other sites... even if there are no Amazon prices available,
we should have an option to check on Amazon in our price rows." The priced-only rule (2026-11-12) had left the product page with no
Amazon at all, and the 2026-11-16 line under the table was too quiet. Now `amazonRow` returns the unpriced search row (the item's own
page where an ASIN is known, else a search) whenever the region has an Amazon tag and the type is one Amazon carries: an ordinary row
at the END of the list, on the product page AND the quick view (before the A/B freeze of 20 Nov, so the baseline includes it), labelled
"Check on Amazon", affiliate-tagged with the shared region tag, never pinned above the stores, never ranked, never the best price. A
priced Amazon row still pins as before. The separate below-table line is removed (it would duplicate the row). Read Amazon clicks per
day against the 7-12 Nov baseline of about 100 a day.
## 2026-11-16: Dex Premium funnel events, and what the first six days showed

Read from RiftCompare admin (Accounts, DexCompare tab) on 16 Nov, six days after launch: 0 members signed in via Dex, 0 trials, 0 paid, 2 alert emails (price alerts, not Premium). Dex Premium had no event tracking, so page views and button clicks were unknowable. Added GA4 events (`premium_corner_click`, `premium_view`, `premium_trial_click`, `premium_checkout_open`; `trackPremium`) so the next read has a funnel. Verdict for now: keep (no running cost, shared Rift account and Stripe plans), do not build more until `premium_view` shows how many people reach the page.

## 2026-11-17: booster packs on the region home

Owner: the front page "feels like it's just the booster boxes". The shelf gains a "Booster packs" tab (loose and sleeved packs taking
turns, newest set first, up to eight, each at its own per-pack price; `homeRails().packs`), and the hero's fourth way in is "Booster
packs" (`/type/booster-packs`) in place of Pre-orders, which stays a shelf tab, the hero pill and a header menu entry. No pack count is
claimed and no box price is divided. The pack type page, `/cheapest-packs` and their sitemap entries already existed. Homepage only: the
quick view, its paid rows and wording (A/B freeze 20 Nov to 3 Dec) are untouched.

## 2026-11-17: Moving to dexcompare.io

Owner (17 Nov): Google has one Dex page indexed; buy dexcompare.io, make it the main address, and redirect dexcompare.app to it. This is
the owner's one explicit exception to "hosts never change again". Why a new host can help: Search Console's picture of dexcompare.app is
~6.7K dead or rejected URLs from the singles site (836 of the newest 1,000 "crawled, not indexed" are old /card pages), a popunder period
(16 Jun to 29 Jul), 1,067 server errors (Sept) and a dead www (26 Oct to 7 Nov), re-read at about 7 smartphone fetches a day. Fresh hosts
on the same engine were indexed within days (ScentCompare 1.05K in five days; Dex itself in June). Nothing on today's pages was found
wrong: 200, self canonical, indexable, the same HTML for Googlebot.

- `CANONICAL_HOST` is `dexcompare.io` (`src/lib/site.ts`); every canonical, hreflang, sitemap, JSON-LD and OG URL follows SITE_URL. Any
  old host in `NEXT_PUBLIC_SITE_URL` still means dexcompare.io (`OLD_HOSTS`).
- `next.config.js` 301s every page of dexcompare.app, www.dexcompare.app and www.dexcompare.io to the same path and query on
  dexcompare.io, in one hop, before every other rule. `/api/*` is NOT redirected on the old hosts: eBay's account-deletion endpoint is
  registered at dexcompare.app and a POST is not followed through a redirect; Rift's ops check reads `/api/browse` there.
- Vercel (dexcompare project): dexcompare.io serves Production, www.dexcompare.io 308s to it; the .app domains stay attached (the code
  redirects them). Registered at Vercel 17 Nov 2026 for US$14.99, auto-renew OFF (owner), expires 17 Nov 2027: decide by Oct 2027.
- Outside the code: Search Console Domain property for dexcompare.io + sitemap + Change of Address from dexcompare.app; Bing site move;
  IndexNow from the new host; Rift's sister-alerts and sister-premium accept both origins; Google sign-in client gets the new origin;
  GitHub variable `DEXCOMPARE_SITE_URL` = https://dexcompare.io.
- A/B quick-view tests start 20 Nov and keep arms in localStorage, which is per host: the move lands before they start, so no visitor is
  split across hosts mid-test.
- Rollback: set `CANONICAL_HOST` back to dexcompare.app, swap the two hosts in `OLD_HOSTS`, and point the redirect at dexcompare.app.
  `tests/host-move.test.ts` pins the redirect.

## 2026-11-17: Sitemap lastmod is the day a page changed (audit fix, ported from MTG Compare #143)

Bill's SEO audit (17 Nov) asked for a lastmod that reflects a real change, "not every build". Every product, set and type URL
carried the market's last import time, so all of them said "changed today" twice a day: a date crawlers learn to ignore, and a
wasted signal on a site Google crawls about seven pages a day. Now a product's lastmod is the last change-point in
`data/public/price-history.json` (the day its cheapest in-stock price or its in-stock store count last changed), and a set or
type page takes the latest day among its products (`sitemapChanges`, `src/lib/sitemap.ts`). A page the history has no date for
keeps the import time; in `db` mode nothing changes. Shipped urgently with the dexcompare.io move (owner, 2026-11-17: "anything
that was fixed for dexcompare do it urgently").

The audit's other points, checked: the host split (.app, www and http in the Pages report) is closed by the move to
dexcompare.io with one-hop 301s; the 1,067 5xx are September's database outage, not current; the 5,594 crawled-not-indexed are
mostly the retired /card URLs (16 Nov diagnosis). The region boot script (lib/region-boot.ts) moves people, never crawlers; it
is the owner's every-site rule (2026-11-06) and MTG Compare, with the same script, is indexed, so it stays.

## 2026-11-17: live-check workflows follow the host move

The weekly PageSpeed check (`psi-dexcompare.yml`) and the manual probes (`verify-ads`, `probe-pages-dexcompare`, `diagnose-*-live`) still
fetched dexcompare.app, which now 301s: PageSpeed would have scored the redirect, not the page. They read dexcompare.io. The eBay
account-deletion endpoint and the `/api/browse` ops check deliberately stay on dexcompare.app (registered there; `/api` is not redirected).

## 2026-11-17: Quick view: price history at the very bottom, at most 10 rows (owner)

Owner, 2026-11-17: the price-history chart at the top of the quick view is "not even that valuable". It now sits at the very bottom of the panel, below the rows and the ad pair, and the quick view lists at most 10 rows (`maxRows`): the pinned eBay and TCGplayer rows first, then the cheapest others, with "N more listings on the full page" (the page and "See price history and details" still show everything). The Cheapest price box and the Add to cart buttons are unchanged. Paid rows, their order and wording are untouched in every A/B arm (Dex and MTG tests, 20 Nov to 3 Dec).

## 2026-11-17: Fiverr first-time-shopper review: no "Best price" on an ad, totals, a clearer cart hand-off (owner)

The owner bought a professional first-time-shopper QA review of DexCompare (10 findings). What shipped, and what did not:

- **An eBay ad is never "Best price" (F1, fix 1).** The table's eBay row carried the green "Best price" badge at $320 while the quick view's
  "Cheapest price" read $359.99 (a store): the page contradicted itself. `EBAY_CAN_BE_BEST = false` (`lib/ebay-offer-row.ts`) turns off the
  table badge, the best-price card's eBay headline and the sticky bar's eBay swap; the headline and badge always name the cheapest store (or
  TCGplayer when it is cheaper). eBay still leads the list as a labelled ad with its real price. This reverses the owner's 2026-10-11 call
  ("eBay's price counts as the cheapest if it is the cheapest"); flip the constant to roll back.
- **A total on every row that charges postage (F2, fix 2).** `ShipCell.total`: "≈ $366.94 total" (one measured rate) or "from $366.94 total"
  (postage varies), price plus the cheapest measured postage, from the same snapshot as the shipping line. Free postage says "Free shipping" only.
  The quick view's headline box carries the same line. The "Price + shipping" ranking switch is unchanged.
- **Cart hand-off (F3, F4; fix 3, 4).** The note "You pay each store on its own site. We never take payment." is the first thing in the cart drawer
  in normal-size text; "Total before postage" became "Estimated total (before postage)"; the add button's tooltip says you pay at the store.
  **Not done: renaming "Add to cart".** The owner asked for a literal "Add to cart" on every price row (2026-11-14); the hand-off is said at the
  drawer's top and on the button's tooltip instead.
- **Fewer ads above results (F4, fix 5).** The sealed list (search and filter results) no longer gets the layout's two big banners at its top
  (`OWN` in `InlineAds.tsx`): results lead; its listing strip and the query's own marketplace box follow them. The banners stay on every other
  page they were on.
- **Odd ad prices (F5, F6; fix 6).** The mini eBay strip (product page and quick view) leaves out a listing priced under 75% of the stores'
  median (the bar that already keeps a listing from being "Best price") instead of showing a US$130 tile beside a US$360 box.
- **The ad's own button (F6, F7; fix 7).** The eBay row's button is the ink `btn-ad`, as the "Shop eBay" banners'; the orange filled button is a
  store's. The row keeps its place at the top (owner's ordering rule) and its "Ad" label.
- **Tab title and description follow the quick view (F8, fix 9);** both go back on close.
- **One promo line (F10, fix 10).** The Christmas gift-guide pill waits until the Black Friday strip's window (to the day after Cyber Monday) is
  over. The CSP (report-only) frame-src gained the Google ad-quality, ad-services and tag-manager hosts the console reported; it stays report-only.
- **Menu and search focus (F7 in the report, fix 8): already supported** (`NavMenu`: hover with intent, the chevron and Enter/Space toggle it,
  arrows, Escape, outside press); the reviewer's pointer was parked over the open panel, which sat above the search box. No change.

## 2026-11-18: The return nudge, a targeted prompt for a visitor who has clicked a store (owner)

Earnings fell; the owner asked for targeted, subtle ads. About 70% of buy clicks go to stores that pay nothing. After a click on a STORE row, when the
visitor comes back to the tab (away 4 s or more, within 30 minutes), a small dismissible card ("Still comparing?", Ad) offers the page's own sponsored
eBay and TCGplayer links (read through /go by destination, copied unchanged). Once a session, 20 s or ✕ or Esc, never Amazon, no price or "best" claim,
yields to the rating card. It touches nothing in the quick view (the 20 Nov to 3 Dec A/B test is unaffected). **Measured:** half the visitors are the
control arm (localStorage `rn-arm`); `nudge_eligible` {arm} fires for both (Vercel and GA4), `nudge_shown` and `nudge_click` {which} for "on", and GA4
`nudge_paid_click` {arm, via_nudge} on every sponsored click after a store click, so this host's buy event keeps its fixed property set. Lift = paid
clicks per eligible return, on against off. Rollback: remove `<ReturnNudge />` from the root layout.

## 2026-11-18: cart checkout opens every store or none (owner)

Checkout (`openAll`, `src/lib/cart-checkout.ts`) opens one blank tab per store inside the click, and only when every one opens does it send each to its store's own tagged link. If the browser refuses any, it closes the ones that opened, visits nothing, and the drawer shows the allow-pop-ups steps and a "Try again" button. Before, the first store opened and the rest were refused, which left the visitor with one tab. Chrome 157 on dexcompare.io and on url-opener.com (the owner's model, which does the same close-and-ask) both give one tab until pop-ups are allowed for the site; with them allowed, all open. No browser API grants that permission from a click, so the steps stay.

## 2026-11-18: Home pages rank items by demand (owner: "the most popular items should be on the homepage in that order")

The owner wants every site's home page to lead with the items most likely to earn a click, revenue and a purchase. Each home list
(shelf, grid, picks, deals, pre-orders, popular cards) is now ordered by `src/lib/home-rank.ts`, the same pure file in every repo:

- **Demand**, real numbers only: each item's product page views and buy clicks, last 28 days plus the last 7 again (recent counts
  twice), from Vercel Web Analytics through RiftCompare's public `/api/demand/<site>` (`src/lib/analytics/item-demand.ts` there; top
  100 product pages a window, `buy_product` events by product where a site sends them). A buy click weighs 20 views. Log scale, so
  one runaway item cannot take the list.
- **Value**, from the item's own facts: in stock and at how many stores, a paid row with a price, the price (commission is a share of
  it, on a soft curve), a release in the last 30/90 days or an open pre-order, a price under its usual.
- `score = value × (1 + log(1 + views + 20 × clicks))`.
- **Safe fallback:** under 30 views and clicks across a list, demand is ignored and value alone decides; equal scores keep the list's
  old order. `NEXT_PUBLIC_HOME_RANK=off` (Vercel variable) turns it off without a code change.
- **No feedback loop:** the 4th slot, and every 8th after, goes to the best-valued item with no demand yet, so a new item is seen
  before it can be clicked; the 7-day weight lets a leader fall when it stops being clicked.
- **Data path, no database:** the daily data job runs `scripts/pull-demand.sh <site> <file>`, which commits the demand file to
  `main` with no deploy marker (it rides the release). That file's git history is the log of what the ranking saw each day.
- Heroes stay words, search and ways in (owner, 2026-11-13): the ranking orders the lists, it adds no product to a hero.
- Measure: buy clicks per visitor sitewide and on home pages, the week before (11-18 Nov) against the two weeks after the release;
  a demand file under 30 views for a list means that list ran on the fallback and is read apart.

Here: the region home shelf (booster boxes, ETBs, packs: the 150 in stock of each type ranked, eight shown), its deals and pre-orders, and the landing page's ten picks (feature floor first). DexCompare sends `buy_product` with every buy click, so clicks count here from day one. `apps/dexcompare-sealed/data/demand.json`, pulled by `dexcompare-sealed-import.yml`. The quick view is untouched (A/B tests 20 Nov to 3 Dec).

## 2026-11-18: The phone bottom nav, on for every phone visitor (owner)

The owner tried the bar on TCG Prices with `?bn=1` ("looks good … a bit of lag"), it was made smoother there, and he asked for it on
every site. This is TCG Prices' component (`components/BottomNav.tsx`) ported unchanged in what it does: `fixed` at the foot of the
screen with `env(safe-area-inset-bottom)`, moved by `transform` only, no address-bar arithmetic (what got Rift's 2026-09 bar deleted),
browser only, below 768px. It hides on scroll down and shows on the first upward flick; it hides while zoomed, while a text field has
focus, while the quick view, the menu, the cart drawer or any dialog is open, on a page with the buy bar (the product page), and when an
Add to cart button is in its strip. The ad dock yields to it (`html[data-bottomnav]`); the rating card, the return nudge, the Premium
corner and the cart toast sit above it while it shows.

- Dex's links are under a region: a region page uses its own, a page with none (landing, About, cart) the region the visitor picked
  (`dex-region`), else their time zone's, else the US. It never asks `/api/geo` (a function call per view). Tabs: Home (`/<r>`), Search
  (`/<r>/sealed`, whose box searches), Deals (`/<r>/deals`; also current on price moves, back in stock and Black Friday), Cart, Menu.
- `BOTTOM_NAV` in `lib/site.ts`: "on" (shipped; `?bn=0` hides it for that visitor, kept), "optin" (only `?bn=1`), "off" (rollback).
- Checked on five phone sizes (iPhone SE, 15 Pro Max, Pixel 7, Z Fold cover, landscape) and desktop with Playwright: 82 of 82 checks,
  including the quick view and never covering an Add to cart. Scroll at 4x CPU throttle: p95 frame 16.8 ms with and without it.
- A/B tests (20 Nov to 3 Dec): the bar is outside the quick view and the price rows, hidden while the quick view is open, and the same
  in every arm. `tests/bottom-nav.test.ts`.

## 2026-11-18: Creator and social campaigns can be counted, by an extra event only for tagged visits (owner)

The owner asked how to measure what creator outreach and social posts bring. Visitors per campaign were already counted
(`SiteAnalytics` keeps `utm_source/medium/campaign` on the page view); buy clicks per campaign were not, because the tag is gone
after the landing page. `lib/campaign.ts` keeps the tab's first-touch `utm_campaign` (sessionStorage) and `OutboundLink` and
`AmazonLink` send one extra `campaign_buy { campaign, retailer }` event, ONLY when the visit arrived tagged. `buy_click` and
`buy_product` are unchanged (Pro keeps two properties per event and both are used), the quick view and the A/B tests are untouched,
and an untagged visit sends nothing, so event volume barely moves. Convention for every link we hand out:
`?utm_source=<platform>&utm_medium=creator|social&utm_campaign=<handle or post>`. Earnings are not split per creator (affiliate ids
carry the placement, not the campaign). `tests/campaign.test.ts`.

## 2026-11-18: an eBay row may be "Best price" again (owner)

The owner withdrew the 2026-11-17 rule that an eBay ad is never "Best price": the cheapest row is the cheapest row, and it carries the
badge, whichever it is. `EBAY_CAN_BE_BEST = true` (`lib/ebay-offer-row.ts`): a NEW eBay listing in the stores' currency, strictly cheaper than
every in-stock store and not more than 25% under their median (`ebayMayBeBest`), takes the table badge, the best-price card and the sticky
bar; otherwise a store (or TCGplayer when cheaper) keeps it. The row order does not change: eBay, TCGplayer, Amazon, then the stores.

## 2026-11-18: Share for a deal, and guides get the share button (owner)

Owner: sharing should be easy and rewarded ("if you share … you can open Deal Finder … gives incentive"). Pages that pass `deal`
to `ShareButton` (product, set and guide pages) put half of browsers (`share_arm` in localStorage, `pickShareArm`) on
"Share · get a deal": after a share completes, a small card under the button (the visitor's own tap, ✕ to close) points to the
region's `/deals`. The other half is the control. The quick view never passes `deal`, so it is unchanged during its A/B test
(20 Nov to 3 Dec; `tests/share-link.test.ts`). Nothing is gated. Events `share { kind, arm }` (two properties, Vercel's limit)
and `share_unlock { kind }`. Read the share rate per arm after two weeks; keep the offer only if it raises sharing.

## 2026-11-18: the Amazon button is amber, and the quick view's "See full page" is a real button (owner)

Owner: the Amazon row's button was the neutral `.btn-soft`, so it read like any store's. It is now `.btn-amazon` (globals.css):
#F5A524 with #111 ink, #DC8A0B on hover, a #B7791F hairline, the same in both themes. It is the button of the priced "View deal"
row and the unpriced "Check Amazon" row (`OfferRows`), and of the Amazon button on the sold-out, pre-order and marketplace lists
(`Marketplaces`). `rel`, the tracking, the "Ad"/"Paid link" labels, the row order, prices and the Cheapest logic are untouched, and
so are the TCGplayer button and the phone eBay + TCGplayer pair's position (the quick view's A/B test starts 20 Nov). The quick view's
pinned footer link, already visible without scrolling, becomes a 44px bold bordered button reading "See full page: price history
and details" (`data-see-full-page`); it was a 42px ghost button. `tests/amazon-button.test.ts` pins both.

## 2026-11-18: a return-visit beacon, so retention has a number on every site

Owner, 2026-11-18: "we want new visitors and we want to retain those visitors". Vercel Web Analytics cannot tell a returning
visitor from a new one, and Google Analytics runs on only four of the sites (consent-gated on two). `lib/return-visit.ts` keeps one
small localStorage record (`rv`: first day, last day, visit days) and `components/ReturnBeacon.tsx` (root layout, renders nothing)
sends ONE `return_visit` event the first time a returning visitor opens the site on a new day. New visitors send nothing (Vercel's
visitor count is the denominator), so it costs at most one event per returning visitor per day. Properties are buckets only:
`k` = "<days since last visit>:<page type>", `age` = days since first visit, `n` = visit days, `via` (direct, search, email, share,
social, ai, other), plus the arm of each live 50/50 test (`rn`, `ln`, `share`, `cart`, `watch`) so every retention lever reads its
return rate on against off. No id, date or URL leaves the browser. The identical file is in every Compare repo; read weekly by the
retention thread. Rollback: remove `<ReturnBeacon />` from the layout.

## 2026-11-18: the return-visit beacon also carries the `since` arm

Retention lever 2 ("Since your last visit", on the sister sites) is a 50/50 test under `since-arm`; `ARM_KEYS` in
`lib/return-visit.ts` gains `since` so the file stays the same in every repo. Nothing changes on DexCompare until it runs the lever.

## 2026-11-18: Retired card pages answer 410 Gone

The old singles site's `/card/<slug>` pages (June to September) answered 404 since the sealed rebuild on 2026-09-25. They are most
of what Google still re-reads of DexCompare (836 of the newest 1,000 "crawled, not indexed", 16 Nov) at a few pages a day, the
crawl the live pages need on the new host. `/card` and everything under it now answer **410 Gone**, the status for "removed on
purpose", which Google drops a little sooner than a 404 and stops re-checking: `src/app/card/[[...slug]]/route.ts` (edge, no data,
the CDN keeps each answer a day), body and headers in `lib/retired-cards.ts` (noindex, a short page with a link home), pinned by
`tests/retired-cards.test.ts`. No card has a sealed page to stand in for it, so a redirect would be a soft 404; and no cross-host
redirect to a singles site (owner, 2026-11-17). `/card-value` keeps its 301 to the value checker. `audit-indexability.yml`'s dead-URL
probe accepts 410. Rollback: delete the route; the URLs return to the ordinary 404.

## Collection value card (owner, 2026-11-18: "we need more shareable artefacts")

My collection's "Share my collection" now draws a 1200×630 picture of the visitor's own totals (value, change since
added, item count, three most valuable items, "Track yours free at <host>") in the browser with a canvas
(`components/vault/collection-card.ts`, ported from TCG Prices) and hands it to the share sheet as a file; where files
can't be shared it saves the PNG and copies the link. No server, no function, no Vercel image cost, nothing sent to us.
Link: `/?utm_source=share&utm_medium=collection&utm_campaign=collection-card`. Counted in Vercel as `share {kind:
collection, how: image|text|saved|copy}`, only once it really went out.

## Deals page: a share button and its own share image per region (owner, 2026-11-18: "we need more shareable artefacts")

`/[region]/deals` gets a share button (kind and medium `deals`, `utm_source=share&utm_medium=deals`) and
`[region]/deals/opengraph-image.tsx`: "Today's deals in <region>, up to N% under" with the page's own count
(`dealsBySection`, `dealPct`, `dealsCopy.summary`), drawn by `lib/og-card.tsx` (text and the logo, no product photo).
It lists no params, so nothing reads data at build: each region's image is drawn on its first request after a release
and kept until the next. `pageMeta` names it as the page's image. The quick view is untouched.

## The weekly Hot 100 at /<region>/hot-100 — 2026-11-18

**What.** A new page per region, `/<region>/hot-100`, and its share card `/og/hot-100/<region>`: every product whose cheapest
in-stock price rose over the last seven days (up to the newest import), biggest rise first, up to 100, each with its place on
the chart seven days earlier (▲ / ▼ / New). Pure, from `data/public/price-history.json` alone (`lib/hot100.ts`). The weekly
chart's rules with a lower floor: two or more stores in stock on both days, a rise of 1% or more and under 50% (a bigger jump is a
misfiled listing). A short week is the Hot 37, never padded (RiftCompare's Hot 40 rule). Noindex under five rows.

**Why.** Owner, 2026-11-18: RiftCompare's Hot chart works on Reddit as a plain link and title; every site gets one stable URL to post
once a week (tagged `utm_source=reddit&utm_medium=social&utm_campaign=hot100-<site>-<date>`). The dated Sunday chart stays where it
exists. Shipped with `[deploy] [urgent]` on the owner's ask for today's links. `tests/hot100.test.ts`.
## 2026-11-18: The weekly price-drops box on guides, pre-order and release pages (retention)

GA4, last 28 days: people who land on a guide, a pre-order page or the release calendar are among our largest groups of new
visitors and the least likely to come back (MTG: pre-orders 7% returning, guides 4–10%; Dex: guides 5%, releases 6%, against
15–34% for home and sealed). Those pages offered no way to hear from us again. They now carry the same one-field weekly
price-drops box as home, deals and set pages (`WeeklyDropsBox`, placements `guide`, `preorder`, `releases`): inline, below the
content, server-rendered at a fixed height, never a pop-up. Read: `weekly_signup` by placement, and the census's sister
weekly-digest counts, at the retention read of 2 Dec.

## 2026-11-18: Back-in-stock emails are free for everyone (owner)

The owner chose "Free for everyone" for back-in-stock alerts (retention thread, 18 Nov): accounts with an alert came back after
week one at 56% against 25% without one, and accounts given Premium came back at only 23%. `RestockAlert` on a sold-out product
now shows visitors one email field (kind `restock` on RiftCompare's alert service, the same double opt-in as a price alert);
members keep the one-tap button and their watch list. The Premium pages no longer sell it as a perk: Premium is no banner ads,
200 alerts, the watch list and a year of collection history. Event `restock_signup` {member, region}; read on 2 Dec. Needs the
service side (TCGEmpire, same day) live first, or a visitor's form answers "for Premium members".

## 2026-11-18: A plain best price on a plain store (owner)

**Decision (owner, Bill).** When the row that carries "Best price" is a plain store (no affiliate link; not eBay, TCGplayer, Amazon or a partner row), it is no longer the marked row: no raised ground and green edge (`.or-hl`), no green badge. It gets a small neutral "Best price" chip (`.or-tag`: hairline border, muted text, no fill) with its price fully visible, and, only where the list has an eBay row and/or a TCGplayer row, a small "i" with the words "Prices and stock change: also check eBay and TCGplayer" (only the rows that exist are named; a tap shows the line under the row on a phone). When the best price IS one of our paid rows, it keeps the full existing treatment. Applies to the price table (`StoreRow`, `lib/best-tag.ts`) on the product page and in the quick view (the same `OfferRowsWithEbay`). Sort order, the red button, `rel="sponsored"`, tracking, labels, JSON-LD, feeds and alerts are untouched. The quick view's "Cheapest price" box and the best-price card were already neutral and are unchanged.

**Why.** The loud green on a store that pays us nothing pulled clicks away from our paid eBay and TCGplayer rows. We do not claim eBay is cheaper: the hint says only that prices and stock change.

**Measure.** Paid clicks per 100 buy clicks (eBay + TCGplayer + Amazon + affiliate rows against all outbound clicks, by `placement`) for the week before and after the release. `tests/best-tag.test.ts` pins it.

## 2026-11-18 — The bottom nav is a floating pill, and closing the cart gives it back

Owner, 2026-11-18: "after you open the cart and then you close it, the little bottom navigation disappears", and the nav should be
"the little football field kind of shape … floating above the bottom a little bit" (Catchback's), with the eBay / TCGplayer ad dock
sitting on top of it.

- **The bug.** A header that mounts the cart button twice (desktop and phone copies) mounted two `CartDrawer`s. Only one draws, but both
  ran the scroll-lock effect: the second saved the first's `overflow: hidden` as "previous" and put it back on close, so the page stayed
  locked and `BottomNav` (and the ad dock) read it as an open dialog forever. Now only the drawer that draws locks scroll or checks
  live prices (`mounted` in both effects). Sites with one header button never hit it, but carry the same guard.
- **The pill.** Geometry only, colours stay the site's own: 12px from each side (at most 460px wide), rounded ends, a soft shadow, and
  `bottom: var(--bn-gap)` where `--bn-gap` is `max(8px, safe-area − 14px)`, so it floats above the home indicator without the old full
  safe-area band. `--bn-h` (54px) and `--bn-space` (height + gap) are on `:root`; the stacked ad dock, nudges and toasts sit
  `var(--bn-space)` + a small gap up, and the body's bottom padding follows it. Hidden, it slides fully off-screen (transform only, CLS 0).
- **Measured** (local build, dock stacked): Pixel 7 412×915 nav + dock take 129px (14.1%); iPhone 15 393×852 with a 34px safe area
  143px (16.8%); iPhone SE 375×667 129px (19.3%); the old flush bar took about the same plus the full safe area.

## 2026-11-19: The ad-intensity test — DexCompare is a heavy site (owner)

The owner, 2026-11-19, after a week of turning ad ideas on and off: test it instead. "Dex Compare and Yu-Gi-Oh! Compare go super
heavy on ads, much heavier than ever done before. But people can still use the site once they close all the ads." Rift Compare and
MTG Compare "go lighter on ads" (both still rank on Google) and keep the core-update quality pass's placement (#286): ads below the
content, no exit pop-up. Every other site keeps that pass too.

What the heavy set adds here (`lib/ad-heavy.ts`, `components/heavy/HeavyAds.tsx`, mounted by the region layout; `AD_HEAVY` is the one
switch):

- **The banner pair again at the TOP** of every region page, above the page's own content, under its own placements
  (`heavy-top-ebay`, `heavy-top-tcg`). The pair below the content stays. Browser only, with its height held in the server HTML.
- **A "Recommended for you" pop-up** of six TCGplayer products that covers the page until it is closed (✕, "No thanks, continue to
  the site", Esc or the backdrop; scroll is locked while it is open). It never opens on the page a visitor lands on: Google judges
  intrusive interstitials on the landing page from search, so the pop-up opens on the 2nd, 5th and 8th page of a visit, at most three
  a visit (`POPUP_AT`). Placement `heavy-popup`.
- **A slide-in "Recommended on TCGplayer" card** at the bottom corner after 12 s on any page without a pop-up, closable, at most four a
  visit. Placement `heavy-slidein`.
- **TCGplayer only in the pop-up and the slide-in.** Our eBay Partner Network agreement needs EPN's written approval for pop-up
  formats. The owner chose (19 Nov) to keep eBay out of pop-ups until EPN approves; eBay is in the banners, the dock and the rows.
- Everything is labelled "Ad", rel sponsored, and never shown to ad-free members or in the app. `heavy_ad` { kind, view } counts
  each pop-up and slide-in shown.

The read is on 10 Dec, three weeks in and after Google's core update has settled. It compares the heavy pair (Dex, YGO) with the light
pair (Rift, MTG) on paid buy clicks per 100 visitors, Partner Network and Impact earnings per 100 visitors, returning visitors and pages
per visit, each against the same pair's own 4-17 Nov.

Stop rule: switch `AD_HEAVY` off at once if Dex's Google clicks in Search Console fall more than 30% week on week while the light pair's
fall less than 10%, or if Dex's daily visitors fall 30% below the week before. The Dex/MTG quick-view A/B (to 3 Dec) runs on top:
both of its arms get the same heavy set, so its own comparison holds.


## 2026-11-19: The phone ad dock sits above the bottom nav instead of yielding to it (owner)

The owner, 2026-11-19: the eBay/TCGplayer strip right above the phone bottom nav, "I want it for all the sites, so people have like an
ad on their phone right there." Since the bottom nav arrived (18 Nov) the dock hid whenever the nav showed. It now stays up, stacked
just above the nav (`data-dock-stack`, the same geometry as the other sites: `translate` by `--bn-space`). Its own rules are unchanged:
after a scroll, never beside the product page's buy bar, labelled "Ad", ✕ for the visit, never Amazon, never for ad-free members.

## 2026-11-19 — The front page carries the US summary, the regions table and the US FAQ

An outside review (owner pasted it, 19 Nov) found `/` thin beside `/au/`: no summary, FAQ or region table. `/` is the
x-default and what US searchers land on, so it now carries, below everything the 2026-11-13 trim kept (hero, the ten, the
popular links), the same server-rendered reading a region home has, for the US: "Pokémon sealed prices in the US today",
the seven regions side by side (`RegionsCompared`) and the US FAQ with its structured data. Each read failing leaves its block
out, never the page. The review's "no hreflang" claim is wrong: every region page carries `regionAlternates` and `/` names the
seven homes with itself as x-default.

## 2026-11-19: Search-engine-first audit after the November 2026 core update

Google's core-update guidance asks whether a page exists mainly to help people or mainly to catch a search, and names
content "spread across a large network of sites" and re-dating pages to look fresh as warning signs. What changed here:

- **Seasonal sale pages.** The same template put Boxing Day, January sales and Lunar New Year (and Valentine's Day where
  a site has it) pages on every Compare site, indexed all year, each listing the same deals as the Black Friday page.
  `saleIndexable` in `lib/sale-seasons.ts`: Lunar New Year and Valentine's Day pages are never indexed, Boxing Day and
  January sales only from three weeks before the homepage links them until a week after they end; out of season they are
  noindex, follow and out of the sitemap (`withoutOffSeasonSales`). The URLs stay live all year (URL freeze).

Black Friday and Cyber Monday pages are unchanged (in season). Judge the effect on 1 to 8 Dec against 3 to 9 Nov.

## 2026-11-19 — My collection needs an account; Sign in visible at every width

Owner, 19 Nov: "you can only use my collection if you are signed in and the login/signup button should be visible for all
sites", "premium should also be visible". `/collection` shows a sign-in card (benefits, then `/account?next=/collection`) until
this browser holds an account token; "I own this" sends a signed-out visitor to sign in first. The header has the account link
at every width (`AccountHeaderLink`: "Sign in" in words from 400px, the icon below); the Premium star stays from 400px (below that
the search would shrink to nothing, measured on a 375px and 390px phone), and the phone menu opens with "Sign in / Sign up" and
"Premium · 14 days free". `/account` signed in is an account hub. Browser-only, so pages keep one CDN copy; the collection still
lives in the browser (`ce_vault_v1`). Same change as MTG Compare.

## 2026-11-19 — Continue with Google and Discord on /account

Owner, 19 Nov: Google and Discord sign-in on all our sites, accounts for retention. `/account` has "Continue with Google" and
"Continue with Discord" (`OAuthButtons.tsx`): plain links to RiftCompare's `/api/sister-premium/oauth/<provider>`, which runs the
provider's sign-in through RiftCompare's existing apps and comes back to `/account/verify#c=<code>&n=<path>`, the emailed link's own
door. One account across our card sites, linked by the verified address. A site with its own Google client keeps Google's in-page
button instead. `/account/verify` now lands on the page the visitor was headed to (or the account hub), and a failed round trip
shows its reason on `/account`.

## 2026-11-19 — A news article: Jensen Huang left NVIDIA, what it means for Pokémon prices

Owner, 19 Nov: "a very creative article on dexcompare on how Jensen Huang leaving NVIDIA can affect the TCG market and Pokémon
cards. And get it indexed." Checked first: real news (he resigned as NVIDIA's chief executive and left the board on 12 Nov 2026;
CFO Colette Kress is interim CEO; Al Jazeera, linked from the page). The guide `jensen-huang-nvidia-pokemon-card-prices` states only
that, never the allegations around it ("NVIDIA did not give a reason"). Its one table is a FIXED, dated record computed once from
`data/public/price-history.json` (4 → 11 Nov against 11 → 19 Nov, US/CA/AU/UK, every product priced at both ends; within 1%, up or
down more than 5%): the week after looked like the week before. The rest is four clearly labelled "roads" and three what-if
scenarios with no numbers, plus the usual live price-per-pack block. No forecast, no advice. A guide may now name its writers
(`authors` in the registry): the byline links "Bill and George" to /about and the Article JSON-LD lists them as Persons; every
other guide stays "By DexCompare". Rides the next daily release; indexing requested by hand.

## 2026-11-19: eBay's button is eBay blue again

Owner (2026-11-19): "our eBay clicks have still stagnated. We're nowhere near our all-time high … I really need to increase it."
Vercel buy clicks: eBay about 240 a day across the network before 12 Nov, about 170 since; 5-11 Nov vs 12-18 Nov DexCompare 706 to
489, RiftCompare 298 to 165, OP Compare 153 to 61. The fall starts on 12 Nov, when the calm palette made eBay's button ink;
TCGplayer, which kept its own blue button, rose (DexCompare 545 to 779, MTG Compare 160 to 363). So eBay's buttons wear eBay's own
blue again (#3665f3, white ink, fixed in both themes) on every site; nothing else about the rows changes (no outline, tint, order or
label), and the cheapest row keeps its mark. RiftCompare and OP Compare had started a 50/50 the same morning; it ended for
everyone. Read: eBay buy clicks per 100 visitors, the week after release vs 12-18 Nov.

## 2026-11-19: TCGplayer's market price on the price history chart, OP Compare's look (owner)

Owner: "I really really like opcompare's price history where you have the tcgplayer market price as well as the cheapest
price locally. Can we pls copy it across all our tcg websites?" The product page's chart (`PriceHistoryTwoLine.tsx`) now draws
the cheapest in-stock listing in the region (solid red, the existing daily history) against TCGplayer's market price (dashed
gold), with Now / Low / High / change, 7D / 30D / 90D / All tabs and a tooltip reading both lines. Either line draws alone
once it has MIN_DAYS of snapshots.

The TCGplayer line is new data, from the TCGplayer read the import already makes (no extra request): the importer writes
today's `marketPrice` per TCGplayer product id with the day's exchange rates to `data/public/tcg-market.json`, and the export
folds it into `data/public/tcg-history.json` (same change-point format and fold as `price-history.json`, one "US" series per
product slug, US cents). A product is joined to TCGplayer only by the id in its own TCGplayer offer's URL, never by title; a
market file over three days old is not folded in. It starts empty and fills from the next import.

**The one conversion.** Prices are never converted for display, except this line: outside the US it is TCGplayer's US price
at the file's rate, labelled "TCGplayer market (converted)" and said so under the chart. It is never a price row, a best
price, a deal, a sort, an alert, the feed or structured data (`lib/tcg-market.ts`, `tests/tcg-market.test.ts`).

**The quick view keeps its old chart until 3 Dec 2026**, when the quick view A/B test ends: nothing changes there during
it. The quick view route already sends `tcgHistory`, so the switch then is the component alone.

## 2026-11-19 — eBay stand-out row, 50/50

The owner, the same evening eBay's blue came back: the colour change moved eBay clicks, so "we can do something even more than just a
color change … make it stand out even more". Every visitor keeps eBay's blue button; a new 50/50 (localStorage `ebay-pop`, arm on
`<html data-ebaypop>`, `ebay_pop` on buy_click) gives arm "pop" a bolder, larger eBay button with a soft blue halo and tints the list
row that holds an eBay button eBay blue with a blue edge. Shape and colour only: no new words, no new claim (eBay is called the cheapest
only when it is), no position change, no extra eBay API call, white on #0064d2 passes contrast. Run on Rift, Dex, MTG and OP. Read
3 Dec: eBay buy clicks per arm, total buy clicks per arm as the check; keep the winner and roll it out to the other card sites.

## 2026-11-19: Sign in is a filled button at every width, and the sign-in flow never names another site

Owner, 2026-11-19: "there should be a login or sign up button, very visible for new … or non-logged in users … I don't want them to
redirect. I don't want the [RiftCompare] logo to appear on any of the site signups."

- Signed out, the header's account link is a filled button in the site's own colour reading "Sign in" from 340px wide (the icon alone
  below that). Every header was measured at 360, 390, 430, 768, 1024, 1280, 1440 and 1536px: the button is on screen with no
  sideways scroll at each. Where the row was full, other items stepped aside (the Premium pill, a sections row or a sponsored link
  move to a wider breakpoint; the menu carries them), never Sign in.
- Copy on the sign-in, account, Premium, watches, alert and privacy pages says "our shared alert service" and "all our price
  comparison sites", never the name of the site that runs the shared account service.
- `next.config.js` rewrites `/account-service/alerts/(confirm|manage|unsubscribe)` and `/account-service/oauth/(google|discord)[/callback]`
  to the shared service, so alert emails and (once the owner registers the redirect addresses) Google and Discord sign-in keep the
  visitor on this site's own address. A rewrite is not a redirect: the address bar never changes.
## 2026-11-19 — A tag lint that stops the build

From the 19 Nov boardroom review, on the four money sites: paid rows always there, and never untagged. The product page's
Marketplaces panel already draws eBay and TCGplayer in every region (a listing or price when there is one, else each one's tagged
search; TCGplayer steps aside only in the US when it is already the best-price button above). New: `scripts/tag-lint.ts` runs first in
`npm run build` (`src/lib/tag-lint.ts`, `tests/tag-lint.test.ts`). Every eBay builder in every region and placement must carry campaign
5339155912 and a customid, every TCGplayer link must go through Impact (/out/tcgplayer), an eBay listing without our campaign must be
refused by `listingHref`, and no component may hard-code a bare eBay or TCGplayer href. A failure stops the release: a paid link going
out untagged costs more than a late one.

## 2026-11-19: [urgent] needs eight hours too: a network ceiling of 57 builds a day

[urgent] in a commit subject used to skip the 12-hour gap altogether. On 17 and 18 Nov the network built production 94
and 137 times a day, almost all of them [urgent] (about eight builds per site per day), and Vercel reached $10.27 a day
against the $6 cap: every build rewrites the ISR cache and burns build CPU. `scripts/vercel-ignore-build.sh` now builds an
[urgent] commit only when production last built at least `URGENT_MIN_GAP_HOURS` (8) ago; a plain [deploy] still waits 12.
So one site builds at most three times a day, and the 19 production projects at most 57 a day (normally about 25).
Batch urgent changes into one release instead of one per merge. Pinned by `tests/deploy-gap.test.ts`. The same change
went to every Compare site's gate.

## Amazon API allowance: mostly ScentCompare, card sites at zero (owner, 2026-11-19)

Amazon's Creators API limit is per Associates account (one a country), shared by every site on it: 1 call a second and
8,640 a day for the first 30 days (the US until about 8 Dec 2026), then 1 a day per US$0.05 of shipped revenue the API
referred in 30 days. The owner: "be very frugal", no Amazon calls for card sites ("people aren't buying on Amazon"), and
half or more for ScentCompare, the best performer. Each site's daily calls (environment variables can only lower them):

| Site | searchItems a day (US / other) | getItems at build (US / other) |
|---|---|---|
| ScentCompare | 2,000 / 600 | 200 / 100 |
| KaeYoung | 600 / 300 | 100 / 60 |
| DexCompare | 300 | 30 |
| MTG Compare, WargameCompare | 100 | 20 |
| Compare Empire | 100 | 30 |
| CamCompare | 150 (AU only) | about 30 (AU only) |
| Rift, OP, YGO, Lorcana, Cyberpunk, Gundam (and kits), Bandai, SportsCardCompare, TCG Prices, Figure, Motor | 0 | 0 |

US total at most about 3,600 calls a day (ScentCompare about 61%, ScentCompare and KaeYoung together about 81%), against
8,640 until about 8 Dec 2026 and a revenue-based limit after it (1 a day per US$0.05 of API-referred shipped revenue).

Here the defaults are lowered to this table's numbers. Amazon clicks here were real before 13 Nov, so a small share stays.

## 2026-11-19: Set pages get their own price alert

The set pages are among DexCompare's most-read pages (28 days to 19 Nov: /ca/sets/delta-reign 995 views, /uk/sets/30th-celebration
752, /uk/sets/delta-reign 747), and the only alert on them was the weekly-drops box at the foot: a visitor had to open a product
first to set a price alert. Each set page now draws one prominent "Email me when the <set> booster box drops" button under the
hero (the same shared `PriceAlertForm` as the product page, opening in place on a tap), for the set's booster box, else its Elite
Trainer Box, else its booster bundle; within the type a product a store has open first, then the cheapest (`lib/set-alert.ts`,
`tests/set-alert.test.ts`). A set with none of the three gets no button. The id comes from one `productIdBySlug` read (one row,
one column). Nothing about the alert service, the feed or the quick view changes. KPI: `alert_open` / `alert_created` events
on set pages, read 3 Dec.

## 2026-11-20: Creator links tag their visitors' sales, and /go passes the marker into TCGplayer's link

The owner approved paid creators (2026-11-20): up to A$300 a month, paid only per tracked buy click or code, cut on day 21 unless
their visitors earned 1.5x what they were paid. The ledger lives on RiftCompare's earnings dashboard ("Paid creators",
`Specifxx/TCGEmpire` `lib/earnings/creator-deals.ts`); this app only has to make a creator's sales traceable.

- `lib/paid-visit.ts` (the same file as RiftCompare's): a landing with `utm_medium=creator&utm_campaign=<handle>` stores the
  marker `cr` + the first six letters or digits of the handle and adds it to every affiliate sub-id the visitor opens, like the
  ad tests' `fbad`. A paid ad landing still wins.
- `/go` now honours `ad=<marker>` (`withVisitMark` in `lib/go.ts`): the tagger rewrites a `/go?u=…` link to carry `&ad=`, but
  the route ignored it, so a tagged visit's TCGplayer clicks reached Impact untagged (the November Meta tests lost those). Only
  the Impact URL's sub-id values change, so the host check (`goAllowed`) is unaffected.
- Buy clicks per creator were already counted (`campaign_buy`, `lib/campaign.ts`, 2026-11-18).

## The Hot 100's share card is the chart itself, with photos (2026-11-20)

The owner's Rift Compare "rising cards" snapshot posts get about 2,000 Reddit views a day each, and he posts only a link and a
title: the link's thumbnail carries the post. DexCompare's Hot 100 card was text only (the week, the count, the #1 rise), so a Reddit
link post showed nothing a reader would stop for. `/og/hot-100/<region>` now draws the chart: the #1 riser large with its
photo, #2 to #6 beside it with their photos, each with its real 7-day rise, last week's and today's cheapest in-stock price
and its store count, all from `lib/hot100.ts` and the product files, the same rows the page lists.

The photos are TCGplayer's (asked at 200 px) and the stores' own Shopify files (asked at 300 px), fetched when the card is
drawn with a six-second timeout each, and kept only as PNG or JPEG (satori draws nothing else); a photo that fails is a plain
tile. Because it reads the product files the route is no longer prerendered: it is `force-dynamic` and kept by Vercel's CDN
for a day, like `/og/p` (one render per region a day). The page's og:image carries the week (`?w=<through>`), so a link
posted after a release is never shown last week's picture from a cache.

## 2026-11-20: A "Join the Discord" box with a reason, linking the family's one hub

The owner asked why the Discord had 9 members after five months: the only link anywhere went (from RiftCompare's menu) to
a server the owner does not run, with two empty channels and no reason to join. The family now has ONE hub, the owner's
server "TCG Deals & Restocks" (the sealed restock and price-drop feeds on top, a channel per game). This site links its
own never-expiring invite code, so the server's Invites list counts the members each site brings with no tracking of
ours. `DiscordCta` ("Restock and deal alerts, free on Discord") sits under the price table on the product page and
in the footer: never above a price, never a pop-up. `tests/discord-cta.test.ts`.


## 2026-11-20: The Hot 100 share card shows rises AND drops (owner)

A Reddit reply to a Hot 100 link post asked for "the biggest drops. I just want to rip and play"; the owner: every snapshot
thumbnail is half biggest rises, half biggest drops. `/og/hot-100/<region>` (`lib/og/hot100-card.tsx`) now draws the week's
three biggest rises beside its three biggest drops, each with its photo, change and two prices; the page lists up to 20 drops under
the chart ("Biggest drops this week"). `hotDrops` in `lib/hot100.ts` is the Hot 100's own rules mirrored (2+ stores in stock both
days, a fall of 1% or more and under the 50% misfiled-listing cap, the same seven days), from the same history; nothing new is read.
The og:image query gained `&v=2` so a cached rises-only picture is never served for the new one. No ▲/▼ glyphs on the card: the
bundled font lacks them. `tests/hot100.test.ts`.

## 2026-11-20: A Santa hat on the logo and lights under the header

**Owner, 2026-11-20:** "change the logo for all of our websites so that it's Christmas themed now. Put a Santa hat on top
of the logos … and add some decorations here and there, like some Christmas lights … and yeah, Santa Claus." The owner
asked for hats and lights by name, so they come back after the 2026-11-08 tone-down, kept to the header.

- The logo mark wears a Santa hat (class `xmas-cap` on its wrapper), a string of lights hangs under the sticky header
  (`xmas-garland`), and the home page's gift-guide line, where there is one, gets a small Santa. All of it is the
  `xmas-logo` block in `globals.css`, the same block on every Compare site (RiftCompare's DECISIONS has the history).
- CSS only: three inline SVG data URIs (~2.5 KB of stylesheet), no request, no script, no animation. Every piece is
  `position: absolute` and `pointer-events: none`: no layout shift, no tap caught, nothing in the server HTML changes
  but two class names, so titles, metadata and structured data are untouched. Favicons and share images are unchanged.
- Off switch: `CHRISTMAS_FESTIVE_LAYER` (`lib/season.ts`, the `data-festive` attribute on `<html>`); the Christmas window
  also ends it on 27 December by itself. Remove after New Year: delete the block and the two classes.

## The Hot 100 sells, not just ranks (2026-11-20)

Reddit link posts land on `/<region>/hot-100`, and those visitors almost never clicked buy (13–19 Nov: MTG's Hot 100 had 0
buy clickers in 732 visitors; Reddit visitors 2.9% on MTG and 0.7% on Rift, against 23% and 12% from Google; the
buy-clicks boardroom, move 2). The page now opens with "Shop the top risers", the week's top three as `ProductCard`s,
and every chart row (`StockRow` with `buy`) opens the quick view on a plain click and shows a Buy button beside its
cheapest price. The quick view itself is unchanged (the A/B runs to 3 Dec); the rows only link into it. Same data as
before (`cardsFor`), no new read, caching unchanged. Read on 27 Nov and 4 Dec as buy clickers among visitors with a
reddit.com referrer; the target is 8% or more.

## One-tap price and restock alerts for anyone signed in (2026-11-20)

As MTG Compare (its DECISIONS.md, 2026-11-19; boardroom: one-tap restock and price-drop alerts, free for all). Signed in with any
account (free or Premium), the product page's and quick view's alert button is "Alert me under <10% below today's lowest in-stock
price>": one tap saves it through the account's token (no email field), with "Pick my price" beside it
(`components/premium/PriceAlert.tsx`, `setPriceWatch`). Back in stock is one tap for free accounts too. Signed out, both are the
ordinary forms, unchanged. Nothing saves or opens by itself. The set page's alert stays the ordinary form.

## 2026-11-20: Type pages get their own price alert

The type pages are among DexCompare's most-read hubs (28 days to 20 Nov: /uk/type/elite-trainer-boxes 573 views,
/us/type/booster-boxes 534, /ca/type/elite-trainer-boxes 533, /us/type/elite-trainer-boxes 527, /us/type/booster-bundles 469),
and had no alert at all. As the set pages (2026-11-19), each now draws one prominent "Email me when the <product> drops" button
above its products (the shared `PriceAlertForm`, opening in place on a tap), for the type's product most likely to earn by the
home ranking (`rankCards`: demand from `data/demand.json` times stock and price), an open one first, else a sold-out one
("is in stock at my price") (`lib/type-alert.ts`, `tests/type-alert.test.ts`). The id comes from one `productIdBySlug` read.
Nothing about the alert service, the feed, the grid or the quick view changes. KPI: `alert_open` / `alert_created` and buy clicks
on `/<region>/type/*`, read 23 Nov (click guard) and 3 Dec.

## 2026-11-20: A "keep up" strip on the Hot 100 (owned audience)

The Hot 100 is where Reddit posts land, and Reddit visitors rarely buy (about 2.3% click a buy button, against about 19% from
Google), and a Reddit visitor who does not buy is gone. Under the first buy cards, before the chart, the page now offers two ways
to come back: the week's biggest price drops by email (the existing weekly email on RiftCompare's shared alert service, kind
"weekly", double opt-in; this site keeps no address) and the Discord hub through this site's own invite code
(`components/KeepUpStrip.tsx`). Inline, never a pop-up, no heading, a fixed minimum height so nothing moves. It is not an A/B
test: it is on for everyone. Measured as `weekly_signup` with placement `hot-100` (an existing event, no new event name) and
the invite's uses in Discord. The email promises the week's drops, which is what the weekly email sends, not the Hot 100 chart
itself.
emblem is a token: rarity T, or a letter number such as E1. Only those are left out now; a card with a plain number stays.

## 2026-11-20 — Black Friday pages: products furthest under their own 30-day price, with a buy button on every line

Code red plan (20 Nov), Cyber Week buy sprint: the season's pages lead with a list a shopper can act on. `lib/real-drops.ts`: a product
is listed only when its cheapest in-stock price today is 10% or more under the median of its OWN recorded daily prices over the
last 30 days (today left out), with 14+ recorded days, wrong-listing days (under half the median) left out, no claim when the
records swing more than 2x, no placeholder prices (9999.99), and a typical price of 20.00 or more. Each line carries the
cheapest store's buy button (its own link, `offerLink`) and a tagged eBay search, placement `bf-drops`. It replaces the
"Under their own 30-day typical price" list on the same pages (same idea, no buy button, fewer guards). Copy says "under its
30-day typical" and "lowest since <date>", never "was", "dropped" or "ever" (BANNED_COPY). Read 3 Dec: `bf-drops` buy clicks
28 Nov to 1 Dec against the 4 days before. The same file ships on Dex, Rift and OP.

## 2026-11-20: Eight dead store reads retired, their old pages 301

Eight stores had read nothing for two to four weeks (`StoreStat.lastError` "no products read" or a 429). A probe that day
(robots, home page, `collections.json` / the Woo Store API) found none recoverable within our rules: Kuma Cards and South
Texas TCG are behind a password page, Industria 61 and Obsession Gaming answer 403, TCGStore a Cloudflare challenge,
Millennium Comics 429, Eldar's Store API 400, and TwinFuse's Pokémon collection is empty. Each import still spent a read
on every one. They leave `src/data/stores.json`; the importer already prunes the rows and the StoreStat of a store that
leaves the registry. Their store pages were noindex with no listings, but the URLs existed, so `lib/retired-stores.ts`
lists the keys and `/<region>/stores/<key>` answers a permanent redirect to that region's store directory, never a 404
(`tests/retired-stores.test.ts`). Unlike a banned store, a retired one may come back: when it reads live again, add it
back and take its key off the list. `shipping-rates.json` is the weekly probe's and drops them on its next run.

## 2026-11-19 — Black Friday strip on sealed pages

The owner's board (19 Nov): ride Black Friday on the pages we already have, no new URLs. Every product page with an in-stock
price shows one short card under the best price, through 1 Dec (`lib/bf-strip.ts`, `BlackFridayStrip.tsx`, labelled by
`saleStrip`: Black Friday, then Cyber Monday): the cheapest price today and where, that store's measured shipping (`shippingCell`,
only when measured), when that price was read, the pre-order date, and where today's price sits against the product's own
recorded history. The history cue needs 14 priced days in the last 90; it says "Lowest price in 90 days" only when the
recorded prices reach back 90 days, otherwise "Lowest price since <first day>"; a price that never moved says "Same price since <first day>" (no low claimed), and
above the low it gives the window's real low and its day. A day under half the window's median is a wrong listing and never the low; a window
whose prices (or today's against them) differ by more than 2x gets no cue at all. Never a
"was" price, "lowest ever", a countdown or a link; no new read, no eBay call; the quick view (its A/B runs to 3 Dec) and the
phone strip ad are untouched. Same strip on MTG Compare, RiftCompare and OP Compare. Judge on buy clicks per product-page view,
24 Nov to 1 Dec against 10 to 17 Nov.

Amended 2026-11-21 (partner terms): TCGplayer's commission rises with a calendar month's sales, so Cyber Weekend sales through us
also lift the month's rate. The strip gains ONE link, on its own line under the facts: an "Ad"-labelled, tagged TCGplayer search
for the product ("See Black Friday prices on TCGplayer", placement `tcgplayer-bf-strip`). It claims no price and no deal, ranks
nothing, and never takes the cheapest badge; the rows below stay sorted by price. Counted in the 3 Dec Cyber Week read. When
TCGplayer's own Cyber Weekend landing page is available it replaces the search.

## 2026-11-20: The deal feed sends one drop a day

The Discord hub "TCG Deals & Restocks" takes at most three drops a day (the Discord agent's cap, so a nine-member server is not
buried in bot posts). The Sealed Sniper (tcgprices.app) takes two, one per run; this feed takes one. So `scripts/feed-notify.ts`
now sends ONE message a run (`dropFor`: a header and each event, kept under Discord's 2,000 characters, biggest first) and only
the first run of a UTC day sends (`FeedState.lastDrop`); the evening run records and posts nothing. An event left out stays
eligible for the next drop. Every link carries `utm_content=dex-feed-YYYYMMDDHH` so each drop's clicks can be counted. Telegram
gets the same single message, with link previews off.

## 2026-11-21: Pokémon-only collections a shop doesn't name as such

Some shops sell nothing but Pokémon in a collection whose handle doesn't say so ("etbs", "tins", "booster-boxes") and drop
"Pokémon" from their own titles ("Delta Reign Booster Box"). Read strictly, as every non-Pokémon handle is, those titles are
refused, so Elite4TCG (US) listed 1 product of the ~40 it has in stock and Immaculate Trading Cards (US) 2 of ~20.
`StoreConfig.pokemonCollections` names such handles; the importer reads them like a "pokemon" collection. Every other rule
still applies: another game named outright is still `not-pokemon` (Yu-Gi-Oh!, Upper Deck), a set the catalogue doesn't know
is still `no-set` (Shard Bugs, Palworld), Gem Packs read as Japanese. A handle goes in only after a probe of that collection's
own titles (identify, strict vs not) showed every title the looser read gains is a Pokémon product: done 2026-11-21 for both
shops (all gains genuine; the other games in Elite4TCG's mixed collections were all refused). `registry-from-probe.ts` keeps
the list on a refresh while the probe still lists the handle. The probe of the other stores reading 0-2 listings found no
other case: their listings are pickup-only (Yuudachi TCG Arena, The CG Realm, Sparks Trading Cards: "In-Store Only"),
Italian-language (Ohana Giochi), toys and plush (General Games), another game filed under "pokemon-tcg" (Just Card Stuff), or
an empty collection feed (Safari Zone, Prosper NZ, Fusion Gaming), all correctly left out.

## 2026-11-22: Bot rules never untag a real person

The owner (22 Nov): "make sure that there are literally zero false negatives when you filter bots, and false positives are okay."
A buy link sent untagged to a real person is a lost sale; a bot sent tagged costs nothing we can see. `lib/bot-click.ts` had
untagged anything with no Accept-Language, no Sec-Fetch-Mode, or a Sec-Fetch-Site of "none" or "cross-site". Real people
send all of those: iOS before 16.4 and some in-app browsers send no Sec-Fetch-*, and a link opened from Discord, an email, a
pasted URL or a translate proxy is "none" or "cross-site". "yandex" and "baidu" also matched real browsers' UAs (YaBrowser
builds, baiduboxapp). Now `looksLikeBot` (the one thing that untags) is only an empty User-Agent or a self-named crawler or
script; the header checks moved to `suspectClick`, which at most leaves a click out of the server-side click log, never the tag.
The 10-14 Nov crawler with full browser headers will reach the networks tagged again: accepted by the owner's rule.

## 2026-11-22: A giveaway, run by RiftCompare's points engine

**Decision.** `/giveaway` (static, prerendered) shows this site's prize (two Mega Evolution: Delta Reign booster packs, under A$20
at Australian stores), its points, the leaderboard and the official rules; the home pages carry `GiveawayHomeBanner` under the
hero while it is open, and the menus list it. The entry panel (`components/giveaway/`) sends the visitor's stored RiftCompare
session (`lib/premium-member.ts`) to `https://riftcompare.com/api/sister-giveaway`, and the board reads RiftCompare's CDN-held
`/api/giveaway/leaderboard?site=dex`; the draw (a public drand number), the winner's email and claim form, and the address are all
RiftCompare's (TCGEmpire DECISIONS.md, 2026-11-22). This site stores no address and holds no key. `lib/giveaway.ts` repeats the
prize and dates of RiftCompare's `dex-delta-reign-2026-12` entry and must change with it; a new round every two months.

**Why.** Owner, 2026-11-22: "Can we also do a Pokemon giveaway? ... a booster pack that is, $20 or less ... make all of that ... for
Dex Compare as well ... a point system ... every 2 months".

## 2026-11-23: The Delta Reign ETB guide, and the hero pill points at it until 20 December

**Decision.** `/<region>/guides/delta-reign-elite-trainer-box` (`src/content/guides/delta-reign-elite-trainer-box.tsx`) reads
the ETB's own store rows (the same `productPage` read as `/p/delta-reign-elite-trainer-box`) and splits the open ones in two:
stock that ships now, and listings the store ITSELF sells as a later shipment (`laterShipment`: its title names a wave, a
"ships in" window or a restock, or still says pre-order without naming the 6 November launch). The store's words decide;
nothing is inferred from price or history, and no copy claims a restock happened (`copy-rules.ts`). Each other region's
headline sits beside it in its own currency, US first. The home hero's one pill links the guide until 2026-12-20
(`DELTA_REIGN_PILL_UNTIL` in `[region]/page.tsx`), then the next set's pre-order hub again.

**Why.** Owner, 2026-11-22: Cardboard Hero sold dozens of Delta Reign ETBs as a "Wave 2 Pre-Order" at C$89.99, the cheapest
Canadian price, through our referral link, while the site had no page for the ETB's restock and wave pre-order searches.
Flowing Fists, the pill's pre-order set, is out in February, so the pill was spending the home page's one link on a set nobody
is buying yet.

## 2026-11-23: "Share this deal with your group chat" under the best price

A text button under the product page's best price (`components/DropShare.tsx`, `dropText` in `lib/share-link.ts`) copies, or hands
the phone's share sheet, one line with the cheapest store's real price and name ("Pre-order: " when the set is not out yet) and our
page's canonical link tagged `utm_source=share&utm_medium=drop`. Shown only when the best price is a store row (never eBay). It is
a separate component so the share-for-a-deal A/B test on `ShareButton` is untouched; it sends `share { kind: "drop" }` and its
visits arrive as `share_visit` with medium `drop`.

**Why.** On 22 Nov Cardboard Hero took ten referral orders in 41 minutes for its Delta Reign wave-2 ETB pre-order (CA$89.99, the
cheapest in Canada here), but only about three came through a click we tracked: the store link had been pasted into a restock
chat. People share drops anyway; this makes the link they paste ours, so every store is compared and the clicks are counted.
Owner, 2026-11-23: "how can we capture these restock chats or posts so we can get even more clicks". Read `share` kind `drop`
and `share_visit` on 25 Nov and 30 Nov; remove it if fewer than 5 shares in a week and buy clicks on product pages fall.

## 2026-11-23: A real profile page, and sign-in slides inside the one-prompt-a-visit budget

**Decision.** `/account` signed in is now a profile (`components/account/ProfileHub.tsx`): who, Free or Premium, four tiles (the
collection's value today from this browser's list and `/prices.json`, the price alerts, the giveaway points, Premium), the
giveaway's check-in and invite link in place, a "get the most from your account" checklist, and the Premium card for a free
account. Signed out, `/account` puts the sign-in slides (`SignInSlides`, "panel") beside the form. The slides sell only the FREE
account, one true benefit each (the giveaway while open, alerts, the collection, one account for every card site): no price, no
Premium, nothing `copy-rules.ts` bans. The home page's one promo banner is the slides for a signed-out visitor (the giveaway is its
first slide) and the plain giveaway banner for everyone else, so the page still carries one. `SignInCorner` replaces the Premium
corner card: a signed-out visitor is asked for a free account, never money; never on a visit's first page, after a scroll, closed
for 7 days, never on the account pages, on product pages only from 1024px. It is the visit's ONE self-opening prompt
(`lib/prompt-slot.ts`): it stands down when the rating card, the return nudge or the heavy ad test's pop-up or slide-in had the
visit, and the rating card stands down after it. While the heavy test runs (to 10 Dec) its pop-up on the visit's second page
usually takes the slot on region pages, so the corner shows mostly on the site's other pages; that is the budget working.
Every sign-in prompt links `/account?src=<surface>`; the sign-in sends it on, and RiftCompare stamps a new account
`sister:dex:<surface>` (TCGEmpire `sisterSignupSource`). Events: `signin_prompt` {surface, step}, `signin_prompt_click`,
`signin_complete` {src, method}, `profile_view`.

**Why.** Owner, 2026-11-22: "Can we significantly uplift the profile pages and the sign in and login incentive ... especially
dexcompare and mtgcompare". In the week to 22 Nov, 118 of 125 new reachable people were RiftCompare accounts and Dex and MTG,
with most of the Google traffic, added 6. Owner, 2026-11-23: "keep user experience high and not flooding them with ads and
information" (ops/product-ux/page-budget.md): hence one prompt a visit and nothing on the first page.

## 2026-11-23: No hosted database: the data jobs run on their own Postgres, saved to a GitHub branch

The owner, 2026-11-23: "Dc2 is at limit, migrate to another database." DC2 (Neon, free plan: 5 GB of transfer and 100 compute
hours a month) was the importers' working store only, and each export reads every table whole (~25 MB), twice a day, plus the
imports' own reads: 3.55 GB by 18 November. Another Neon project would fill the same way; SportsCardCompare (a port of this engine)
has run without one since 2026-11-07. So DexCompare drops it:

- **Each data job starts a Postgres 18 service on the runner**, loads it from the branch `dexcompare-db` (`dex.dump`, a compressed
  data-only `pg_dump` of the six tables in `prisma/schema.prisma`, and `counts.txt`), checks every table's row count against the
  snapshot's, runs the import, and saves the database back (`scripts/db-snapshot.sh`). The schema comes from `prisma db push`, the rows
  from the dump (each COPY names its columns), so a new column restores cleanly. `tests/db-snapshot.test.ts` keeps TABLES equal to the
  schema's models.
- **The snapshot holds every row**, culled products and the eBay call counter (`EbayCallDay`) included, unlike `data/public/` (culled
  by `lib/focus.ts`). That is why it is a separate branch and not seeded from the public files as SportsCardCompare does: a culled
  product that qualifies again keeps its slug and rows, and the 2,500-a-day eBay cap still counts today's calls.
- **Saved even when an import fails part way** (Neon kept every write; the eBay calls spent must count), never when the load failed,
  never empty (no products: refused), never after an eBay dry run or probe. The previous snapshot goes to `dexcompare-db-prev` first;
  force-pushed, one commit each, so the repository does not grow. Nothing in it is private.
- **One concurrency group, `dexcompare-data`,** for the sealed and eBay imports: two jobs at once would each save over the other's writes.
- **The move itself**: the first run with no `dexcompare-db` branch copies the six tables from DC2 (`SEED_URL`, its direct host) and checks
  the counts against DC2's, then saves the first snapshot. DC2 is never read by a job again. Vercel keeps its `DC2` variable as the
  fallback for a read the files cannot answer (none today); Neon may suspend it at the limit without any page noticing.


## Black Friday page: one deal list, deals above the fold (owner's review, 2026-11-24)

The owner reviewed /us/black-friday and asked for it "urgently": deals above the fold, one list with a toggle, a discount badge on
every row, filters and sort, sticky section chips, per-row freshness, delivered price, a sparkline, plain labels, footnotes as info
tips, one affiliate disclosure, aligned rows, a primary store button with eBay as a text link, bigger thumbnails, one slim alerts bar,
phone rows with 44px targets, and click and scroll tracking per section.

- The two lists ("furthest under their own 30-day price", "furthest under the median") are ONE list (`lib/sale-deals.ts`,
  `lib/sale-deals-data.ts`, `components/SaleDeals.tsx`). Each row carries one offer, the cheapest a shopper can order now, and both
  discounts are measured against that same price; the toggle ("Biggest price drops" / "Under other stores today") picks the basis
  that badges and ranks. The badge is the % under; the struck price is that basis's reference (30-day typical or store median),
  labelled for screen readers, never "was".
- "Price drops" joins HISTORY_PHRASES (owner's label): allowed only on pages built from the recorded history, like this list.
- A row read more than 12 hours ago says so in amber. Shipping is the store's measured checkout (`shippingCell`), shown as
  "≈ $X delivered", else "Shipping at checkout".
- Clicks: the list keeps `bf-drops` (the 3 Dec read); the price watch rows are now `bf-moves`, `bf-dearest`, `bf-older`,
  `bf-graded`. `bf_section` counts each section's first view (scroll depth), `bf_filter` each filter used.
- The email box and the Discord box are one slim bar after the fifth row (email, Discord, Telegram).

## 2026-11-23: The owner's UX review, P0 (no interrupting ads, fresh prices, sort and filter, one order, typo search, a shorter top)

The owner reviewed DexCompare on desktop (AU) and asked for these first, site-wide, urgently:

1. **No interrupting ads.** A full-screen TCGplayer pop-up opened while he typed in search and swallowed the query; a floating
   TCGplayer card covered product tiles. Now: the heavy pop-up opens at most ONCE a visit (from the 2nd page), never while a text
   field has focus or a key was pressed in the last 5 s (`lib/visitor-busy.ts`), and only when the visit's one prompt slot is free.
   The slide-in card is gone. The sign-in corner and the rating card ask `visitorBusy()` too.
2. **Fresh prices.** Pages said "checked 30 hours ago". Cause: only the 20:47 UTC import released, GitHub started it hours late,
   and the 12-hour build gate then skipped it, so live prices aged a day and more. Every sealed import now releases (the gate still
   allows one production build per 12 hours), and `dexcompare-freshness.yml` (every 2 hours) starts the import and fails red
   (GitHub emails the owner) when the snapshot is over 12 hours old, or the last release over 26.
3. **Sort and filter on every listing** of 8+ products (`GridControls`, `lib/grid-sort.ts`): price both ways, price per pack,
   % under median, newest set; set, era, language and price band. In the browser only; the server HTML keeps one order.
4. **One visible order.** The eBay strip sat after the 4th product and read as the list restarting. On a listing it now sits under
   the whole grid, and no sponsored tile sits among the products.
5. **Typo-tolerant search.** A word that matches nothing is replaced by the nearest catalogue word (1 edit for 4-6 letters, 2 for 7+,
   swaps count once; `suggestQuery`), and the box and the browse page say "Showing results for …". No match: the most widely stocked
   products instead of a dead end.
6. **Less above the title.** The heavy test's banner pair at the top of every desktop page is gone (the pair below the content
   stays), and the sale line under the header closes with ✕ for 7 days.

The heavy ad test (2026-11-19, read 10 Dec) loses its top pair and slide-in, and its pop-up drops from three a visit to one, from
this release on: the 10 Dec read compares desktop before and after this deploy time separately (ops/product-ux/log.md), never pooled.

## 2026-11-23: The owner's UX review, P1 (consistency)

- **Delivered price by default** (P1 9): the table and the best-price card rank by price + shipping unless the visitor picked
  "Price" (`lib/ship-mode.ts`). Cards and deal rows still show the item price: per-card shipping is not in the card data yet.
- **Stores first, marketplaces below** (P1 10): on the product page the stores lead, cheapest first, and eBay, TCGplayer and Amazon
  sit under a labelled "Marketplaces · Ad" block (`OfferRowsWithEbay marketplacesBelow`). This reverses the owner's 2026-10-26 and
  2026-11-17 pinned-at-top order for the product page; the quick view keeps its order until its A/B reads (3 Dec). The product
  page's rows test ends here (its arms changed shape).
- **One primary action per row** (P1 11): "View deal" stays the button; the thumbs are hidden on phones; the cart button is a quiet
  "Save" beside it.
- **The cart is the Shortlist** (P1 12): every label says Shortlist / Save, and the drawer says what it is every time it opens:
  "Prices you saved. DexCompare sells nothing: you buy at each store on its own site."
- **Shorter product page** (P1 13): sticky jump links (Prices, History, Facts, FAQ) under the header; the price history moved up
  beside the best price, and the small eBay + TCGplayer pair that sat there moved under the price table.
- **One discount definition** (P1 8): a card's badge says "N% under median" with the definition on hover; a deal row says
  "N% under median" or "N% under 30-day typical", whichever its tab ranks by.
- **One-line intros** (P1 14) on the deals, sets and Pokémon pages, with "How it works" linking /about.
- **Reliable images** (P1 15): an image that fails is tried once more after 1.5 s, then shows the site mark (SiteAnalytics).

## 2026-11-24 — Owner's UX review, P2 batch

The owner's 2026-11-23 review, P2 and the measure item, on DexCompare:

- **Deals menu: five entries at most** (P2 16): the season's one sale page starred first, then Today's deals, Cheapest per pack,
  Back in stock and Price moves. The pre-order guides and the release calendar moved to a "Coming soon" column of the Sets menu,
  the weekly digest to the Guides menu's "The data", so no page lost its header link (`tests/shell.test.ts`).
- **Filter boxes on the sets and Pokémon indexes** (P2 17, `ListFilter.tsx`): every item stays in the server HTML; typing hides
  the ones whose words don't match, and a series with none left. Set logos were already there; Pokémon get no artwork (not ours).
- **Empty states** (P2 18): an empty shortlist offers today's deals for the visitor's region; search with no match shows the most
  stocked products (P0 batch). "Cart" wording left on the shortlist's buttons is gone.
- **Reduced motion everywhere** (P2 21): one catch-all rule at the end of globals.css stops every animation and transition for a
  visitor whose system asks for less motion, the festive lights included. Focus rings were already on every element.
- **Search funnel** (item 24): `search_zero` (nothing matched) and `search_fixed` (only the typo fallback matched), with the words
  (lower case, letters and digits, 40 characters) and the template, once per query after 1.5 s of no typing. Buy clicks already
  carry their template (`buy_click` page).

## 2026-11-24: Booster Bundles and Ultra-Premium Collections can reach "Most popular" (merch, backlog M19)

The region home's first tab ("Most popular", owner 2026-11-20) ranked only in-stock booster boxes, ETBs and packs. In the 7 days to
23 Nov, Booster Bundles took 328 and Ultra-Premium Collections 311 of the site's 1,583 buy clicks (ETBs 301, boxes 240), and the two
most-clicked products were the 30th Celebration UPC Day (213) and the 30th Celebration Booster Bundle (131): neither type could reach
the tab. `homeRails` now also reads the eight best-ranked in-stock bundles and UPCs (same `inStockOfType`, upcoming sets excluded),
for that pool only (no new tab or section), and they take at most three of the eight, entering only on demand
(`lib/home-rank.ts` scores; boxes/ETBs/packs first among equals), the same rule MTG Compare uses for decks and Secret Lair (E6).
Home list only: the quick view, price rows and paid rows are untouched (A/B freeze 20 Nov to 3 Dec). Read 1 Dec (merch E7).

## 2026-11-24: one indexed copy of each tool (page scorecard, Job D)

The 23 Nov page scorecard (`strategy/page-scorecard-2026-11-23.json`, Google's 28 days to 20 Nov) put DexCompare's tool copies at
the bottom: `/uk/tools/trade-calculator` (79 impressions, position 46, no click, no visit), `/ca/tools` (28, position 44),
`/au/tools/deck-builder` (27, position 57) and `/uk/tools` (8, no click), while no tool page reached `data/demand.json`'s
top views in any region. A calculator works the same in every region, so four indexed copies of each one split the little
signal it gets.

- **Each tool is indexed in one region, the US** (US-first, 2026-11-22), except the two that read the region itself, which keep
  AU too: the selling-fee calculator (eBay's AU fee presets, `lib/fees.ts`) and the value checker (Bing's top page on 2026-11-08,
  reached through `/card-value`). `TOOL_INDEX_REGIONS` / `toolIndexed` in `src/content/tools/index.ts`; always a subset of
  `INDEXED_DETAIL_REGIONS`.
- **The tools index** (`/<region>/tools`) is indexed where at least one tool is (US, AU). Before, it was in the sitemap in all
  seven regions, NZ/SG/EU included, though none of their tools was indexable.
- Every other copy stays live and linked for visitors: `noindex, follow`, its own canonical, no hreflang, out of the sitemap.
  Nothing redirects and no URL changes.

Read ~8 Dec in Search Console: `/us/tools/*` impressions and position against the 23 Nov scorecard. If a US tool gains nothing
and an AU/UK/CA copy shows real clicks before the change, give that region back to the tool.
## 2026-11-24: Store partner codes, starting with Cardboard Hero's COMPEMP5

Cardboard Hero (CA, our GoAffPro affiliate store, most of whose referred orders came from DexCompare) issued COMPEMP5
on 24 Nov: 5% off the order, items already on sale excluded, linked to our affiliate account so a code order is
credited to us even when the ref is lost. `lib/store-codes.ts` (ported from OP Compare's store partner deals) lists
such codes; `StoreCodeChip` shows one beside that store's open rows in the price table and quick view, tap to copy. A
label only: never applied to a price, the sort or "Best price" (`tests/store-codes.test.ts`). A code hides itself 30
days after it was last confirmed. The store kept the rate at 2% for every affiliate; we accepted, since it already earns.

## 2026-11-24: Marketplace order outside the US, 50/50 from 3 Dec

The owner asked whether eBay, TCGplayer and Amazon side by side take clicks from each other. 30 days to 23 Nov: eBay
earns about A$0.35 a click, TCGplayer about A$0.42 (A$0.23 without orders over US$1k), Amazon about A$0.32. With Amazon's
rows off (13-16 Nov) Dex's paid clicks per 100 visitors held (30.6 to 28.9) and mostly moved to TCGplayer, so the three
mostly shift clicks among themselves. The open question is outside the US, where TCGplayer is a US shop: 1,309 of Dex's
2,449 TCGplayer clicks came from abroad, and Impact cannot show how many of those buy. `lib/mkt-order.ts` tests arm
"local" (eBay, the region's own Amazon, then TCGplayer) against today's order, in the product page's Marketplaces block
only, by CSS order (same rows, words and links), never the US or the quick view, from 3 Dec (after the A/B freeze and
Dex's 3 Dec reads; Dex's only new test). Event `mkt_order` {k}: `<arm>:seen`, then `<arm>:ebay|tcg|amz` once a visit.
Read 17 Dec: clicks per 100 seen visits weighted by each network's A$ per click (`tests/mkt-order.test.ts`).

## 2026-11-25: Type hubs are indexed only with ten open products in the region

The 23 Nov page scorecard (Job D) put several type-page copies at the bottom: `/nz`, `/eu` and `/us/type/booster-box-cases`
(positions 71, 55, 33), `/au/type/booster-bundles` (65), no click on any. A type page was indexable wherever the region listed
one product of the type, and in the sitemap from three comparable ones, so a case page with 3 of 16 products in stock (EU) or
none of 38 (NZ ETB cases) was asked of Google as a hub. Now a type copy is indexed only where 10 or more of its products are
open (in stock at a store, or TCGplayer in the US): `MIN_TYPE_INDEX_OPEN`, `typeHubIndexed` in `lib/index-tiers.ts`. Below it
the page stays live and linked, with noindex, follow, its own canonical and no hreflang, and leaves the sitemap; the indexed
copies' hreflang names only each other (`typeIndexedMarkets`). One rule for the page, its hreflang and the sitemap
(`tests/index-tiers.test.ts`). No URL changes.

By the 24 Nov data the sitemap loses 24 of its 119 type URLs: the case types in EU, UK, NZ, SG (and AU bundle cases), Build &
Battle Stadiums outside the US, and short shelves (NZ/UK Build & Battle Boxes, AU/UK/NZ/SG UPC type pages, NZ booster bundles,
EU Pokémon Center ETBs, SG decks and sleeved boosters). None is in `data/demand.json`'s top pages. The standalone UPC hubs
(`/<region>/ultra-premium-collections`) are untouched. Every US type
has 10 or more open and stays indexed, including `/us/type/booster-box-cases` (31 open of 33): the scorecard's noindex verdict
there read 5 impressions, not a thin page. `/au/type/booster-bundles` (20 open) stays too. Read ~9 Dec in Search Console:
indexed type pages and their positions against the 23 Nov scorecard.

`/us/releases` (the scorecard's other noindex verdict, 29 impressions at 63) is NOT noindexed: it is the US copy of the release
calendar, the one real answer for "Pokémon TCG release dates", and /nz/releases ranks 8.7 with the same template. A US hub
at 63 needs work, not a noindex (US-first, 22 Nov).

## 2026-11-25 — Fiverr usability review, ported from TCG Prices

A paid tester's think-aloud on TCG Prices (tcgcompare DECISIONS.md, 2026-11-25) asked whether we compare every store or only the
ones that pay us. Under the price table the product page now says "Every store we track is listed, whether it pays us or not, in
price order" with a link to /methodology, and the group-chat share button reads "Share deal" (its full wording stays as the
button's accessible name): the tester found the page's buttons too wordy. Cart and watch wording wait for their A/B verdicts.

## 2026-11-26: The header's string of Christmas lights is removed (owner)

Owner, 2026-11-26: "I don't really like the Christmas lights on the very top." The string of lights hanging under the header
(2026-11-20) is removed on every Compare site: the `.xmas-garland::after` rule is gone from the `xmas-logo` block in `globals.css`
and the class is off the header. The Santa hat on the logo stays, and nothing else of the Christmas layer changes.
## 2026-11-25: The landing page's banners mid-page, and ad columns in the empty sides of a wide window (owner)

The owner, 2026-11-25, on a desktop: "Why are the display ads at the very bottom of the site? … there's so much space on the left and the
right side of the website." (Ported from YGO Compare, #267.)

- **Landing page (`/`):** the eBay and TCGplayer banner pair moves from under the FAQ to right after the product grid, before the
  popular pages, the reading matter and the FAQ. The region home already had it under the in-stock shelf; product and set pages keep it
  under their own content.
- **Gutter ads** (`components/GutterAds.tsx`, `.gutter-ads` in globals.css): from 1440px wide, one slim labelled column in each empty
  side, eBay's live sealed listings on the left (the banners' own CDN-cached read) and TCGplayer products on the right; a light-ad
  setting (`AD_HEAVY` false) keeps only the TCGplayer column. Sized to the gutter beside the page's 1152px content (about 110px at
  1440, 180px at most), 14px clear of it and of the window; absolutely inside `<main>` with a sticky card, so it starts under the
  header line, ends where the content ends and never takes width from the page. Browser only (CLS 0, no SEO change), labelled Ad,
  rel sponsored under `gutter-ebay` / `gutter-tcg`, never Amazon, never for ad-free members or in the app. Its tiles start after the
  banner's six, so a page never shows the same product twice side by side. This reverses "never a rail" (2026-11-13) on the owner's word.
- **Read:** gutter clicks per 100 desktop visitors from the release; if desktop store buy clicks per visitor fall 10%, the columns go.

## 2026-12-02: "Japanese edition" rows on 14 English set pages (test, 2 to 16 Dec)

The Japanese section (/<region>/japanese) was linked only from its own hub. Fourteen English set pages now carry one row,
"Japanese edition", under the product grid (`components/JapaneseEditionRow.tsx`): the Japanese set the English one was
built from (`lib/japanese-twins.ts`, one clear main source per pair, e.g. Prismatic Evolutions and Terastal Festival ex),
its open Japanese booster box (else pack) in the visitor's market with that listing's price, and a link to its own page.
It always says it is a different product (own card list, Japanese text, fewer cards a pack), is never ranked against the
English stores, never called the cheapest, and nothing is merged (sets-ja.ts stays a separate list). With no open
Japanese product in the market there is no row. One bounded read of that one set's rows, on those 14 pages only.
- **Test:** starts with the 2 Dec merge, so the Black Friday read stays clean; pass is 150 taps (`ja_edition`) across
  these rows and OP Compare's six in 14 days, read 16 Dec. The list stays at 14 until then (`tests/japanese-twins.test.ts`).

## 2026-12-03: Every page under (site) carries the ads (owner: "every single user must be able to see the ads")

The owner, signed in as Premium, saw only the sale bar and TCGplayer pill on his profile. The Premium ad-free flag was already gone
(2026-12-02); the real gap was that the `(site)` layout (account, profile, Premium, watches, collection, giveaway, guides, About and
the other pages with no region) drew NO ads at all: only the region pages and the landing page had them. `components/SiteAds.tsx` now
mounts the same set there, in the visitor's suggested region: the banners below the content, the gutter columns from 1440px, the phone
dock after a scroll, and the once-a-visit pop-up (the landing page keeps its own banners, dock and gutters and only gains the pop-up).
That layout is prerendered at build and must not read the database (`tests/vercel-ignore-build.test.ts`), so the tiles come from
`/api/ad-tiles` (request-time, CDN six hours). Every existing rule still applies: one prompt slot a visit, never while typing, no eBay
in the pop-up, no Amazon in pop-ups or the strip, never in the app. No ad depends on who the visitor is
(`tests/premium-sees-all-ads.test.ts`).

## 2026-12-03: eBay, TCGplayer and Amazon are the first rows of the one price table again (owner)

Owner, 2 Dec, from DexCompare and MTG Compare product pages: "why are eBay and TCGplayer not in the actual page price rows? … They should
behave exactly like the other store prices on our website except they have an extra best price tag (if they are), are always shown on top,
and have coloured buttons"; and on a page where eBay at US$95.00 was the cheapest: "why does it say best deal when eBay is the best deal and
should be on the price rows?" This reverses the 2026-11-23 and 2026-12-02 "Marketplaces block below the stores" (`marketplacesBelow`, BUG-02).
The product page's table draws eBay, TCGplayer and Amazon (Amazon stays the API-only row: a live price from its own API, else a search,
never a non-API number) as its first rows, then every store cheapest first, in the same row layout, cart button, shipping line and freshness;
only the button colour and the "Ad" label differ. "Best price" goes on whichever row is truly cheapest, marketplaces included, and while a
marketplace holds it NO store row says "Best deal" or "Best store price" (the 2026-12-03 "Best store price" chip is dropped). The page still
lists every row in the server HTML; the quick view is unchanged. The marketplace order test (`mkt-order`, outside the US) is retired: it
reordered a Marketplaces block that no longer exists, so it never counts a visit. Links, tags and `rel="sponsored"` are untouched.
## 2026-12-03: Dex phone test follow-up (Ata, Fiverr FO823501F6D02): blank band, small type, tap targets, affiliate links pinned

Owner (Bill): fix every finding, take Ata's recommendation on findings 1 and 2, and make sure affiliate links are not affected. Verified the
5fb0f5a5 fixes in real renders at 375 and 430 px (no horizontal scroll; header search fills the row on focus; results reach the first
screen; total is the main price; "In stock as of 7 hours ago"). What was still wrong, fixed here:
- Finding 6: in "Price + shipping" the best-price card still had a ~110 px blank band when eBay was the best price (the hidden store top and its
  "Also on eBay" line set the cell's height). The eBay top now carries the cheapest store's full line, shipping and checked time (no
  "vs $154.99 a…" cut), its badge line wraps, and the hidden price top reserves no row for its eBay line while "Price + shipping" shows.
- Finding 7: badge and tag type 11/10 px to 12 px; thumbs get a 44 px tap area (negative margin, no taller row); the Price/Price + shipping
  switch, chart ranges and the section tabs 44 px.
- Affiliate links: eBay (EPN campid 5339155912 + customid), TCGplayer (partner link + sharedid) and Amazon (tag + ascsubtag, rel sponsored)
  were compared before and after 5fb0f5a5 in all seven regions: byte-identical. `tests/affiliate-links-pinned.test.ts` pins them.
- Two stale tests updated (Amazon row is the stores' button style since BUG-02; DEPLOY.md lists `tcgplayer-gift-popup`).
Where eBay and TCGplayer sit in the price table (rows vs a Marketplaces block) is the "Put eBay and TCGplayer in price rows" thread's call, not this entry's.

## 2026-12-03: The pop-up advertiser test, TCGplayer's card against live eBay listings

The owner (2026-12-03): "change the pop up ad from TCGplayer to eBay listings across all sites and see if that gives us more
revenue". An explicit, one-off override of the standing "no eBay in pop-ups" rule, for this test only. Only a split can show
whether eBay earns more, so it is 50/50 by visitor, not a switch (RiftCompare DECISIONS.md, 2026-12-03, has the full entry).

- `lib/popup-arm.ts` + `lib/popup-ab.ts`: the corner card (`TcgSalePopup`) is `tcg` (today's) or `ebay` for half the visitors,
  sticky in localStorage `pop-arm`, 3 Dec 03:00 to 10 Dec 03:00 UTC (`POPUP_TEST`), then everyone is back on TCGplayer's card.
  The eBay arm keeps every rule of the slot (once a visit, never while typing, the visit's one prompt, no backdrop) and shows up to
  four live eBay listings from this site's own day-old eBay data (/api/ebay/<region>?c=chase): no new eBay call. Labelled "Ad · eBay", rel sponsored,
  its own EPN placement (the listing URL exactly as eBay returned it, so the arm is told apart by buy_click placement `ebay-sale-popup`), never Amazon. A market with fewer than two listings shows TCGplayer's card and is recorded
  `ebay_empty`. The last-day Cyber Monday card is never part of it.
- Measured with `popup_shown {arm, site, market}` and `popup_click {arm, site, kind}` (3 properties each) and the networks' own
  custom id per placement; read on 6 Dec (first) and 10 Dec (earnings per exposed visitor). Keep eBay: `popupArm()` returns `ebay`.

## 2026-12-03: Set pages indexed only where three comparable products are listed

Page scorecard (30 Nov): /ca/sets/astral-radiance (156 impressions, position 41) and /ca/sets/scarlet-violet (112, position 67.5) with no
click. The sitemap already listed a set only from `MIN_HUB_PRODUCTS` (3) comparable products in the market, but the page itself stayed
indexable at any count, so a set with one or two shelf rows was crawlable and advertised in hreflang. `setHubIndexed` (lib/index-tiers.ts)
now drives the page too: below three the page stays live and linked, but noindex, its own canonical, no hreflang, and the indexed copies
advertise only each other (`setIndexedMarkets`, lib/hub-data.ts). No URL change. Same shape as type hubs (25 Nov) and store directories
(30 Nov). Rollback: remove `noindex` and the `indexed` gate in the set page's generateMetadata. Read ~15 Dec in GSC.

## 2026-12-03: Advanced filters are Premium (owner), visible and padlocked

Owner: make the advanced filters users asked for Premium on every site so people have a reason to buy. On the list pages' bar (`GridControls.tsx`) three things are Premium's: the **% under market** sort, new **10%+ / 20%+ under market** floors, and **Save this view** (up to 8 filter hashes per page, kept in this browser). Rules, all pinned by `tests/feature-lock.test.ts`:

- **Visible, never hidden.** A free or signed-out visitor sees each control with a padlock; pressing it opens an in-place prompt (`LockedHint`: what it is, US$4.99 a month or US$39.99 a year, "See Premium" or "Sign in or get Premium"). It shows only after a press: no page-load popup, never while typing.
- **Enforced in the effect, not by hiding.** The sort and the floor are ignored unless the browser's membership (`usePremium`) says member, so a shared link with `#sort=under` or `#under=20` does nothing for a free visitor, and works for a member the moment the membership resolves.
- **Free and unchanged:** the cheapest price, every price row and the "% under" figure on a tile, price both ways, newest, most stores, in stock, set, year, price band and the name filter. The membership entitlement is RiftCompare's (US$4.99, 14-day trial path unchanged); the price is not touched.
- **Measured per feature:** `premium_locked_click {feature, signed_in}`; /premium carries the feature (remembered for the tab) in `premium_view`, `premium_trial_click`, `premium_checkout_open`; a visitor who must sign in first carries it as the sign-in `src` so RiftCompare stamps the new account `sister:<site>:<feature>`. Feature names are `under_market` and `saved_views`.
- /premium and its page copy list both features.

Ported to this site's grid bar (`GridControls.tsx`): the "% under median" sort, 10%+ / 20%+ under-median floors and saved views (sort, filters and floor kept as JSON). Not gated (free users rely on them to find the cheapest price): every basic sort and filter above.

## 2026-12-03: Prices go live without a release (owner)

Owner, 3 Dec: "is it possible to make it dynamic and not have a release that causes the prices to update". Until now an import's
prices reached the site only when its data commit built (the pages read the files the build bundled). Release gates kept skipping
those builds and live prices ran 20 to 47 hours old on most sites.

**How it works now** (`src/lib/public-data/live.ts`, OP Compare's snapshot-branch model applied to our file engine; MTG Compare got the same change the same day):

- Every import still exports `data/public/` and commits it to `main`, and `scripts/publish-live-data.sh` also force-pushes the same
  files, gzipped (about 8 MB), to the `dexcompare-live-data` branch (this public repo) as ONE orphan commit: `manifest.json` plus `snap/<stamp>/<file>.gz`. A new
  stamp per snapshot, so a reader never mixes two snapshots and GitHub's raw CDN never serves an old copy of a new path.
- A running instance reads the manifest at most every two minutes, from `routeQuery`/`routeRaw` (every public read awaits it). A
  newer snapshot is downloaded into `/tmp`, checked (meta.json parses, same format, same generatedAt as the manifest) and swapped in
  through `publicDataDir()`, which the file source, the price history and the TCGplayer readers all follow. Any failure keeps the
  snapshot already served. On by default on Vercel; `LIVE_DATA=off` (a Vercel variable) turns it off.
- Pages stay in the CDN for a day, now tagged `prices` (`Vercel-Cache-Tag`, `next.config.js`). After a publish the script waits until
  raw GitHub serves the new manifest plus two minutes, then calls `/api/live-data?purge=1`, which loads the snapshot and
  `invalidateByTag("prices")` (`@vercel/functions`): each page re-renders on its next visit, stale-while-revalidate, with the new
  prices. No build, no ISR write. A purge is honoured only for a snapshot under 90 minutes old and once per snapshot per instance,
  so the public route cannot be used to empty the cache. Pages stay server-rendered with real prices: nothing changes for SEO.
- **One release a day stays**: the 20:47 UTC sealed import (and manual runs, the schema sync). It ships code, refreshes the bundled
  fallback snapshot and the build's Amazon prices (24 hours at most; Amazon rows are untouched by this). The other three sealed runs
  and both eBay runs go live without a build: about 3 fewer builds a day.
- `dexcompare-freshness.yml` reads `/api/live-data` (what the live site serves) instead of production's commit. Over 10 hours with a newer
  snapshot on main lands a `[deploy]` re-release (the old path as a fallback); over 14 hours is red.

Rejected: shorter CDN times (four times the renders for every page, still up to six hours late), reading GitHub from each page
render (OP Compare does, with its own snapshot reader; our pages read through the Prisma-shaped file engine, which wants whole
files in memory), and a database (the egress rules).
## 2026-12-03 — Pop-up ads off on every site (owner)

Bill (2026-12-03): "are the pop up ads getting any clicks on our websites? if not then get rid of them as they cause annoyance".
Measured in Vercel Web Analytics and the earnings tags. Since TCGplayer's sale ended (2 Dec 06:00 UTC to 3 Dec 21:00 UTC) the
corner card brought 9 buy clickers across Rift, OP, MTG and Dex together (Rift 0, OP 2, MTG 2, Dex 5) against about 640
buy clickers on those sites; the eBay vs TCGplayer test (from 3 Dec 03:00 UTC) showed the card to about 500 visitors for 5
clicks (1%: TCGplayer arm 3, eBay arm 2), far too few to ever read by 10 Dec. In 30 days, pop-up tags carried 5 TCGplayer
sales (A$52.54, nearly all in the Cyber Weekend sale) and no eBay sale; the deals pop-ups (KaeYoung, Scent, Figure, Compare
Empire, Cam, Motor, Wargame, Wax) and BrickCompare's corner promo send no click event and carried no tagged sale. Threshold:
a pop-up stays only if at least 2 in 100 visitors who see it click, or it earned A$20+ in tagged sales in the last 7 days
outside a sale. None passed, so the switch (`CORNER_CARD_ON` / `DEALS_POPUP_ON` / `PROMO_POP_ON`) is false. The sale bar,
in-page offers and price rows stay. The test ends early with no winner. Turn one back on only for a real sale, and measure it.

## 2026-12-03 — The test kit, and the first three tests (owner: "more A/B testing on revenue, growth, retention")

**Why.** Six A/B tests ended between 2 and 3 Dec; four found nothing (ad-look, cart-arm, top-pair, ebay-pop) and one found a real
difference (the quick view's TCGplayer button: "View deal" beat "Buy now", 788/2,038 vs 695/2,018 paid visits, p 0.005). Each test
was hand-built (its own coin, its own event, its own reader) and read from the owner's Chrome, which was off on many days. Cosmetic
tests cannot be detected at our traffic (about 20-30% relative is the smallest difference two weeks can show), so the programme
runs fewer, bolder tests, the same code on DexCompare, MTG Compare and TCG Prices so their visitors pool, read by a server.

**The kit** (`src/lib/xp.ts`, `components/Xp.tsx`, `tests/xp.test.ts`; the same file on Dex and TCG Prices):
- A test is a line in `XP_TESTS` (id, two arms, start, end). The coin is tossed by `XP_BOOT_SCRIPT` in `<head>` before the first
  paint, which writes the CSS that draws the visitor's arm. Every arm is in the server HTML (`<XpShow>`; the arms but the control
  carry `hidden`), so the page is one CDN copy for everyone, crawlers see the control, and nothing moves (CLS 0).
- ONE event, `xp` {k: "<test>:<arm>:<stage>"}: `seen` (<XpSeen>, once a visit), `first` (once per browser), and the goals counted
  by themselves for every test the visit saw: `buy`, `paid`, `tcg`, `ebay` (from OutboundLink, AmazonLink and the pop-up's eBay arm,
  next to the buy_click they already send), `signup` (a price alert, back in stock or the weekly email), `back` (a later day within 14 days).
- Read by RiftCompare's earnings refresh with its server token (TCGEmpire `lib/earnings/experiments.ts`), printed on Empire HQ
  and in the Monday report, every three hours: no Chrome needed. Verdict rule unchanged (ops/ab-daily/RULES.md): none before the
  end; then p < 0.05 on the test's first goal ships the winner, else the control stays.

**The first tests, 5 to 19 Dec 2026:**
- r1 (revenue): "Also on TCGplayer · US$… · View deal" (Ad, placement `product-tcg-also`) under the best-price card, only where
  the best price is a store that pays nothing in both of the card's rankings and TCGplayer has it in stock. Goal: paid clicks per visit.
- g1 (growth): the best-price card's store button "View deal at <store>" (b) vs "Go to <store>" (a). Goal: buy clicks per visit.
- t1 (retention): the weekly price-drops email box (`WeeklyDropsBox`, placement "product") under the price table, vs none. Goals:
  sign-ups per visit, then `back` / `first`, read 2 Jan. The 2026-11-12 rule "never on a product page" is suspended for this arm only.


## 2026-12-03: Ad placements that get no clicks are switched off (owner)

Bill (2026-12-03): "can we also remove any of the other ads that aren't getting clicks pls", after the pop-ups went the same day.
Measured over 19 Nov to 3 Dec in Vercel Web Analytics (buy_click by placement) and over 30 days in the earnings tags. The banner
pairs, gutter columns, phone docks and strips drew about 1 clicking visitor per 1,000: DexCompare 21 of 20,352 visitors for its
banner pair and 15 for its gutters, MTG Compare 23 of 41,525 and 5, RiftCompare 18 of 6,473 and 4 (dock 3). Their 30-day earnings
across every site were about A$70, most of it in the Cyber Weekend sale; most sites' blocks earned nothing. The bar is the pop-ups'
one: a placement stays only at 2+ clicks per 100 viewers or A$20+ a week outside a sale. None of these passed, so each has an
`*_ON = false` switch at the top of its component (mounts left in place, so turning one back on is one line). What stays: the price
rows with eBay and TCGplayer at the top, the sale bar, the quick view's eBay and TCGplayer pair where it earns (DexCompare: 186
clicking visitors and about A$100 in 30 days), and the heavy-ad test's own placements until it is read on 10 Dec. Ads that stay are
shown to everyone, Premium included.

## 2026-12-04: The quick view draws the two-line price history too

The quick-view A/B test ended at 2026-12-04 00:00 UTC, so the quick view now uses the product page's chart
(`PriceHistoryTwoLine`, entry of 2026-11-19): the cheapest local listing and TCGplayer's market price (converted). The quick
route sends `tcgHistory` only with MIN_DAYS of it, as it does `history`, so the panel never reserves space for an empty chart.
`PriceHistoryChart` is no longer drawn anywhere; its tests stay as the series' render check.

## 2026-12-04: The home pages tightened, and page changes start on touch-down

The owner's inner-pages revamp (23 Nov: the pages "very, very fast to use", navigation better) reached this site once the home
page A/B freeze ended. Measured before: the first product sat 1,175px down a 900px laptop screen and 933px down an 844px phone; now 936px and 794px. The hero's padding and headline took the room, and on a desktop the giveaway sat
between the hero and the products.

- **CSS only, the same HTML** (one block at the foot of `globals.css`, reverts by deleting it): the hero's padding is cut, the
  long headline is a size down (two lines on a laptop, three on a phone), Penny's examples are one sideways row on a phone, and the
  products come before the giveaway at every width, as they already did on a phone since 26 Nov. The giveaway is still on the home
  page, straight under the products. No URL, title, heading, link, price, ad or JSON-LD changes; the home ranking and every
  running A/B test are untouched. A region home's "Popular now" links are one sideways row on a phone instead of four rows (`home-popnow`).
- **`NavBoost`** (`components/NavBoost.tsx`, mounted once in the root layout): the page a visitor is opening starts loading on
  touch-down or mouse-down, and a header menu link on a 120 ms hover, as a FULL prefetch the click then reuses, and a thin line
  along the top edge shows from the tap until the new page is in. Unlike the sister sites' version there is NO idle warm-up and no
  viewport prefetch: every page here is a server render, so a prefetch nobody clicks is a billed render (every link passes `prefetch={false}`).
  Paid links, `/go`, `/out`, `/api`, new-tab links and quick-view tiles are left alone; nothing on Save-Data.
  `tests/nav-boost.test.ts` pins it.

## 2026-12-04: The offer bar shows only on dated sale days

Owner, 2026-12-04 ("yep lets change it then please"), after the 3 Dec read of the top bar. Over 30 days the bar's paid
TCGplayer button drew about one click per 1,000 visitors (Dex 6 of 9,184 visitors in the sale and 4 of 5,977 after it,
MTG 4 of 4,830 and 1 of 1,914, Rift 4 of 961 and OP 3 of 355 after it). Its tagged earnings were A$0. What the bar was
worth came from sending visitors to the deals pages during the sale (Dex deal pages ~1,100 visitors with 287 buy
clickers, MTG ~950 with 112), and that traffic fell away once the sale ended.

So `offerBarDue` (lib/offer-calendar.ts) now decides whether the bar shows at all. It shows for the site's own event,
on a named sale day (Black Friday, Cyber Monday, Boxing Day), or, on a TCGplayer site, while TCGplayer's Christmas
order-by date is still ahead. Any other day there is no bar. `offerBarPaid` allows the paid button only beside that
order-by date. The TCGplayer sale card (pop-up) is unchanged. This replaces the 28 Nov rule that the bar runs all year.

## 2026-12-04: a guide can be indexed in fewer regions than the site (Pokémon Center ETB guide: US, UK, CA)

The 2026-11-30 page scorecard listed /au/guides/pokemon-center-etb-vs-elite-trainer-box (155 impressions, position 74, no
click, no visit) for noindex. Pokémon Center sells to the US, the UK and Canada, so the AU copy competes with the US one for
the same searches. A guide may now carry `indexRegions` (src/content/guides/index.ts); `guideIndexed` is the indexed regions
(`detailIndexed`) narrowed by that list, and decides the guide page's robots tag, its hreflang and the sitemap. The AU copy
stays live for visitors (noindex, follow, its own canonical, no hreflang); no URL changes. Every other guide is unchanged.
Play Booster display leaves the English box's page.

Revision, 4 Dec (first scheduled runs): GitHub's raw CDN served the OLD manifest to the site for minutes even with a query string,
so the purge two minutes after the push re-rendered pages from the previous snapshot (MTG, 4 Dec 17:39), and the next run's purge was
refused because the instance still served an older snapshot (MTG 22:28). Now `snap/<stamp>/files.json` sits inside each snapshot;
the publish waits seven minutes after the push (raw's five-minute max-age plus the two-minute check), then calls
`/api/live-data?purge=1&gen=<generatedAt>&stamp=<stamp>`: the answering instance loads exactly that snapshot from its new (never
cached) path and purges only if it serves it. Retried three times; a warning if the site never confirms.
Here the purge never ran at all on 4 Dec: the workflows pinged DEXCOMPARE_SITE_URL, still the old dexcompare.com, which
answered curl 403. The live-data steps and dexcompare-freshness.yml now call https://dexcompare.io directly.

## 2026-12-05: Phone eBay link format test: ended, no read

The phone eBay link test (PR #413, 30 Nov) split phone visitors 50/50 between today's direct EPN search link (customid `-ph`) and
the same search through eBay's rover redirect (customid `-rv`), to see whether rover carries our customid through the eBay app's
hand-off (ToolId 10049, the untagged fifth of eBay earnings). It shipped in the 30 Nov release; by 5 Dec Vercel counted 14
`ebay_arm` clicks in all (ph 9 from 8 visitors, rv 3 from 3 visitors, none since 2 Dec), because only our own `/sch/` searches
outside the quick view entered it, and most phone eBay taps are quick-view or eBay-vended listing links. That is far too few to
tell the arms apart by EPN sales, and the network no-tag share did not move (22.4% of 30-day earnings on 5 Dec vs the 22.6%
baseline). Per the plan, a test that moves neither ends: `linkArm()` returns null and clears the stored arm, so every phone keeps
the direct link exactly as before. The code stays so a later, wider test can reuse it; `tests/ebay-link-arm.test.ts` pins the end.

## 2026-12-05, owner (Bill): paid rows blend in as ordinary price rows at the top; only the Best price tag and a small Ad tag remain; no coloured or larger pinned rows

The owner's call: in the price table and the quick view, eBay, Amazon and TCGplayer rows sit at the top as ordinary rows, the same size, price size and button as a store row. The only extras are the "Best price" tag on the cheapest row and the small "Ad" tag. So: the eBay row and the TCGplayer row use the store button (`btn-primary` where best, else `btn-soft`), the cheapest paid row is never tinted (`or-hl` is for affiliate stores only), the eBay stand-out arm (`ebay-pop`) no longer restyles its button or row, and the quick view's eBay + TCGplayer pair is the small size and sits above the price rows for everyone. The "Sponsored" labels on those ad strips read "Ad". The Amazon row's price rule is unchanged: only an API price on the row.

The quick view's `mini` test (lib/ab.ts, phones: pair under or above the rows) is ENDED early by the owner: `visitOf` no longer carries a mini arm and the pair is above the rows for every visitor, phones included. Its three read-out keys stay readable (`splitByArm`). The `order` and `cta` tests are unchanged.

## 2026-12-05: paid buttons blend in (round 3, owner Bill)

Every paid eBay, TCGplayer and Amazon button left outside the price table (the sold-out callout's eBay box, the pre-order
marketplace row, the marketplace panel's Amazon row, the eBay strip, the query box, the sale and drop rows, the inline and
gutter ad CTAs, the nudges) now wears the store button (`btn-soft`), with only the small "Ad" tag. Ad units are labelled
"Ad:" instead of "Sponsored:". The A/B arms (eBay stand-out, link arm, popup arm) keep their logic; only the paint of their
paid buttons changed. Premium's CTA keeps `btn-tcg`. `.btn-ad`, `.btn-tcg` and `.btn-amazon` stay defined in CSS, unused by paid rows.

## 2026-12-07: the after-buy price alert card is retired

The "Not buying today?" card that offered a price alert after a buy click (2026-11-26) was shown to 159 visitors on DexCompare and 189 on MTG Compare between 24 Nov and 6 Dec, and created **0** alerts on either site (alert_created over the same week came from the ordinary alert form: Dex 19, MTG 7). Buy clicks held while it ran, so it did no harm, but it took a slot in the page budget for nothing. Removed per the rule set on 29 Nov (Product & UX): retire it if uptake is still about zero on 7 Dec. The next step, a one-line prefilled "Email me if it drops below" link under the best price as the only alert control, is an A/B test, not part of this change.

## 2026-12-07: "See recent eBay sales" under the price history (owner Bill: "what do people really want")

Read from the week to 6 Dec: one scarce product, the 30th Celebration Ultra Premium Collection, took 337 of DexCompare's 1,123 counted
buy clicks and 1,576 product-page views, most of them in the UK and Canada, and eBay sales nobody can attribute (the phone app
hand-off) are the network's largest single line (A$260 a week). The visitors on those pages are collectors and resellers as much as
buyers, and the question a price history raises for them is what the thing actually sold for. eBay's completed listings are the
public record of that, so the product page now carries one text link under the chart, "What did it actually sell for? See recent eBay
sales", labelled Ad: the same tagged search as the eBay row, on eBay's "Sold items" filter (`ebaySoldUrl`, placement `product-sold`).
It claims no price, sits below the price table, and is one line, not a block. Read `product-sold` clicks and eBay earnings in the
Monday reports of 14 and 21 Dec; under 1 click per 100 product-page visitors after two weeks, remove it.

## 2026-12-07: the marketplace order test outside the US restarts on the pinned rows

The test was built for the "Marketplaces" block under the stores and retired with that block on 2 Dec, before it counted one visit;
the Monday report still listed it as "no exposure in both arms". Since 5 Dec the paid rows are pinned at the top of the table again
(eBay, TCGplayer, Amazon), so its question is live again, and bigger: in the week to 6 Dec the regional pages outside the US took
more of DexCompare's counted views (Canada 2,325, UK 1,322, EU 604, Australia 354) than the US (3,543), while the US earned A$178 of
the site's A$208. Outside the US the second paid row is a US shop priced in US$. From 8 Dec, on non-US product pages whose table pins
both rows, half of the visitors see eBay, the region's Amazon, then TCGplayer (`lib/mkt-order.ts`, `OfferRowsWithEbay`); the same
`mkt_order` event counts it. Never the US, the quick view or a pre-order table. Read 22 Dec; RiftCompare's report reads 8 to 21 Dec.


## 2026-12-07: The test kit lost its exposures on load; wave 1 restarts 8 Dec, wave 2 joins it

The first Monday read (7 Dec) showed r1, g1 and t1 with a handful of `seen` against all their clicks (r1: 9 seen, 83 buy clicks).
`<XpSeen>` sends on mount, inside the page, before the analytics component has made `window.va`; `@vercel/analytics` drops an
event sent before then, and the kit had already marked the stage sent for the visit. Only visits that reached the page by a
client-side link were counted. The boot script in `<head>` now makes the same queue `@vercel/analytics` makes (`window.va` pushing
to `window.vaq`, which its script reads when it loads), so every event sent on load is kept, for every event of the site (the return
beacon and the hand-built tests too), not only the kit's. `tests/xp.test.ts` pins it.

The numbers from 5 to 7 Dec cannot be read, so wave 1 restarts with the same coins: 8 to 22 Dec (reader 8 to 21 Dec, returns to
4 Jan). Wave 2 (owner, 2026-12-07: "a series of more A/B testings") runs the same dates:
- h1 GROWTH: a "View deals" button on every in-stock product tile (b) vs today's tile (a). It opens the same quick view the tile
  does; the question is whether a visible button gets more visitors to a store. Goal: buy clicks per visit.
- s1 REVENUE: "See recent eBay sales" (shipped 7 Dec) shown (on, the control) or held out (off). Goal: paid clicks per visit, then
  eBay clicks: does the link add paid clicks or only take visitors off the price table?

## 2026-12-07 — Advertise with us: Bronze, Silver and Gold packages for companies

Owner: "an advertise with us page and tiers for companies ... priced appropriately for pretty much all of our websites ...
connected with Stripe". He approved the prices the same day.

- `/advertise` (in the footer and the sitemap) is the companies' page: this site's real 30-day audience, the one ad format,
  the three packages with their prices, the rules and the questions, with FAQPage, Service and BreadcrumbList data. It
  links no other site of ours.
- This site stores nothing and takes no payment: the forms post to RiftCompare's shared service (as the price alerts do),
  which opens Stripe Checkout, holds the card until the owner approves the ad, and publishes approved ads in a feed.
- `components/advertise/` and `lib/advertise/` are copies of RiftCompare's files (`Specifxx/TCGEmpire`,
  `components/advertise/`, `lib/sister-ads/`): prices and audience numbers change there first, then here. The charge is
  always RiftCompare's price, shown again on Stripe.
- One advertisers' box above the footer (`SponsorAds`), drawn in the browser from that feed, nothing while there are no
  ads: Bronze on browse pages, Silver also on the home page, Gold also on product pages and first. Always labelled Ad,
  never in a price table, never a best price or a deal, never changing store order.


## 2026-12-07: Pokémon singles stay off DexCompare; the chase cards also show on product pages

The owner asked whether Dex should get single-card pages now that MTG Compare has them. No, on the numbers:

- Pokémon single-card pages already exist in the network: 28,849 English and 30,596 Japanese cards on tcgprices.app/singles, 6,181
  English ones released to Google since 18 Nov. In 90 days they drew about 200 Google impressions at position 40 and no click.
- MTG Compare's 12,248 released card pages drew under 400 impressions in 90 days and are on hold until 15 Jan 2027.
- A second copy of the same TCGplayer prices on Dex would be the network duplicate the November core update punished, on a young
  host (dexcompare.io, 17 Nov) whose Google traffic is still its own name. The December core update is announced.
- Dex's own search queries (1,876 in 90 days) hold no single-card demand worth a page.

What singles can earn on Dex is the chase cards table (2026-11-30), which sends buyers to TCGplayer and eBay on paid links with
no pages of ours. It sat only on set pages (2,992 views in 28 days); product pages had 14,175. So the product page now carries
the set's five dearest cards, "The cards worth pulling from <set>", below the price table, under the placements
`product-chase-tcgplayer` and `product-chase-ebay`, with a link to the set page's full table. No new URL, no sitemap change.
Read the two placements' clicks on 21 Dec. Revisit card pages only after the core update settles and MTG's 15 Jan read.

## 2026-12-08: TCGplayer side rails: most popular sealed product first, at the top of both sides

Owner, 8 Dec: "for the TCGplayer banner ads … all be sealed products instead of cards … most popular first at the top for both
sides." DexCompare's rails were already sealed, but in newest-set order with the first six held back for the (switched-off)
banners. They now read `railTcgplayerTiles` (`lib/data.ts`): in-stock TCGplayer offers for products with a photo in the twenty
newest sets, one per product, ordered by `rankItems` (each product's /p/ pages' views and buy clicks from data/demand.json, times
what a click can earn) with exploration off; the (site) pages get them as `rail` from `/api/ad-tiles`. The tiles are dealt
alternately (`splitSides`): first top left, second top right, five a side; a right rail alone takes them in order. Placement
`gutter-tcg`, the tiny Ad label and the width gate are unchanged; the banner, dock, pop-up and strip tiles (`tcgplayerTiles`) are
untouched. Three tests already failing on main (region page render, a committed table's format, an empty alt text) are unrelated.

## 2026-12-08: TCGplayer side rails rank by strict popularity

Follow-up to the entry above (owner: "most popular first"): the rails' order is now page views + buy clicks × CLICK_WEIGHT from
data/demand.json, highest first. The home-rank value (price, stock, newness) only breaks ties and orders products nobody has viewed
yet, so a dear or new product no longer jumps a more viewed one.
yet, so a dear or new product no longer jumps a more viewed one.

## 2026-12-08: a TCGplayer banner on phones (the rails' sealed picks, under 1440px)

Owner, 8 Dec: "TCGPlayer earnings have dropped and I think it's because the ads aren't showing on mobile phone." Since the banners
went off on 3 Dec, the only TCGplayer ad block was the side rails, which need a 1440px window: phones, tablets and small laptops saw
none. Under 1440px the in-page ad spots the banners used (below the page's content, never above it) now draw ONE TCGplayer banner
(`PhoneTcgAds` in `components/InlineAds.tsx`): the rails' own tiles (`railTcgplayerTiles`: sealed, most popular first, handed down by
`RailTilesProvider` from the region layout and the landing page and SiteAds' /api/ad-tiles read), up to eight, scrolling sideways, a small Ad pill, rel sponsored,
placement `phone-tcg`. The server HTML holds an empty box of its height, hidden from 1440px by CSS (CLS 0); never a pop-up, never
pinned, no eBay or Amazon. `INLINE_ADS_ON` stays false. Read 22 Dec: `phone-tcg` buy clicks per 1,000 phone visitors against the 3 Dec
bar (2 clicks per 100 viewers, or A$20 a week outside a sale); switch `PHONE_TCG_ON` off if it misses.

## 2026-12-09: the phone TCGplayer strip's placeholder is its drawn height

Review of the 2026-12-08 strip (Fable, the owner's big-change rule): the empty box the server sends was 301px (315px from sm) and the
drawn strip 309px (323px), because the note under the banner has an 8px top margin the placeholder lacked; everything below moved 8px
when the page hydrated. The placeholder now carries the same margin (`tests/phone-tcg-ads.test.ts`). Nothing else changes.

## Store spotlight under the product price table (2026-12-09)

Owner, 9 Dec ("create that feature on our website and a method for him to pay"). A store that bought the Store spotlight on
RiftCompare's shared ad service (TCGEmpire `lib/sister-ads/spotlight.ts`, its own feed `/api/sister-ads/dex/spotlights`) gets ONE
labelled box under this product's price table (`components/advertise/StoreSpotlight.tsx`, the same file on MTG and OP), only
for visitors in the store's own market and only where that store has the product in stock here. It links to that store's row,
tagged utm_medium=spotlight, says "Ad", and never enters the table, the best price or the order. US$49 per four weeks for Dex,
MTG and OP together; paid on RiftCompare (card held at Stripe Checkout, charged on the owner's approval).

## 2026-12-09 — eBay: four runs a day, clicked products first, up to 4,800 calls

Owner: "can we give dexcompare and mtgcompare these spare calls and have their ebay prices update even more frequently please in
the best strategic way that maximises the quota?" (MotorCompare and SportsCardCompare were paused the same day, freeing eBay calls.)

- **One keyset per site, still.** Calls are never pooled across eBay applications (the API Licence Agreement 3.3: "Attempts to
  circumvent API call limits may result in suspension"). Dex keeps its own keyset; OP Compare moves to the Compare Empire keyset
  (2,100 spare since SportsCardCompare stopped), which leaves Dex the whole of its own. Until the owner runs
  `set-ebay-quota-moves.ps1` (it swaps OP's keys and sets the repository variable `DEX_EBAY_DAILY_CAP=4800`), Dex stays at 4,000.
- **Clicked first, every run** (`EBAY_CLICKED_FIRST`, `ebay-import.ts`): before the fixed feeds and the sweep, each run spends up to
  300 calls (a third of a small run) on the own searches of the products visitors clicked to buy (data/demand.json), most earning
  first (clicks × price × market weight), skipping any refreshed in the last two hours or cached empty. The plan is sized to what the
  pass leaves; what it does not spend goes to the per-product searches at the end.
- **Four runs** (08:37 full sweep 45%, 13:37 pulse 15%, 19:37 evening 25%, 02:37 pulse 15% of the day): what earns is re-searched
  about every six hours, eBay's age limit for displayed listings, and every run publishes live without a release.

## 2026-12-09: eBay pulses buy only what visitors click; sweep runs skip the clicked-first pass (Fable review)

The Fable review of the four-runs-a-day change measured 8 Dec: GitHub started the scheduled runs 8 to 12 hours late ("37 8" at
20:48 UTC, "37 19" at 04:17 UTC), so slot times are nominal and nothing may depend on run order (shares key off the cron string;
the per-Pacific-day counter holds the cap). In a sweep run the clicked-first pass mostly re-bought products the sweep covers for
free (49 clicked products were left uncovered after the sweep), and buying the fixed feeds (~270) in all four runs cut the sweep
to ~1,920 calls a day at 4,000. Now: the two sweep runs ("37 8" 45%, "37 19" 25%) buy the fixed feeds and the sweep, no clicked-first
pass (clicked products the sweep misses still go first in the per-product step); the two pulses ("37 13", "37 2", 15% each) buy
only items: the clicked-first pass (`DEX_EBAY_CLICKED_FIRST`, default 400, at most two thirds of the run), then uncovered products.
Sweep per day: ~2,260 at 4,000, ~2,820 at 4,800. Baseline to hold (8 Dec): 5,544 item feeds.

## 2026-12-09: Long price lists: the cheapest ten, then the tools

Owner, 9 Dec: "some items have 100+ price rows … optimise and allow users to filter whilst keeping our eBay, Amazon and TCGplayer ones
visible". This reverses the 2026-10-24 "all rows visible" call for long tables only.

Measured first (data/public/offers.json and data/demand.json, 28 days to 9 Dec): 88% of buy clicks and 98% of product-page views were on
products with 50 or more store rows in a market; 355 product-markets had 50+ rows, 49 had 100+ (Pitch Black Booster Box US: 133 rows,
a 9,300px table on a desktop, a 632 KB page). The quick view, capped at 10 rows since 17 Nov, took 6,068 buy clicks against the full
table's ~3,150 (product-table + listings-offer-row + amazon-table, Vercel, 9 Nov-9 Dec). The 2026-11-16 rows test (rt1) stopped
logging on 27 Nov (its prop was no longer passed); its one week (109 rt_seen) settled nothing, so it is retired with its code.

What ships (`lib/row-filter.ts`, `components/RowFilter.tsx`, EbayStrip.tsx OfferRowsWithEbay, product page only):
- eBay, TCGplayer and Amazon stay pinned at the top, never filtered or folded, with their order, tags and Best price rules unchanged.
- From 13 store rows (`FOLD_FROM`) the table shows the cheapest ten stores you can buy from (`TOP_STORES`) in the visitor's ranking
  (Price or Price + shipping), then "Show all N in-stock stores"; sold-out and not-checked stores are a further tap. Shorter tables are
  drawn whole, as before. The quick view keeps its own 10-row cap.
- A tools bar between the pinned rows and the stores: "Find a store (N)" (name or host, accents and punctuation ignored), In stock (on
  by default), Free shipping (only where a store's checkout measured free shipping), and a count line "77 in stock · $159 to $250".
  A search or the free-shipping chip shows every match. The chips are remembered (localStorage `rowfilter1`), the search is not.
- The server HTML holds the pinned rows and the cheapest ten; the rest is drawn in the browser from the same row data (no extra request).
  The count line states the Product markup's offerCount, lowPrice and highPrice, so they stay on the page (`tests/jsonld.test.ts`).
- Rows past FULL_ROWS stay lean in the data, but a row is full when it is in the first FULL_ROWS by price OR by price + shipping, so
  the visible ten are full rows in either ranking.
- One `rows_tool` event a visit per tool (a = all | find | stock | free | closed) to read whether people use them.
- `tableShape` counts the folded table for the ad plan; on long pages the pre-footer strip may now drop for density.

## 2026-12-09: the product share image shows the product (owner)

Bill: Reddit link thumbnails must show the actual product, as the Legacy and Radiance thumbnails do on Rift Compare. The product
page's og:image (`/og/p/<region>/<slug>`) was a price bar chart or a text card with grey placeholder rows: no product anywhere.
Now, whenever the product's photo is one satori can draw (`drawablePhoto`: TCGplayer's renditions, or a .jpg/.jpeg/.png file),
the route draws `lib/og/photo-card.tsx`: the photo on a white plate on the left (TCGplayer's 1000-pixel square, Shopify at 700
wide, 6 s timeout, PNG or JPEG only), and on the right the logo, the product name, the cheapest in-stock store price with the
store's name, the store count and the import's own median. Real prices only: the same in-stock store offers the page ranks,
marketplaces (TCGplayer), eBay and Amazon never; no store in stock means no price on the card. A photo that fails falls back to
the old cards, never a broken image. Cost: unchanged in kind. The route is still `force-dynamic`, drawn only when someone shares a
link, and held a day by the CDN (one photo fetch and one render per shared product per day, no ISR, nothing prerendered);
the PNG is larger with a photo (~0.3 to 0.6 MB), a few dozen a day at most. `tests/og-photo.test.ts`. A photo the route wanted and could not fetch holds its fallback card one minute (`s-maxage=60`, no SWR), never the day: Reddit freezes the first thumbnail it gets (Fable review). The price label says "Cheapest store price today" so pre-orders read right.

## 2026-12-10: Phone ads on the first screen

Owner, 10 Dec: "Mobile phone ads for our websites must be near the top thanks not near the bottom … should appear without having to
scroll". Measured at 390×844 before: the phone TCGplayer strip (2026-12-08) started 1,970px down the landing page, 2,600px down /us,
5,074px down a product page and 7,197px down a set page; /us/sealed had none.

- Pages that place their own block now place it twice, one per width: `at="top"` is a compact strip (`PhoneTopStrip`, 162px: Ad pill,
  the rails' sealed picks, most popular first, 84px tiles, "Shop →") on the phone's first screen, phones only (`md:hidden`); `at="bottom"`
  is the old block in the old spot, now `max-md:hidden`, so no width draws two. After: landing 651px (under the hero), /us 613px (under
  "Popular now"), product 588px (under the price alert, before the jump links), set 487px (under the title and chips), /us/sealed 407px
  (page 1, under "Prices checked", the layout's sealed picks).
- Placement `phone-tcg-top` (DEPLOY.md), so its clicks read apart from `phone-tcg`. TCGplayer only, rel sponsored, not fixed, no
  prompt, height reserved in the server HTML (CLS 0). Pages the layout serves (deals, types, stores…) keep the block below their content.
- Reverses "ads below the page's own content" (2026-11-19) for phones only, on the owner's word.

## 2026-12-10: "Protect your pulls": Amazon card-care picks under the price table

Owner, 10 Dec: "find a way to increase our amazon clicks and conversion - I feel like I've been too hellbent on eBay and TCGplayer".
- Why: in the 30 days to 9 Dec an Amazon click earned A$0.55 (A$822 / 1,499 tracked clicks) against eBay A$0.39 and TCGplayer
  A$0.36, and 274 of the 290 items our US visitors ordered were NOT the item we linked: Amazon pays on the whole basket for 24 hours.
  Any useful, closely related reason to visit Amazon earns.
- What: four card-care picks (penny sleeves, toploaders, Dragon Shield matte sleeves, a Vault X zip binder) in one card under the
  price table of an in-stock, non-pre-order product page (`components/AmazonAccessories.tsx`, `lib/amazon-accessories.ts`).
- Rules kept: exact product-name searches (never a bare keyword), the region's hard-coded tag, ascsubtag
  `dex-<region>-amazon-accessory`, rel sponsored nofollow noopener, an "Ad" label and the Associates statement, NO price, rating or
  stock. US, UK and Canada only (Amazon AU converted 2.7% and DE 1% for us). Never in the quick view, a strip, the dock or a pop-up.
  No heading element, so the page outline is unchanged. `tests/amazon-accessories.test.ts`.
- Read: placement `amazon-accessory` in buy_click and the Associates report (sub-tag) on 24 Dec; remove it if under 20 clicks a week.
- Review fix, same day: the card showed on a sold-out page too (the table still lists the sold-out rows, so `p.offers.length > 0`
  was true). It now needs an in-stock store offer (`best`), as the entry above says.

## 2026-12-10: Amazon US searchItems 800 → 1,500 a day (owner)

The owner picked "Raise Dex 800→1,500" on 10 Dec. Since ~8 Dec the US Creators API limit is revenue-based and the account's
status has been "ok" with no 429s, while 496 Dex US products still waited for an ASIN at 800 a day. Amazon pays A$0.55 a tracked
click against eBay 0.39 and TCGplayer 0.36 (30 days to 9 Dec), so a priced Amazon row on more pages is worth the calls. If 429s
start, cut MTG, Wargame and Compare Empire first; Dex stays last (ops/amazon-rate-limits.md).


## 2026-12-10: eBay runs are paced by the Pacific clock, not by which cron fired

Fable's day-after check of the 9 Dec quota move: on Pacific 9 Dec DexCompare spent 1,417 of its 4,800 calls and MTG Compare 1,718 of
4,200, because each run took a fixed share of the day keyed off its cron string (45/15/25/15%) and GitHub fired those crons 12 to 15
hours late or not at all: the 45% run never came, and a late "37 19" run landed in the next Pacific day. A lost run's share was lost.
Now every run asks `scripts/ebay-pace.ts` (`src/lib/ebay-pace.ts`) for its size: the day's target line (daily cap x (Pacific hours
gone + 6) / 24) less what the persisted counter says today used, at most 2,400 a run. A late run catches up, a missed run costs
nothing, and `reserve()` still enforces the daily cap. The cron string now decides only the run's SHAPE (sweep or pulse); a pulse
handed more than a quarter of the day runs as a sweep, since a sweep page feeds dozens of products. Two more pulse crons ("7 5",
"7 23") give more chances to run; they cost nothing extra. If the pace cannot be read the run keeps its old fixed share.
Tests: `tests/ebay-pace.test.ts`.

## 2026-12-11: The best store price back in a phone's first screen

The owner asked to make the sites' design better. On a 390–500px phone the product page's best-price card has been desktop-only since
6 Dec ("the price table follows the title"), but the strips added since (the TCGplayer strip, the email alert, the jump tabs, the
sales-tax note, the ranking toggle, the marketplaces first in the table) pushed the first price row to about 1,000px, and the cheapest
store's row further still. The only price in the first screen was TCGplayer's "Also on TCGplayer" ad, often dearer than the best store.

**What.** A one-row card under the title, phones only (`#best-phone`, `lg:hidden`): "Best store price", the price, the store, and the
same button as the best-price card (same href, `product-best` placement and /go click, g1's words). The phone ad strip stays where the
owner put it (10 Dec). `StickyBuyBar` now anchors on `#best-phone` where it is drawn, because the hidden `#best` read as "already
scrolled past" on phones.

**Tests running.** g1 and r1 end 22 Dec. g1 now counts this button's words on phones too (both arms equally); r1's "Also on TCGplayer"
sits under a visible store price on phones, which may lower its clicks in arm "on". Ship after 22 Dec if the reads should stay clean.

**Roll back.** Delete the `#best-phone` block.

## 2026-12-11: Small core-update cleanups: the NVIDIA story and past chart weeks leave Google; the charts say Pokémon (owner)

Owner, 11 Dec: "Do it for me pls" to the SEO plan's small cleanups ahead of the December core update.
- "Jensen Huang left NVIDIA. What happens to Pokémon card prices?" gets `indexRegions: []`: a tech-news story off a sealed-price
  site's topic. Live, linked, noindex,follow, out of the sitemap.
- The weekly charts: only the newest published week is indexed and in the sitemap; past weeks are near-identical tables, so they
  stay live and linked from /charts but noindex,follow. /charts keeps its canonical on the newest week.
- The chart pages, their share image and their ItemList said "Magic sealed" and "MTG Compare's daily price snapshots" (ported from
  MTG Compare on 2026-11-10 and never renamed). They now say "Pokémon sealed" and "DexCompare's".
- Not in this change: the product page's store counts (four different numbers on one page). Which count is right needs a live page
  read first.

## 2026-12-11: Every guide names Bill and George (owner, ahead of the December core update)

Owner, 11 Dec: "Do it for me pls" to the SEO plan's fix "put your name and George's on every guide". Only the NVIDIA guide named
anyone; the other 62 read "By DexCompare", while the about page names the two people who run the site. A named, linked byline is
one of the trust basics in the core-update playbook (rule 7).
- `SITE_AUTHORS` (Bill, George) and `guideAuthors(g)` in `src/content/guides/index.ts`: a guide's own `authors` win, else the site's
  owners. The guide page's byline links them to /about, and the Article markup names them as Persons. `tests/guide-authors.test.ts`.
- A template change: ship before Google's dashboard shows the rollout open, or after it ends; never during it.

## 2026-12-11: The product page's phone strip moves under the price table (owner, ahead of the December core update)

Owner, 11 Dec: "Core update is really important for us", then "Do it for me pls" to the SEO plan's fix of moving the phone ad
strip below the main content. Since #542 (11 Dec) the TCGplayer strip was the first block of a phone product page, above the
breadcrumbs and title, which reverses the core-update rule "ads sit below the page's own content, never above it" (2026-11-19;
core-update playbook rule 5) on the template Google ranks most.
- The phone strip (`at="top"`, placement `phone-tcg-top`, phones only) now sits right under the price table, before the price
  history. Same component, height reserved (CLS 0); from md up nothing changes.
- The home, region, set and sealed pages keep their first-screen strips (2026-12-10); only the product page moves.
- Cost: fewer phone-tcg-top views on product pages. Read its buy clicks on 24 Dec against 4 to 10 Dec.

## 2026-12-11: The 15 "[set] booster box price" guides leave Google (owner, ahead of the December core update)

Owner, 11 Dec: "Core update is really important for us - we need to go top 10 for dexcompare", then "Do it for me pls" to the SEO
plan's fix of taking these guides out of Google. Each one (14 from `set-booster-box-price.tsx` plus Delta Reign's own) chases the
same search as its product page (/p/<set>-booster-box), so two of our pages split one query, and fourteen pages from one template
read as pages made for a search, the pattern a core update demotes. None was among the 119 most-viewed pages in the 28 days to
10 Dec (data/demand.json); the product pages were (/us/p/delta-reign-booster-box 1,080 views).
- `indexRegions: []` on each: noindex,follow everywhere, out of the sitemap and hreflang (guideIndexed). URLs stay live, linked from
  the guides index, and each keeps its product links, so nothing 404s and no redirect is added (the core-update URL freeze).
- Merging them into the product pages with 301s waits until seven days after the December core update finishes.
- Ship before Google's dashboard shows the rollout open, or after it ends; never during it.
## 2026-12-11: Google Shopping feed reader (platform "googlefeed")

Shops whose storefront has no public product JSON (a custom Next.js shop, OpenCart, Squarespace behind a bot wall) keep offering
the Google Shopping XML feed they already send Google (Bangerpack, PullGold, Card Critter, Mugi; Topaz, Cardarium and Parfumbella
were asked for one). `src/lib/google-shopping-feed.ts` reads it. It is self-contained (no imports) and byte-identical in
DexCompare and MTG Compare, so another site copies it as is.

- A store with `platform: "googlefeed"` carries `feed` (the https feed URL) and `collections: ["*"]`: the whole feed, read
  strictly, so a title must name the game. The title matcher still decides every listing; a feed GTIN is kept, not matched on.
- robots.txt of the FEED's host is obeyed under RFC 9309 (`*` and `$` wildcards, longest rule wins, Allow wins a tie). A group
  naming our own bot (the User-Agent's product token) is the one obeyed; with none, every `*` group merged. A missing robots
  (404, 410, other 4xx) allows; a 5xx or network failure reads nothing that run. The storefront reader (`scrape-http.ts`
  `robotsAllows`) still matches prefixes only: check wildcard rules by hand when adding a Shopify or Woo store.
- One robots request and one feed request a run, with an honest User-Agent naming the site and contact address. A 401, 403 or
  429 on EITHER stops the read for the run, never retried or worked around. An HTML page (a challenge) or a feed over 25 MB
  fails the read.
- Every item must state its currency; one item in another currency than the market fails the read (yesterday's rows stay).
  Prices are never converted. Only `new` items; a link off the shop's own host (or its subdomains) is dropped; a sale price counts
  only inside its `sale_price_effective_date`. `in stock` and `preorder` are buyable; `backorder` and `out of stock` are not.
- A feed store is added to `src/data/stores.json` by hand after the usual vetting (a shop under 3 months: ask the owner; never a
  second storefront of a listed shop). The probe never adds or rewrites one.

**Review the same day (Fable, before the first feed store).** Four things the first version got wrong, each now a test:
(1) it took the first `<g:price>` anywhere in an item, so a feed that lists `<g:shipping>` (or `<g:loyalty_program>`) before
the price showed the delivery charge as the product's price; an item's facts are now its OWN child elements only, and an item
the file cuts off is not read. (2) A robots.txt rule with many `*` hung the import (a backtracking regular expression), and so
could a malformed feed; every scan is now linear, with no regular expression over the feed or a rule, and both downloads stop
at their cap while streaming. (3) A robots.txt group naming our bot was ignored and a 401/403/429 for robots.txt was read as
"no robots"; see above. (4) "1.299 EUR" was read as 1,299: a lone dot with three digits is a thousandfold doubt and is now no
price, as is anything that is not one plain number ("1e5", "-5"); links must be http(s). Still by design: the feed's redirect
is followed without a second robots read, and the title matcher alone decides what a listing is.

## 2026-12-11: Free listing, paid Store spotlight on all eight card sites

Owner (card, 11 Dec): stores that ask to be listed are listed free (after the usual checks) and asked for a link back; the one
paid extra is the Store spotlight, now on all eight card sites together (DexCompare, MTG Compare, OP Compare, RiftCompare,
TCG Prices, Lorcana, Gundam and Cyberpunk Compare), US$49 per four weeks after four free weeks, same price as before. No
one-time listing fee: "stores pay to be included" would need its own disclosure and would cut coverage. Paying never skips a
check, the box is labelled Ad, sits under the price table, never changes the order and is never called the cheapest. The
List your store page now says so (free listing, three months of trading, a shop we can read, link back within 14 days, the
Spotlight and its form), and the how-we-make-money copy names the Spotlight. RiftCompare's shared service
(`lib/sister-ads/spotlight.ts` `SPOTLIGHT_SITES`) holds the list; every site's box is the same `StoreSpotlight.tsx`.

## 2026-12-11: One-off Premium passes on the Premium page, and no trial copy left

Owner (11 Dec): "once-off premium access, like one day premium access for like $1 … 1 day access, 1 week access … like gym
memberships … on all of our compare websites", and no trials on any subscription. The shared Premium service (RiftCompare
DECISIONS.md, same date) now sells a Day Pass US$0.99, a Week Pass US$2.99 and a Month Pass US$6.99 to every member not on a
subscription: one Stripe payment each, never renewed, time added to the end of what is left. Here `PassOffers.tsx` draws the
passes the service sends (title, price, line), so a price changes only there: signed-in members get their own list from
`/api/sister-premium/status`, signed-out visitors the public `/api/sister-premium/passes` and a "Sign in to buy" button. A
member whose Premium is a pass (`source: "pass"`) sees "Your Premium pass", the end and the time left, no Manage billing
(there is nothing to bill), and can add time; a cached membership stops the minute its end passes (`stillActive`). The plan
notes no longer say "after your 14 free days": checkout has charged at once since 3 Dec. The funnel event keeps its name
`premium_trial_click` so the reads stay comparable.

## 2026-12-11: A pass holder can subscribe from the member card, and a repeat purchase shows its new end

Review of the one-off passes (same day). The shared Premium service always let a pass holder subscribe, but the member card had
no button for it: it now offers "Subscribe for US$4.99 a month or US$39.99 a year" under "Add more time". After paying while
already Premium (more pass time, or a plan), the page reloaded at once on the cached end and could show the old one for up to an
hour; it now waits for the new end or source. A cache written before the `source` field is asked again. The home slides button
said "Try Premium free" (there has been no trial since 3 Dec): it says "See Premium".

## 2026-12-11: The TCGplayer takeover test (two weeks, every visitor)

Owner (11 Dec): "crazy intrusive ad … very hard to escape … you have to wait 5 seconds to close it … pops up on your mobile phone,
it pops up on your PC … popular products or tailored to the user … run this for 2 weeks … for every user … see how much revenue
we can get", TCGplayer on DexCompare (eBay on MTG Compare), deployed at once. A deliberate, time-boxed override of the pop-up
rules (3 Dec: pop-ups off; 23 Nov: one prompt a visit, never on the landing page) for this test only. `TcgTakeover.tsx` +
`lib/takeover.ts`: a full-screen "Picked for you" sheet of six in-stock TCGplayer sealed products, on the 1st, 5th and 9th page
of a visit (at most three), 2.5 s after the page draws; the ✕ shows a 5-second countdown first, the backdrop never closes it, a
product click unlocks it. Picks: `/api/ad-tiles` `pool` (the rails' popularity order, 36 deep) re-ranked in the browser by what
this visitor opened here (product pages, set pages, product types; localStorage `tko-profile`, never sent). Prices in the
visitor's currency, ≈ converted from US$ (10 Dec rule). Kept: never while typing or over another open dialog, TCGplayer only,
labelled Ad, rel sponsored, tagged `tcg-takeover` (Impact sharedid `dex-<region>-tcg-takeover`), never in the Android app.
Googlebot is NOT treated differently (no cloaking); Google's intrusive-interstitial signal is a known cost of the test, during
the December core update, so Search clicks are part of the read.

Read (25 Dec, against 27 Nov-10 Dec and against MTG Compare): Impact sales and earnings with sharedid `*tcg-takeover`; buy_click
placement `tcg-takeover`; event `takeover` (k=shown v=phone|desktop:tailored|popular:vN, k=click v=position, k=close
v=how:seconds, k=leave v=seconds open); site-wide visitors, bounce rate and pages per visit in Vercel Web Analytics; Google
Search Console clicks. Switch off: `TAKEOVER_ON = false` in `lib/takeover.ts` and release; it also stops by itself at
2026-12-25 13:00 UTC.

**Paused the same day (owner, 11 Dec 05:39 UTC):** "for the one or two days of the google core update make sure we get rid of
any ads or anything that will affect the page ranks of our sites". `TAKEOVER_ON = false` after about 25 minutes live; the code
stays. Turn it back on when the rollout settles and extend `TAKEOVER.end` by the days it was off.

## 2026-12-11: The takeover's independent review (four fixes)

The owner's big-change rule: a second model tests what the first built. Checked in the owner's Chrome on the live site and on a
local production build at 390, 768 and 1440 (44 browser checks: the 5-second lock, Esc/backdrop/✕ ignored while locked, views 1,
5 and 9, typing, tags, ≈ prices, the window's two ends, Googlebot's user agent getting the same sheet). Four things were wrong:

- **A visitor the region script moves never saw the landing takeover.** `lib/region-boot.ts` sends a visitor on another region's
  page to their own (`location.replace`); the page they left had already counted view 1, so their own page was view 2 and nothing
  opened until their fifth page. Every non-US visitor arriving on a `/us` link was affected. The count now waits while
  `html[data-geo="pending"]`.
- **The keyboard walked out of the dialog.** Focus stayed on the page behind, so Tab reached (and Enter followed) links under the
  sheet, and a screen reader was never told a dialog opened. Focus now moves into the sheet, Tab cycles inside it, and focus
  returns where it was on close. A keyboard user still leaves with Esc or either close button after the five seconds.
- **"Shop all sealed Pokémon on TCGplayer" was read as a leave.** It opened TCGplayer without unlocking the ✕, and the tab switch
  logged `leave`. It now counts as a click (`takeover` k=click v=`all:<device>`), so the bounce read is not inflated.
- **A dialog that is in the page but not drawn could hold the takeover back for the whole visit** (MTG Compare's twin never opened
  behind its hidden cart drawer). Dex had no such dialog today; the guard now counts only dialogs that are drawn.

Left as built, on purpose: Googlebot gets the sheet too (the owner's known cost), and on a phone the ✕ scrolls with the sheet (the
"No thanks" button is at its foot).

**When it is switched back on** (it was paused for the core update the same day, before these fixes released): the fixes above
have never run live, so check one landing in a non-US time zone on a `/us` link opens the sheet on the visitor's own region page;
`TAKEOVER.end` is still 25 Dec 13:00 UTC, so a later restart needs a new window (and the test's 15-day bound allows no more); the
`shown` and `leave` counts from 11 Dec 05:20 to the pause are low and high respectively and are not a baseline; and the read
still has to weigh Google's intrusive-interstitial signal, because Googlebot gets the sheet.

Later the same day, from the MTG twin's review (mtgcompare 449): the takeover also waits while the tab is not visible (a tab
opened in the background ran the lock unseen and counted a `shown`), and the sheet's head (Ad label, title, the ✕) is sticky, so on
a phone the ✕ no longer scrolls away. The twin's region finding does not apply here: `useSoftRegion` already gives a page with no
region the visitor's own.

**On again the same day (owner, 11 Dec 07:28 UTC):** "switch it off only for the core update but why can't U turn it on now". The
core update was pre-announced, not rolling, so the takeover is back on (`TAKEOVER_ON = true`, end moved two hours to 25 Dec 15:00
UTC for the time it was off). It goes off again, with an urgent release, the moment Google's Search Status Dashboard shows the
update rolling, and back on when the dashboard shows it complete.

**Harder from 11 Dec ~08:15 UTC (owner, 08:00: "Can we make the ads even more intrusive and show up more frequently"):** every
page view (was pages 1, 5, 9), at most 12 a visit (was 3), 1.5 s after the page draws (was 2.5 s), the close locked 8 s (was 5),
and once more on the same page 45 s after a close. Bigger and bolder: 8 tiles in four columns from 1024 px, a darker backdrop, a
TCGplayer-blue top bar, bigger prices and buttons. Guardrails unchanged: always closable once the countdown ends, no fake or
hidden close, no redirect, no back-button trap, never while typing, TCGplayer only, tagged. Every `takeover` event now ends in
`:h2`; the 05:00-08:15 UTC period ("h1") is the events without it. The core-update off switch is unchanged.

**5-second lock again from 11 Dec ~08:45 UTC (owner, 08:35: "Make it a 5 second timer pls"):** the rest of h2 stays (every page,
12 a visit, 1.5 s, the 45 s re-open, 8 tiles). Events now end in `:h3`.

**Five days, not two weeks (owner, 11 Dec 09:16 UTC: "make the intrusive ads test 5 days please. I think 2 weeks is too
long"):** it ends by itself on 16 Dec 07:00 UTC (11 Dec 05:00 + 5 days + the ~2 h it was off). A pause for the core update moves
the end on by the time paused. Read it on 16 Dec against 6-10 Dec and against MTG Compare.

## 2026-12-11: Profiles get your own photo, a cover, a favourite game and a completeness bar

Owner, 23:01 UTC: "I think we should make accounts and profiles more appealing on the websites - like the option to choose a photo
etc." Drawn avatars and self-ticking first steps already existed (2026-11-30), but 77% of accounts set up nothing. Added to the
shared account and the profile card on Rift, Dex, MTG and TCG Prices (`lib/profile-extras.ts`, the same file everywhere):

- **Your own photo.** The browser crops it to a 192 px square and encodes WebP (JPEG where it can't), usually 3-15 KB, and sends a
  data URL to `/api/community/avatar` with `pick: "upload"`. The server takes only a base64 WebP or JPEG whose bytes really are that
  format, under 60k characters (`checkAvatarUpload`), and keeps it in `User.avatarImage`. It is shown ONLY to the member (their
  profile and their header, which read it from localStorage), so it needs no moderation. Picking anything else deletes it. The
  session (`lib/auth.ts`, `/api/me`) never selects it, so it adds nothing to every request. If a page ever shows one member's
  picture to another, an uploaded photo must not appear there without review.
- **Cover, favourite game, "I'm a…".** Picks from fixed lists (8 covers, 13 games, 8 collector types), never free text, through
  `/api/community/profile`; the game and type show as chips under the name.
- **"Your profile is N% done"** with the next thing to add and a "Finish my profile" button, until all five parts are set; then
  the new "Profile complete" badge. Nothing opens by itself.

## 2026-12-11: The Premium plan card, its passes and the price-rise note are on the first screen

- **Owner, 11 Dec:** "the actual prices and plan and note that premium is increasing is at the very top so people can see it
  without scrolling … there should also be one off passes - it should look like how riftcompare does it"; "could be another
  tab here that says one off passes, and also have the note that premium is increasing soon there".
- **The card** (`PremiumPanel`): the price-rise note first (`PriceRiseNote`: Premium rises to US$5.99/month or US$49.99/year
  for new subscribers on 1 January 2027, the shared service's decision of 8 Dec, RiftCompare DECISIONS.md; hidden from the
  cutover, 31 Dec 13:00 UTC, on), then the tabs **Monthly / Yearly / One-off pass**, the price, the button, a "or a one-off
  pass from US$0.99" link to the tab, then the features. `?plan=passes` opens the tab (the way back from signing in to buy).
- **The passes** (`PassOffers`) are stacked rows, name and length on the left and one button carrying the price on the right:
  the three side-by-side cards squashed the price into the name and the button into three lines in the card's column.
- **The page** puts the card beside a short title on a desktop and straight under it on a phone; the sentence, features and
  comparison follow it. A member still sees their own card. No trials, passes never renew, Premium keeps ads, the cheapest
  price is never paywalled.

## 2026-12-12: Premium page review fixes (the plan stays on a phone's first screen; the card follows the price rise)

Review of the 11 Dec change that put the plan card, the passes and the price-rise note at the top of `/premium` (owner: "at the very top so people can see it without scrolling"), run at 390px and 1440px.

- **The plan card shows the new prices from the rise** (`usePremiumRisen`, `PLANS_RISEN`): from 31 Dec 2026 13:00 UTC the shared Premium service charges a new subscriber US$5.99 a month or US$49.99 a year, and the card kept saying US$4.99 and US$39.99 ("−33%") once the note had hidden itself. It now reads US$5.99, US$49.99, US$4.17 a month, "−30%" from the same instant. Still to do before then: the other places that spell the old price (`PREMIUM_PRICE_LINE`, the account hub line).

## 2026-12-12: DexCompare: count Penny's taps; retire the return nudge and the cart Add button

Owner, 12 Dec ("Go ahead I'll take your recommendations", on the what-works audit):

- **Penny** (components/MascotGuide.tsx) had `data-cta="mascot-example"` but nothing read it, so there was no data at all. Each
  example tap now sends `mascot` {k: tap}. Read on 19 Dec against home-page visitors; she is removed if fewer than 2 in 100 tap her.
- **Return nudge** (ReturnNudge) retired: shown to 416 visitors, clicked by 2 (feature audit, 4 Dec). Files and tests stay.
- **Cart "Add" button** off (`CART_ADD_ON`): about 130 adds and 60 checkouts in 30 days across five sites, a flat A/B.

## No pop-up ads for Premium members (owner, 2026-12-13)

A paying member wrote in, angry that a TCGplayer pop-up kept coming back. Owner: Premium members (plans, passes, lifetime and
granted Premium) never get a pop-up ad. `NoPopupsForPremium` wraps every pop-up surface (the takeover tests, the sale / eBay
pop-up card, the deals pop-up, the floating phone dock) and renders it only once the browser knows the visitor is signed out or
free. Price rows (eBay, Amazon, partners) and the in-content ad block still show to everyone: the 2026-12-02 "Premium sees all
ads" rule now excludes pop-ups. /premium lists "No pop-up ads". Ad test reads (takeovers, pop-up arms) now exclude members.

## 2026-12-13: answer-engine signals on DexCompare, and an `ai_referral` event (owner: "get cited in AI answers")

DexCompare is the network's most AI-referred site: Vercel's referrers for 7-13 Dec show 184 visitors from chatgpt.com (Google sent
86, Bing 171), against 252 in the whole 28 days, so the channel is growing fast. It missed the 8 Dec AEO changes MTG Compare,
RiftCompare, OP Compare and TCG Prices got. Now, with no URL, title, H1, canonical, robots rule, request read or revalidate changed:

- The product page's "Cheapest" fact and the guides' "Prices checked" line also print the absolute UTC day the price was read
  (`dayMonthYear`, "13 Dec 2026"), in the server HTML. `Ago`'s "3 hours ago" is frozen at render time on a cached page, so a
  crawler had no date it could quote.
- `SOCIAL_LINKS` (the Organization's `sameAs`) lists the Instagram and Discord invite the footer already links; it was empty.
- `/about` carries a `Dataset` node with one `DataDownload` for the existing `/prices.json` (the file only, no price in JSON-LD).
- `AiReferralTracker` (RiftCompare's, 2026-11-17) sends one `ai_referral` event per session (assistant, landing path), so the
  weekly report can name the pages assistants cite, not only count visits. `lib/ai-referral.ts` also reads `*.chatgpt.site`
  (sites people build inside ChatGPT, already linking here) as `chatgpt-app`. `tests/ai-referral.test.ts`.

Read 3 Jan 2027: chatgpt.com referred visitors and buy clicks against the 7-13 Dec baseline (184 visitors/week).
## Christmas send-by dates on the gift guides (owner, 2026-12-14)

Owner: "position our sites with a good draw in strategy for last minute christmas gifts". From 1 to 24 December both gift guides
(`pokemon-tcg-christmas-gift-guide`, `pokemon-tcg-gift-guide-australia`) open with "Will it arrive by Christmas?"
(`content/guides/xmas-order-by.tsx`, `lib/xmas-delivery.ts`, the same data file on Rift, MTG, OP and TCG Prices): the region's
own national carrier's last recommended send dates (USPS, Canada Post, Royal Mail, Australia Post, NZ Post, read 13-14 Dec
2026, linked), order two working days earlier, and "too late to post?": the region's own stores (ask about collecting in
person) and, in the US, a line on TCGplayer's emailed gift card with no link of its own (a guide keeps ONE TCGplayer link).
EU and SG get the plain advice. From 14 December the home's gift banner reads "Last-minute gifts and send-by dates". No new
URL or ad slot (core update pending). Carriers' posting dates, never a promise a store delivers in time.

## 2026-12-13: Meta AI's crawler is allowed; every AI assistant's visits are counted

Owner, 13 Dec: "we need to get visitors from gemini, claude, muse, grok, etc. as well". Vercel's referrers (28 days to 13 Dec, all
sites) show ChatGPT far ahead, then Meta AI (l.meta.ai, ~32 visitors), Perplexity (~30), Gemini (~10), Claude and Copilot (1 each),
Grok none. Every site had blocked Meta's crawler (meta-externalagent) for cost since 2026-10, yet Meta AI, and its Muse agent
(Sept 2026), was already sending visitors. It is now allowed everywhere (a sealed-only catalogue of CDN-cached pages). `lib/ai-referral.ts` also counts Duck.ai, Poe, Kimi, Qwen, Doubao and Manus. `tests/robots-ai.test.ts`.
Grok fetches with ordinary browser strings, so robots.txt neither helps nor blocks it; Claude's search reads Brave's index; Gemini
and AI Overviews read Google's; Copilot reads Bing's. Those are worked on through search, not robots.txt. Bytespider stays blocked.

## 2026-12-14: d1, the daily Price Duel card on the home and product pages (owner: "be bold … new formats, new concepts")

The daily Price Duel (`/<region>/daily`, `lib/daily.ts`, since 3 Nov) is a share-and-return loop nobody finds: one menu link. Owner,
14 Dec, asked for bold tests of new formats to find hidden opportunities. The test kit's d1 (15-29 Dec, `lib/xp.ts`,
`components/DuelTeaser.tsx`): the "on" arm sees a card with today's first pair (two product photos, "VS", "Which one costs more?",
"Play today's duel") under Popular now on the home page and under the price table on the product page; a plain link to /daily, no
answer taken, no price shown (the card never gives the answer away). The page carries the next week's first pairs and the browser
picks today's (UTC), so the CDN's day-old copy is right. "off" is the holdout. Goals: coming back on a later day (back / first),
then buy (the guard). Sequential read; `back` counts for 14 days after a visitor's first exposure, so its last read is 12 Jan.
`duel_entry` {from} and `daily_done` count who plays.
## 2026-12-14: Missed the drawing (/us/missed-the-drawing) and the w1 test

Owner, 14 Dec, approving the untapped-demand research (item 6): Walmart and Target now sell their scarcest Pokémon product by
drawing ("walmart drawing pokemon" is a breakout search), and most entrants lose. `/us/missed-the-drawing` lists every product the
newest four drawings offered (`lib/drawings.ts`) with the cheapest US offer in stock today (`lib/drawings-data.ts`, headlineOffer,
offerLink, placement `missed-drawing`). US only: both drawings are US sales, so other regions 404 and the page has no alternates.
A drawing goes in as one entry at the top of DRAWINGS, each product by its own catalogue slug (never a lookalike; a product we
cannot tell apart, like "Tech Sticker Collection" with no art named, is left out), with a named source page, and the retailer's
drawing price only where that source printed it (Walmart 9 Dec: Delta Reign Booster Bundle US$35, 30th Celebration Mini Tin US$13).
The page says where today's price sits against that drawing price, never the other way round. Linked from the landing page's
popular list and /us/back-in-stock, in the sitemap. `tests/drawings.test.ts`.
Test w1 (`lib/xp.ts`, sequential, 15-29 Dec): control "compare" = each row opens the quick view (the Hot 100 pattern); "direct" = a
large "Buy at <store> · $X" button straight to the cheapest open offer, comparison as a small link. Goal buy. Built before the
December core update rolls out; it adds one page and changes no existing URL or ad slot.
## 2026-12-15 — Giveaway ticket multipliers and the network winners section

Owner (15 Dec): member and daily check-in give the minimum; Instagram follow 2x, Discord 3x, friend 5x, Instagram share 6x, Premium 20x;
one place with every site's winners, linking each site's giveaway. RiftCompare scores every point (its DECISIONS.md, same day); this
site's copy follows: the panel reads the round's numbers from RiftCompare's API (`weights`) and gains the Instagram follow box (the
entrant's handle, checked by hand on the winner, since Instagram can't list followers) and a "Multiply your tickets" ladder; the rules
and strip now state the streak check-in the Feb round actually scores (they still said +5). /giveaway gets a "Winners and giveaways on all
our card sites" section from RiftCompare's /api/giveaway/winners: the links to our other sites live only there, nofollow. Winners are
named only after they claim and say yes.
The home banner's line names the multipliers (it said +5 a check-in, +25 a friend).

## 2026-12-15: the takeover test swaps to eBay for its last day

Owner, 15 Dec 11:44 UTC: "can we make the tcgplayer pop up ads ebay on dex instead and the MTGcompare ones tcgplayer now? switch
immediately I want to do a quick A/B test beforee they switch off", then "deploy urgently". `TAKEOVER_STORE = "ebay"` in
`lib/takeover.ts`: the same sheet, timing, 5 s lock and tailored pick, but every tile and "Shop all" is an EPN-tagged eBay Buy It Now
search (placement `ebay-takeover`), eBay-blue buttons, no price on the tiles (we hold no eBay listing for them and claim none), no
Amazon. Events carry ":e1" instead of ":h3", and clicks are buy_click placement `ebay-takeover`, so the eBay day (15 Dec ~12:00 to
16 Dec 07:00 UTC) reads apart from the TCGplayer days. It is a period comparison, not a randomised split: read clicks per shown and
earnings per visitor, eBay day against the TCGplayer days, and MTG Compare's mirror swap the other way.

## 2026-12-16: The "Japanese edition" rows are removed (test failed)

The 2 to 16 Dec test (entry 2026-12-02) passed at 150 taps. The rows were on all 14 set pages (checked live on Prismatic
Evolutions) and Vercel Analytics recorded no `ja_edition` tap in two weeks; those 14 sets drew about 250 set-page visitors in
that time, while the busy sets (30th Celebration, Delta Reign) have no Japanese twin. Shoppers on an English set page are not
after the Japanese box, so the row, `lib/japanese-twins.ts` and its test are gone. The Japanese section itself stays.
## 2026-12-16: Amazon card-care picks in the quick view

Owner, 16 Dec: "we need some more amazon links on riftcompare quickviews and our other sites". The card-care picks (sleeves,
toploaders, holders, binder, deck box: exact product-name searches, the market's own tag, an Ad label, the Associates statement,
no price, US/UK/CA only) now also sit in the quick view, under the price rows, never on a pre-order. A quick view is opened by the
visitor for that one product, the case the owner accepted for the Amazon row on 2026-11-06 (Associates Participation Requirements
(o), products closely associated with the page); uninvited pop-ups, strips and the phone dock still never carry Amazon. The quick
view has its own placement and sub-tag so its clicks read apart from the product page's. Read the placement's clicks 23 Dec and
30 Dec; remove it if under 20 clicks a week.

## 2026-12-16: The takeover stays on, as a randomised TCGplayer/eBay split, to 16 Jan 2027

Owner, 16 Dec 07:39 UTC ("action all of your recommendations … deploy it urgently"), after the 11-16 Dec read: Dex tagged earnings
A$37.3/day against 19.2 before (Rift +35% the same days), phones up, Google flat; TCGplayer tiles 7.8% clicks per show, eBay 9.4% on
a short, US-night-only period. The pop-up comes back with the same rules (every page, 5 s lock, Premium never, the app never) from
16 Dec to 16 Jan 2027. Until the eBay arm's EPN earnings land (17-18 Dec), each browser is dealt TCGplayer or eBay at random and keeps
it (`TAKEOVER_STORE = "split"`, localStorage `tko-arm`): events read "h4" (TCGplayer) and "e2" (eBay), so the lead is chosen from a
fair split, then `TAKEOVER_STORE` is set to the winner. `CORE_QUIET` now stops the takeover too, so the core-update switch is one flip.
## 2026-12-16: k1, the first A/B/C test: a buy button in the quick view's cheapest-price box

Owner, 16 Dec: "use fable to research and implement more revenue boosting A/B tests" and "A/B/C tests could work as well with C
being a control". The test kit takes three arms now (`XpTest.arms` is a list; the boot script draws one of N fairly and hides the
others; `tests/xp.test.ts` pins a fair, sticky three-way draw). k1, 18 to 31 Dec, here and on MTG Compare, read pooled: the quick
view's "Cheapest price" box names a price and a store with no button, although over half of all buy clicks start in that panel.
Arm `off` is today's box; `go` adds one large "View deal at <store>" button to that same offer (the row's own tagged link, through
/go); `duo` adds the button and, under it, TCGplayer (its price, or its search) and eBay (its listing's price, or its search) as two
soft buttons after an Ad label. The box still names the same winner the table crowns (pickBestPrice); the paid pair is never called
cheaper and sits under the cheapest. Why these: a top-pick box with its own button raised sales per visitor 35% on an affiliate
comparison page (Convertica, 11 weeks, 97%), a sticky or hero call to action 8 to 25% (Conversion Rate Experts), and h1's visible
tile button won here on 11 Dec. Not on a pre-order (no box there). Exposure is a quick view that drew the box. Reads (RiftCompare
`lib/earnings/experiments.ts`, sequential): `k1-go` on buy, `k1-duo` on paid with buy as the guard, each against `off` alone at half
the usual p bounds because there are two comparisons. `qv_hero` {k: "<arm>:<main|tcg|ebay>"} counts the box's own clicks; the
links keep the quick view's placements (`quickview-table`, `listings-best-price`), so no new sub-id. Checked in a browser in all
three arms on a phone and a desktop: the seen, buy, paid, tcg and ebay stages and `qv_hero` all fire. The winner ships as an
ordinary change; if neither wins the box stays as it is.

## 2026-12-17: the winter look, tested (wt1)

Owner, 17 Dec: the sites look dull for the winter festive season ("light blue and snowflakes ... we need to be constantly changing
until we optimize"). This reverses the 8 Nov "no snow, no palette swap" rule for a test only. `wt1` (lib/xp.ts, 18-31 Dec, sequential)
gives half of visitors a winter look, stamped on <html> as `data-xp-wt1` by the boot script before first paint: ice-blue surfaces by
day and midnight blue at night (only --bg, --surface, --raised, --line), a soft glow, a light CSS snowfall and a few still snowflakes in
the top band of the page (pointer-events none, still under reduced motion), and Penny in a hat and scarf. Prices, buttons, the
best-price mark, paid rows and every size are untouched (tests/winter.test.ts). Shared block `winter-wt1` in globals.css, the same on
DexCompare, MTG Compare and TCG Prices. Goals: buy clicks per visit, then `deep` (a second page in the visit, the opposite of a bounce),
sign-ups and returns. It ends on 1 January by itself; a new-year look follows on its own.
## 2026-12-17: link-or-leave retired; Elite4TCG, King Card, L'Atelier and Collectors Guild AU back on

Owner, 17 Dec: "take your recommendation ... fix it based on what actually works now". The 28 Nov rule that a store listed on
request must link back or be removed is over. A read of Search Console and Vercel referrers (17 Dec) found only two stores ever
linked (PrimePull, Iconic), all store links together sent about 21 visitors in 30 days, 99% of the links Google counts to Dex
are from our own sites, and a link required in exchange for a listing is a link scheme in Google's spam policies. So the four
stores removed for no link (#572, #586) are listed again, their store pages un-retired. Stores are now asked for an affiliate
code, a shopper discount code, a post to their followers and Spotlight; a link is welcome, never a condition. Vetting is
unchanged.

## 2026-12-17 — f1: paid rows first, the cheapest store, then "Compare N more stores" (A/B)

The owner (17 Dec): about 80% of buy clicks should go to eBay, TCGplayer and Amazon, "we're giving the other ones too much room".
Vercel buy clicks 3-16 Dec: 42% of Dex's (without the pop-ups) and 48% of MTG's reached a paying row; the store rows under the
paid rows took the rest, most of it in the quick view (Dex 1,021, MTG 654) and the product table (502 / 412). Test `f1`
(lib/xp.ts, 18 Dec to 1 Jan, sequential, goal paid, guard buy): arm `fold` draws every price list (product page and quick view)
as the paid rows, then only the first store you can buy from in the visitor's ranking (the cheapest, with its price, badge and
button untouched), then "Compare N more in-stock stores", which opens the rest (and the tools bar) in place. Nothing is
re-ranked or renamed and the cheapest price is always in view, so the list stays honest. The list is drawn once for both arms:
the boot script now also marks `<html data-xp-<id>="<arm>">` and globals.css (`.f1-rest`, `.f1-more`) folds by CSS before the
first paint, so the server HTML, the CDN copy and the JSON-LD counts are the same for everyone and nothing shifts. Event `f1`
{k: "open"} counts the fold opened. If `fold` wins on paid clicks per visit without losing past the guard, it ships to every
card site; if paid clicks only move without rising, the control stays.

## 2026-12-17 — Pokémon merch, games and LEGO hub (/[region]/merch)

Owner: an "all things Pokémon" price comparison (games, merchandise, items, some cards), "on Dex compare", end to end on our
recommendation. Built as a hub on DexCompare, not a new site: Dex already has the traffic, the trading-card side of the network and
the affiliate tags, and a new domain would start from zero in the middle of the December core update.

- Catalogue: `src/content/merch.ts`, about 100 hand-picked items in seven categories (Switch/Switch 2 games, LEGO Pokémon by set
  number, plush and Squishmallows, Funko/MEGA/figures, card accessories, gaming accessories, books and board games), hottest first.
  Never an auto-generated long tail. No price, MSRP or date is written in; blurbs state only checkable facts.
- Matching (`lib/merch.ts merchTitleMatches`) only refuses: every `must` group, no `not` word, no second-hand/custom/fake word, and a
  Pokémon context. LEGO is matched by its set number.
- Amazon: the existing scripts give merch what the sealed products leave, at most 40 searches a region a day (`scripts/merch-amazon.ts`,
  data/amazon/merch-<region>.json) and 10 getItems a build (data/amazon-live/merch-<region>.json, git-ignored, 24 hours). Amazon's price
  shows only on the item page's Amazon row (`lib/merch-amazon.ts`, pinned by tests/merch.test.ts); tiles and quick views link only.
- eBay: `scripts/merch-ebay.ts`, inside the eBay import step before the pace is read, once a day, at most 110 Browse calls on eBay US,
  each reserved on the same EbayCallDay counter and cap as the import (never on top of it). New, Buy It Now, US seller, postage stated,
  over the item's floor, cheapest three by price + postage. data/public/merch-ebay.json, shown 48 hours. Other regions: a tagged search.
- TCGplayer: a supplies search on card accessories; the hub shows the newest set's chase cards (`ChaseCards on="merch"`).
- Google: the hub and category pages are indexable only in US, UK, CA, AU, EU (own Amazon store) and in the sitemap there; the ~100 item
  pages are noindex, follow until the 14 Jan 2027 read says which earn.
- Attribution: placements `merch-*` (EPN customid / Impact sharedid / Amazon ascsubtag `dex-<region>-merch-…`), so the empire report's
  placement column groups the hub as "merch"; every link names the item as `merch-<slug>` in buy_product / amazon_click, and those
  clicks reorder the hub (`orderMerch`).
- Reads: 31 Dec (clicks, Amazon and eBay coverage) and 14 Jan 2027 (earnings; whether to index item pages, move eBay quota, or spin
  the hub into its own site, only if it earns).

## 2026-12-17: the language in a store's URL handle, and a display beside its boosters is the box

A batch check after the One Piece "wrong cheapest box" report (OP Compare and TCG Prices, same day) found 23 in-stock Dex rows in
another language: the title read as English, but the shop's URL handle said otherwise (universetcg's "-spanish", German "-de",
biridama's "s-chinese", kadoone's duplicated listings whose handle ends in Chinese "copy" 副本/复制 and are often another product).
`foreignByHandle(url, title)` in `sealed-title.ts` refuses such a row in `rowsFromReads`: a CJK character in the handle, or a
language name or a trailing language code there. A title that says English outranks the handle (shops copy a listing and keep
its old handle), and Japanese products (`id.jaSet`) are skipped, since their handle says Japanese on purpose.

The same check found Dex's Japanese single-pack pages carrying whole boxes: "Booster-Display (Japanisch)", "Display 36 Booster",
"Display de 36 Boosters" read as a pack because the pack rule ran before the bare-display rule (21 in-stock rows on Japanese pack
pages, €79-€180 beside €3 packs). `classify` now reads a display named beside its boosters as the booster box, and refuses
"Booster / Display" and "Booster (Display 36b)", which some shops use for ONE pack sold from a display (€6.95, €9.50). Over today's
titles only pack→box (40) and pack→none (17) changed. The rest of the spread on the Japanese box pages is real store pricing
(US$85 to US$180 for Stellar Miracle, all Japanese), not English boxes mixed in.
## Flagship sites link each other from the home page (owner, 2026-12-17)

Bill: "our flagship website should have some really, really strong links to each other … like Dex Compare on the homepage, somewhere
near the top … also play MTG, check out MTG Compare", and the same between RiftCompare and OP Compare. This reverses, for the five
flagship card sites' home pages only, the 2026-11-19 core-update pass that left `/our-sites` in the footer as a page's one family link.
`FlagshipSisters` draws one thin row of chips under the hero ("Also play Magic? **MTG Compare** →"), one sideways row on a phone, so
nothing paid or priced moves off the first screen. Picks: Dex → MTG, OP, TCG Prices; MTG → Dex, Rift, TCG Prices; Rift → OP, Dex,
TCG Prices; OP → Rift, Dex, TCG Prices; TCG Prices → Dex, MTG, Rift, OP. Why home pages only: a block on every product, set or browse
page is the sitewide mesh Google reads as a link network; one block on five home pages, with anchors that say what each site is,
is a recommendation. Card side only (two-sides rule), plain followed links to each site's own home, the same for Premium members,
no new URL. A click sends `cross_site_click` {from, to}; read clicks per site pair on 31 Dec 2026 and drop a pair that earns no clicks.

## 2026-12-17 — A member still sees the plans on /premium

Owner, 17 Dec: "for all our sites we should still have the prices and page home despite saying you're premium so people have
the option to change plans etc". A member saw only their membership card. Now the plan card (Monthly / Yearly / One-off pass,
today's prices) sits under it, their plan marked "Yours" (read from the shared service's `api/sister-premium/plan`). A member
checkout would refuse never gets a checkout button: their plan reads "Your current plan", a monthly plan gets "Switch to yearly"
(an in-place Stripe update through the same route, never a second subscription), anything else opens billing. A pass holder,
whom checkout accepts, keeps the ordinary buttons and the price-rise note; nobody already paying sees that note. Passes a member
cannot buy show as prices only. `tests/premium-member-plans.test.ts`; RiftCompare DECISIONS.md, 2026-12-17.

## 2026-12-18: Boxes and cases everywhere (ranking, 80/20 holdout, tier tracking, rails, search, guides)

Owner, 18 Dec: "boxes and cases everywhere", planned by Fable, built in one pass; Rift Compare holds the reader and the shared
files (TCGEmpire DECISIONS.md, same day). Here:

- `lib/sealed-rank.ts`, `lib/bx-boot.ts`, `lib/bx.ts`, `lib/ad-seen.ts` are byte copies of Rift's. An Elite Trainer Box counts as a
  BOX on DexCompare (ETBs are most of Dex's TCGplayer clicks).
- The programme holdout (`bx-arm`: 80% on, 20% hold, 22 Dec-16 Jan, then 5%) boots in `<head>`; `bx-only` blocks hide for the hold.
  Event `bx` {k} and `ad_seen` {k, w} (one view in five) stay within Vercel Pro's two properties. `buy_click` keeps its two; the
  tier goes in its own `buy_tier` {k: case|box|bundle|other, placement} (from a `data-tier` wrapper or the product slug).
- Side rails and the phone TCGplayer strip: the popular SET first, then case, box, bundle (`boxFirstTiles`), replacing strict
  popularity (2026-12-08) there; on a set page that set's case and box come first. The takeover's `pool` keeps its own order
  (another thread owns it). The layout hands down 20 tiles so the page's set can be pinned.
- Search: a query about one set (a sealed word, or the top three results share a set) leads with that set's case and box from the
  whole index, TCGplayer-open only, at most two (`lib/search-box-first.ts`), for the "on" arm from 22 Dec.
- Set guides: "Open the set" under the contents (`GuideSetBox`, placement `guide-box`): the guide's first set's case then box on
  TCGplayer, the case's per-box price only when its title states the count.
- Not here yet: cm1 (the case line in price lists and quick views, 2-15 Jan), last-viewed rail tile, return card, case chip (all
  gated to 2 Jan, after the 22 Dec reads). Never in the tt1 slot under View deals.
## Bot traffic and the analytics bill: scripted browsers send no events (2026-12-18)

Owner, 18 Dec: "follow the same principle that TCGplayer uses, like their type of bot protection". Read from TCGplayer's public
responses that day: every page is one static app shell served from CloudFront (`x-cache: Hit`, the same ETag on the home page
and a product page), so a bot costs them a cache hit; prices load from separate APIs behind their own protection. Nothing a bot
does on a page touches anything billed per request. Here the closest billed-per-request line a bot reaches from a page is Vercel
Web Analytics: the 15-18 Dec billing export showed MTG 47,546 events (US$1.43) and Dex 34,871 (US$1.05) in four days, while
scraper fleets running real Chrome had already inflated MTG's visitors ~10x (26 Nov) and its ebay_pop "seen" counts.

So `<Analytics beforeSend>` drops every page view and custom event from a browser that is scripted (`lib/automated-browser.ts`):
`navigator.webdriver` is true (WebDriver/CDP automation, never a person) or the user agent names itself a crawler, script or
headless browser (Rift's `lib/bot-click.ts` list, Cubot taken out). It ONLY decides what analytics sends: no link, affiliate tag,
click, redirect or page changes, nothing is challenged, and every in-app, privacy and old-phone browser still counts
(`tests/automated-browser.test.ts`). Expect visitor, buy_click and A/B "seen" counts to drop slightly from the first release that
carries it: the drop is bots that were never people; compare tests within one side of that date.


## 2026-12-18: Boxes and cases in price alert emails (W9)

Owner, 2026-12-18: "boxes and cases everywhere". The alert feed (`/alert-feed.json`) gives a box, ETB or bundle item an optional
`c`: the id of its same-set case, itself an item of the feed (lib/case-link.ts pairing). RiftCompare's shared alert email then adds one
line under a fired box alert: the case's own lowest in-stock store price in that region and a link to its page (utm `email-case`).
No count or per-box figure is claimed; no extra email is sent.

## 2026-12-18: cm1, the case line under a box's paid rows (A/B, 2-15 Jan 2027)

Owner, 2026-12-18: "boxes and cases everywhere" (plan W2; pooled with MTG Compare, reader TCGEmpire experiments.ts `cm1`). A box's price
list on the product page and in the quick view carries one line under the paid rows for the "line" arm: "Case of N: $X at TCGplayer
(≈ $Y a box) · Ad", straight to TCGplayer's own listing of the same set's case (`lib/case-line.ts`, `components/CaseLine.tsx`,
placement `case-line`). The case is `caseFor`'s; its price is TCGplayer's US price shown as `tcgAdPrice` (≈ local currency outside
the US); N and the per-box figure only when the case's own title states the count, so most Pokémon cases show their name instead.
Exposure: a box list that could draw the line, both arms. Rows and their order never change; pre-order lists get no line. It starts
the day after f1 and k1 end. Ship rule: paid up with buy flat or up; remove if paid is not up or buy falls.
## 2026-12-18: "Still looking at …?" return card (boxes and cases programme, W4 step 2)

Bill's idea in the plan: remember what a visitor looked at and show it again. From 2 Jan 2027, for the programme's "on" arm only
(`bx-only`), a sealed product page remembers itself in the browser (`lib/bx-last.ts`, localStorage `bx-last`, the last 5, product
slug, name, own-page link and photo; no cookie, nothing sent anywhere). On a later visit (the newest entry 30 minutes old or more)
the sealed browse page and the type pages show ONE inline card above the grid (not the home page: its boxes tab is another thread's): "Still looking at <product>?" linking its own page.
No price is claimed (a stored price can be days old; today's is one click away). Inline, never a pop-up, so it is outside the
one-prompt rule. An inline boot marks `<html data-bxl="1">` before paint so CSS reserves the card's height (CLS 0). Placement
`return-card` (ad_seen), event `return_card` on click. Remove (plan W4): under 20 clicks a week network-wide after 14 days.
The rail's last-viewed first tile (the other half of W4 step 2) is not built here: the rails draw TCGplayer's own tiles, and a
product the visitor viewed is often not among them.

## 2026-12-18: Advertising prices cut to the rate rule (owner: "way too expensive ... around $50 a month")

The copy in `src/lib/advertise/` follows RiftCompare (TCGEmpire DECISIONS.md, same date): Bronze US$1.50 per 1,000 monthly
visits, ending in 9, min US$19 (Silver 2x+1, Gold 3x+2, all nine 40% off); single listing US$19 a week; Store spotlight US$49;
shops may pay on results through their own affiliate programme. Prices only change in RiftCompare first, then here byte-for-byte.

## 2026-12-18 — TCGplayer leads: the takeover is TCGplayer for everyone, and tg1 (TCGplayer row glow)

Owner, 18 Dec: "TCG player is our biggest lever … the pop-up ads should be more focused around TCG player … the price rows should be
more focused on TCG player. Maybe TCG player can have a bit of a glow." Numbers (RiftCompare /admin/earnings tags against Vercel
buy_click): 1-17 Dec on Dex, TCGplayer A$292 tagged from 1,647 clicks (A$0.18 a click) against eBay A$61 from 1,058 (A$0.06); across
Dex, MTG, Rift, OP and TCG Prices A$0.28 against A$0.16. The takeover split, 12-18 Dec tags: TCGplayer arm A$132.29 (9 orders), eBay arm
A$10.56 (3). eBay's untagged phone-app sales (about A$40 a day network-wide) are not in the eBay figures, so the row change is an A/B
guarded on paid clicks, not a straight switch.
- `TAKEOVER_STORE` = "tcgplayer" from the next release (settings "h5"); the 10% holdout stays, so the pop-up's net effect stays readable.
- tg1 (lib/xp.ts): "glow" gives li[data-row="tcgplayer"] a soft blue wash, a blue left edge and a ring on its button (globals.css; CSS
  only, nothing moves, the Ad tag stays, no row is called the cheapest). The calm-palette rule gives way for this row only, by the
  owner's ask. Goal TCGplayer clicks per visit, guard paid; 19 Dec to 2 Jan, sequential. Ship if TCGplayer clicks rise and paid and
  buy clicks do not fall.

## 2026-12-19: calmer pop-ups (owner)

A visitor wrote that a site of ours was "really annoying … mandatory pop up ads, with countdown timers … avoid it". The owner: "make
the pop-ups less mandatory … like 3 seconds". The takeover pop-up now locks its close button for 3 s (was 5), shows at most every
second page, never comes back on a page after it was closed (the 45-60 s same-page repeat is gone), and shows at most 6 times a visit
(was 8-12). Holdouts, Premium exclusion and the window are unchanged. Events carry a new settings version so the old and new periods
read apart.

## 2026-12-19: Set-launch reveal hubs on pre-order pages

Owner, 19 Dec (traffic plateau, picked "Hubs + weekly movers + Reddit"): every upcoming set gets a reveal hub. "<set> spoilers" and
"<set> card list" are the searches a new set brings, and the pre-order page is the set's indexed page before release. The daily
chase import (`scripts/chase-import.ts`) now also keeps, for every set not out yet, every card TCGplayer lists for it
(`revealsOfGroup`, no price floor, `reveals` in `data/cards/chase.json`), each with the day we first saw it; the pre-order page draws
them as "<set> spoilers: every card revealed so far" (`RevealedCards`), newest first, the dearest priced ones picked out, each card's
link TCGplayer's own page (placements `preorder-reveal-*`). Still no card pages of our own (2026-11-30). Flowing Fists has no TCGplayer
group yet (19 Dec), so the block appears by itself the day TCGplayer lists its first card. No title, URL or robots change.
## 2026-12-19: pb1, the phone deals bubble against the pop-up (owner)

Owner, 19 Dec: "a little bubble in the bottom left ... TCG player deals ... you can also have the three dots and you can just
dismiss that ... we shouldn't include it when we have pop-up ads ... It's either the pop-up ads or that ... do it on our flagship
websites ... make sure like it's pretty beautiful."

- **The test.** pb1, 20 Dec 2026 to 2 Jan 2027, phones (<768px) only, while the takeover runs, on RiftCompare, DexCompare, MTG
  Compare and TCG Prices. Arm `popup` (control) keeps the toned-down takeover (k3) exactly as it is; arm `bubble` gets NO pop-up and
  instead, from the visit's 2nd page, a "TCGplayer deals" pill bottom-left (`components/DealsBubble.tsx`, the same file on all four
  sites; rules in `lib/deals-bubble.ts`). A tap opens a bottom sheet of TCGplayer's sealed deals, cases first, then boxes; the ⋮
  menu hides it for the visit or for good. Desktop and each site's existing holdout (Rift 20%, Dex and MTG 10%) are untouched;
  TCG Prices' takeover has no holdout.
- **Rules it keeps.** TCGplayer only (no Amazon, no eBay), labelled Ad, rel sponsored; never on the landing page; never while
  typing, over another dialog or over the phone ad dock; never for Premium (inside `NoPopupsForPremium`); stays dismissed; fixed
  and slid in from off-screen, so no layout shift and nothing in the page's flow; lifts itself above a fixed or floating bottom menu.
  Light or dark is read from the page's own background.
- **Exposure and goals.** Exposed: a phone in the test on its visit's 2nd page, both arms; `deep` on its 3rd. Goal paid; guard buy;
  `deep` and `back` (return within 14 days) answer Bill's retention worry. SEQUENTIAL (daily look from day 3, early call at
  p<0.005 with 100+ hits). Reader: TCGEmpire `experiments.ts` lines `pb1` (Dex + MTG + TCG Prices pooled, event `xp`) and `rc-pb1`
  (Rift, own coin `pb1-arm`, event `rift_pb1`). Bubble events: `bubble` {k: shown|open|close|click|dismiss|empty, v}.
- **Ship rule.** Bubble wins if paid clicks per exposed visitor hold or rise and buy, deep and back do not fall: then the bubble
  replaces the pop-up on phones. Otherwise the pop-up stays and the bubble is removed.
## 2026-12-19: In stock at MSRP (owner)

Owner, 19 Dec (growth ventures card, picked "Pokemon push + Warhammer relaunch"): a US "buyable today at or near retail" page with
restock email alerts and a weekly Reddit post from it. `/us/in-stock-at-msrp` (`src/app/[region]/in-stock-at-msrp/page.tsx`).

- **What counts.** A product rrp.ts prices (Scarlet & Violet and Mega Evolution boxes, ETBs, PC ETBs, bundles, Build & Battle boxes,
  packs) that is open today at no more than 10% over MSRP (`NEAR_RETAIL_MAX_OVER`, `lib/near-retail.ts`), with 2+ independent
  stores in stock or TCGplayer (one shop's lone listing under MSRP is too often a misread title), at least half MSRP and its type's
  floor, and never a booster box of a `noBoosterBox` set. TCGplayer counts: it is buyable and pays. On day one: 15 products (7 boxes
  and ETBs, 7 bundles and Build & Battle boxes, 1 pack). Most current ETBs sit at $59.99 (20% over), so they are on the alert list.
- **The list.** One capped read of the US ProductStat rows (`lib/near-retail-data.ts`), then up to 40 product reads for each row's
  cheapest open offer, drawn as "Buy at <store> · $X" through /go with placement `near-retail` (the drawing page's direct-button
  pattern). Rendered per request, held by the CDN and purged by every import, so it follows each import. US only (MSRP is TPCi's US
  list price): every other region 404s, no alternates. No Amazon on the page.
- **The alerts.** "Not near retail yet": the boxes, ETBs and bundles 2+ stores list that are not near retail, most likely to earn
  first (`rankCards`), each with `NearRetailAlert`: ONE price alert on RiftCompare's shared service at the near-retail ceiling,
  sent with `restock: true` (lib/follow.ts), so it fires at that price or when it is back after selling out. No service change.
- **Links.** The landing hero's one line (`MsrpLink`, US visitors only), "Popular right now", the US home's "In stock today" shelf
  link, every US sold-out product page (`data-near-retail`), the sitemap.
- **Measured by.** Buy clickers with placement `near-retail` (empire report, dex-us-near-retail), and alert sign-ups: events
  `near_retail_alert` {product} and `alert_created` {from: "near-retail"}. Target (estimate): +300-600 buy clickers a week by mid Feb
  with the weekly Reddit post. `tests/near-retail.test.ts`.

## 2026-12-19: Singles back: PSA 10 copies on every chase table, and a hottest-cards page (owner)

Owner, 19 Dec: "If CCG individual cards is number 1 in search on eBay shouldn't we put some focus on those? Especially for Pokemon
… bring back some of the singles features". The 2026-12-07 verdict (no card pages of our own) stands: a second copy of TCGplayer's
card prices on a young host is the network duplicate the November update punished, and the December update is still pending. What
changes is how hard the singles we already show work for eBay, where the money in singles is: the network's biggest eBay
commissions in the 30 days to 18 Dec were slabs and high-value singles bought after a visit (Gaea's Cradle CGC 9 A$69, a Lorcana promo
A$77), while a tagged box order earns about A$3.

- **"PSA 10 (Ad)" on every chase table** (set pages, product pages, the merch hub): for a card worth US$20 or more, the card's tagged
  eBay search with "PSA 10" (`ebayGradedCardUrl`); on eBay US it is held to CCG Individual Cards (183454) with eBay's own Graded = Yes
  filter, elsewhere the search alone (other eBay sites number their categories differently). Placements `set-chase-graded`,
  `product-chase-graded`, `merch-chase-graded`. We claim no graded price.
- **`/[region]/chase-cards`, "The Pokémon cards worth pulling right now"**: the chase cards of the six newest RELEASED sets with three
  or more fresh cards (`hotCardSets`), newest first (hype first: the newest sets are what people open), each row with TCGplayer, eBay
  and PSA 10 links (`hot-cards-*`). Linked from the phone menu ("Chase cards (singles)") and the Deals mega menu's "Singles" column.
  **noindex,follow** on every region until the core update settles: putting it in front of Google is the owner's call then.
- Not changed: no card page, no sitemap entry, the old `/card/*` URLs stay 410.

Read on 2 Jan 2027: clicks on the `*-chase-graded` and `hot-cards-*` placements and `/chase-cards` visits (Vercel), and EPN sales
on `dex-*-*-chase-graded` / `hot-cards-*` custom ids.

## 2026-12-19: Singles back in the TCGplayer ads, one tile in three (owner)

Owner, 19 Dec: "we need some popular single cards in the ad listings for dex/mtgcompare. It should be a 1:2 split between
singles:sealed on the ads." This replaces the sealed-only rule of 2026-12-08 for every TCGplayer ad that lists products: the side
rails, the phone top strip and phone strip, the heavy banners and pop-up, the takeover, the deals bubble, the dock and the in-page
strips. `lib/ad-singles.ts` (the same file as MTG Compare's) deals the cards in at positions 2, 5, 8 …, so any three tiles hold two
sealed products and one card and the lead tile stays the most popular sealed product. The cards are the chase cards
(data/cards/chase.json) of the RELEASED sets whose sealed product is most viewed, round-robin across those sets, US$10-500 at
TCGplayer's market price, one printing per name, each linking to its TCGplayer product page through Impact; never a presale price.
A set page puts its own cards first; the boxes-first pin and the takeover's per-visitor ranking reorder each kind on its own, then
the split is dealt again. Every card tile reads under the "-single" twin of its surface's placement (`gutter-tcg-single`,
`tcg-takeover-single` …), so card earnings stay attributable. Still no card pages and nothing new in the sitemap (2026-11-30 stands).
The eBay strips stay sealed: the eBay feeds hold no single-card listings. Tests: `tests/ad-singles.test.ts`.

## 2026-12-20: Analysis guides may carry a labelled estimate (owner)

Owner, 20 Dec: blogs and guides are "our biggest lever to get visitors" and must be "insightful … some very unique ideas. Like, for
example, our prediction, the Pokemon 30th edition is going to be worth 3 times the amount in 2 years, with a graphical analysis".
The guides registry's old line "no forecast" gives way for analysis guides only: a guide may state OUR estimate of a future price when
(1) it is labelled as our estimate, not a promise, (2) the method and the data behind it are on the page, from our own price records
and sourced list prices, (3) a table carries the same numbers as each chart, and (4) it never says buy, keep or sell. Every other copy
rule stands (BANNED_COPY, and no pull rates, EV or the word "invest" anywhere in a guide).

The first is `will-30th-celebration-etb-triple`: every Scarlet & Violet and Mega Evolution ETB's cheapest US store price on 19 Dec
2026 as a multiple of its US$49.99 shelf price, against its age. The nine ETBs 1.4 to 2.6 years old sit between 1.8x and 2.83x
(median 2.4x), none at 3x; the four at 3x or more are 2.9 to 3.5 years old. Applied to the 30th Celebration at about 2.26 years, that
is about US$120 by December 2028 (range US$90 to US$141), against US$98.95 today. The numbers are fixed in the module (`COHORT`,
`ETB_WEEKS`, `ANCHORS`) as a dated record; the live block shows today's prices. The charts are plain server-drawn SVG (no script).
Offered in every region, indexed in the US only (`indexRegions`), where its numbers are. Revisit the numbers about every three months.

## 2026-12-21: Web push on the MSRP and pre-order pages (a two-week trial)

Bill, 21 Dec: a no-account "notify me" button with browser push, only here, calm and opt-in. This site stores nothing: `WebPushButton`
(`lib/web-push.ts`) asks the browser for permission only on a click, registers `/sw.js` and posts the subscription to RiftCompare's shared
service (`/api/sister-push`, TCGEmpire DECISIONS.md 2026-12-21), which keeps it and sends from a GitHub Actions job twice a day. The
sender reads `/push-feed.json` (`pushFeedData`: near-retail US products and open US pre-order sets; force-dynamic, held by the CDN,
purged by each import). Topics `msrp` (on `/us/in-stock-at-msrp`) and `preorders` (on US pre-order pages); no Premium-hidden thing is
pushed. The button draws only when `NEXT_PUBLIC_VAPID_PUBLIC_KEY` is set, the browser supports push and before 18 Jan 2027; the same button
turns it off. Counting: `push_optin` / `push_optout` {topic}; notification links carry `utm_source=push&utm_campaign=push-msrp|push-preorders`,
so the existing SiteAnalytics page views and `campaign_buy` events count the visits and buy clicks. Privacy page updated.

## 2026-12-21: Technical SEO audit: no link, sitemap URL or hreflang to a 404

Bill, 21 Dec: a technical SEO audit with safe fixes. A local production build was crawled from today's data: every sitemap URL (1,852)
and every internal link on those pages (11,703). Canonicals, robots, query strings, pagination, lastmod, server-rendered h1/prices and
the Product markup were clean. The faults were all links to pages that 404:

- **Sets with nothing priced.** A set page 404s when no product of it has a price here (owner, 2026-11-30), but `setCounts`
  (`lib/data.ts`), `setCountsGrouped` and `setIndexedMarkets` (`lib/hub-data.ts`) and the sitemap's set list counted a set as listed
  with products and no price. So 13 sitemap URLs were 404s, other copies' hreflang named them, and the header's Sets menu, the sets
  page, the releases page, guide set chips and prev/next set links linked 166 such set URLs (`/au/sets/cosmic-eclipse` from every AU page).
  All four now drop a set with no priced product: the rule the page itself uses, so the lists, the sitemap and the page cannot disagree.
- **TCGplayer tiles.** "Goes with this" (gw1) and the guide "Open the set" box link each tile's name to `/<region>/p/<slug>`; a tile is
  a TCGplayer (US) product that a region's stores often don't list, and that page is a 404 there. The name links only where the product
  has a page in the region (`listedSlugs`, one scoped read of at most four slugs); otherwise it is plain text. The TCGplayer button is
  unchanged.
- **US-only sections.** The region switcher follows a link to a one-segment section in every region; `/missed-the-drawing` and
  `/in-stock-at-msrp` exist only in the US, so their other copies are nofollow now (`US_ONLY_SECTIONS`, `components/RegionSwitcher.tsx`).

Not changed, on purpose: no title, URL or template change during the core-update freeze (to 25 Dec). The region home and
`/compare-pokemon-card-prices` share one title in every region; that and the other findings are in the audit report
(`/mnt/project-files/seo/dex-technical-audit-2026-12-21/`).
## 2026-12-21: Launch fortnight: a launch alert and launch board on the pre-order page (owner)

Owner, 21 Dec: "Yes let's do that" (launch fortnight: Flowing Fists on 6 Feb, with Rift Legacy, Gundam GD07, MTG Nauctis and Lorcana
Inkdark). The pre-order page (`/[region]/preorders/[set]`) gets `LaunchAlert`: pick the Elite Trainer Box or the Booster Box and leave
an email on RiftCompare's shared alert service (site key `dex`). The watched item is `launch:<code>:<etb|box>` (`lib/launch.ts`),
which `/alert-feed.json` publishes ONLY from the street date for 45 days (cheapest price among stores with stock, per region), so a
pre-order can never fire it. In the US, where `lib/rrp.ts` holds TPCi's MSRP, the alert is a price alert at that MSRP ("in stock at or
under MSRP"); elsewhere it is a first-in-stock watch and the form says no MSRP is published there. Never an invented MSRP. Inside the
same window `LaunchBoard` shows each product's stores in stock, sold out, the cheapest and its gap to MSRP; marketplaces are never
counted as stores. Counting: the shared alert service's own signup counts, event `launch_alert_submit`. `tests/launch.test.ts`.

## 2026-12-21: Losing A/B arms cut early (owner, 2026-12-20)

Owner, 20 Dec: "if they're significantly underperforming, we need to cut them early ... the one that fucked everything up is not
the answer." Under the cut rule (a variant 20%+ under the control on paid or buy clicks at p < 0.01, TCGEmpire experiments.ts
`harmOf`), two tests end now and everyone gets the control: wt1, the winter look (buy clicks per visitor 48% lower pooled, 64% on
Dex, a second page 37% lower) and tt1, the "or TCGplayer $…" tile line (buy clicks 49% lower, paid 38% lower; Dex and MTG only).
Their `end` in `lib/xp.ts` is 2026-12-21T02:00Z; past it no boot draws an arm.

## 2026-12-18: Address-bar search (OpenSearch)

Bill asked how to get people to check us instead of Google. `/opensearch.xml` (lib/opensearch.ts, one static file) and a
`<link rel="search">` in the root layout let Chrome, Edge and Firefox add the site as a search engine (type the address,
press Tab, search). The template is the page the site's own search box opens, tagged `utm_source=browser-search` so these
searches are counted (Vercel query params). No suggestions endpoint: it would be a function per keystroke.


## 2026-12-21: Amazon card-care picks switched off (owner: get rid of what performs badly, it "repels people")

The accessory picks (strip above the price table, quick-view row, the older card under the rows) drew about 0 recorded clicks
in the 6-20 Dec non-row ads read, while every pick took space beside the prices. `AMAZON_PICKS_ON = false` in
`lib/amazon-accessories.ts` turns every one off through `showsAccessories`; `accessoryEligible` keeps the old market rule and
the render tests skip while it is off. Set it true to restore. Amazon rows in the price table are unchanged.

## 2026-12-21: the top banner ad is gone, and phones see the products sooner

Owner, 21 Dec: a visitor opened the site on a phone and saw "a search bar and 21 things I could either click or toggle" before any
product, which "made me not want to delve further"; then "The top banner ad … adds nothing … we probably should just get rid of it
completely". The compact top ad strip of 2026-12-10 is switched off for good (`PHONE_TOP_ON = false`, the same switch pattern as the
other ad switches; set it back only with the owner). It is not moved anywhere else: phones keep the price rows' paid links and the
quick views. Where the home hero had extra rows on phones (the season line, Penny's "Try" chips, the market flags, the rating line and
the sister-sites row), they now show from md (768px) up only, so a phone shows the title, the search, one row of ways in and then the
products. The header keeps the market switcher and the search.

## 2026-12-22: Visit signals: steps to a buy click, real page speed, searches that find nothing (owner: "collect more data and keep improving")

We counted buy clicks and page views but not where a visit stops, and robots that only load a page hid it. One visit in three now
sends (`lib/visit-signals.ts`, `components/VisitSignals.tsx`, the same files on DexCompare, MTG Compare, TCG Prices, OP Compare and
RiftCompare): `visit_step` {k: "<phone|desk>:<landing page>:<step>", w: 3}, each step once a visit (`act` is the first real tap, key,
scroll or mouse move, so rates are out of people), and `page_speed` {lcp, inp, cls}, bucketed, once a visit for the page it landed on.
Searches that find nothing reach Vercel on every one of the five, through `missWords`, which sends nothing when the words hold an
email address or a long number. No id, no URL, nothing kept past the tab, no visible change. RiftCompare reads them once a day into
the Monday report's "What the data says, what we change" list. Never add a step or page class without keeping every key under 100
(Vercel answers 100 groups a query; `tests/visit-signals.test.ts`).

## 2026-12-22 — Statically prerendered pages never answer HTTP 500 on refresh; regional copies name their country

Bill: a full SEO and AEO audit, shipped now; page visitors are the first priority.

- **HTTP 500 on refresh.** `ensureLiveData()` read the live manifest with `fetch(..., { cache: "no-store" })`. When a sitemap or
  another statically prerendered route regenerated, Next threw "Page changed from static to dynamic at runtime": the first request
  (Bingbot on the sitemaps) got a 500. It now uses node's own http client, which Next does not patch
  (`tests/live-data-static.test.ts`).
- **One title for four to seven copies.** Guides, tools and hubs offered in several regions shared one `<title>` and one meta
  description. Outside the US they now name the country (`lib/regional-copy.ts`, `tests/regional-copy.test.ts`); the US copies, the
  visible headings and the URLs are unchanged.

## 2026-12-22: No "View deal at <store>" button in the quick view; test k1 ended

Bill, 22 Dec, with a screenshot of Dex's Chaos Rising quick view: "we should get rid of the 'view deal at' on all the quickview opens as
that takes up too much space and diverts away from ebay / tcgplayer price rows. Same for all the other sites mtgcompare included".

- The cheapest-price box is text again: price, store, shipping and the total. The large button and the "Also on TCGplayer / eBay"
  buttons under it (test k1's "go" and "duo" arms) are deleted, not switched off. The live eBay listings and every price row stay.
- k1 ended on his decision, not by a rule: on 21 Dec "go" led on buy clicks (53% vs 38% of visits, p about 0.008, not yet a call) and
  "duo" was flat on paid clicks (16% vs 19%). The reader (RiftCompare `lib/earnings/experiments.ts`) prints it as ended by the owner.
  Watch buy clicks per quick view in the weekly read. `tests/quickview-no-hero-button.test.ts`.

## 2026-12-21: The median on the delivered basis under "Price + shipping"

Reddit feedback (owner's reddit-feedback.md, item 3: "show the median alongside the low on the same cost basis"; MTG Compare the same
day). Under "Price + shipping" (the default) the best-price card's store headline is a delivered total, but its "X% below the median"
badge and its "Median in-stock price" line were item prices. In that ranking both now use the median DELIVERED total of the in-stock
stores whose shipping is measured (`medianDelivered`, lib/shipping-rank.ts; 3 or more, else no figure), worded "median delivered
price … with measured shipping". Stores with unknown shipping are left out, never counted as free. Under "Price" nothing changes; MSRP
stays compared with the item price; the deals page and JSON-LD keep the item median. `tests/median-delivered.test.ts`.

Seen and left for the owner: under "Price + shipping" TCGplayer is compared by its item price (`pickBestPrice`, 2026-12-02), so it
can wear "Best price" against a store's known delivered total while its own shipping is unknown. The Reddit feedback asks that unknown
shipping stay out of cheapest-delivered claims; changing it moves the badge off a paid row, so it is the owner's call.

## The eBay strips and in-feed eBay tiles are off (2026-12-22)

Bill, 22 Dec: "focus on maximising new users and retention - so people might find ads annoying so we want to eliminate [them]". The
page-level eBay strip (`EbayStrip`: browse, set, type, product, deals, packs, releases, stores, guides, 404) and the eBay tile dropped
between products in long grids (`EbayFeedTile`) are off by one switch, `EBAY_STRIPS_ON` in `lib/ebay-ads.ts`. The 20 Dec placement read
found no tagged order from eBay strips and in-content blocks in 14 days. Paid rows in price tables, the quick view and the sold-out
box are the comparison and stay. The boxes around a strip are `empty:hidden`, so no gap is left. Watch: pages per phone visit and buy
clickers per phone visitor, two weeks before against two weeks after.

## 2026-12-22: Pages that hold still, lighter pictures, more life

Owner: "surely opus 5.6 can further help improve other areas of the website", then "easier to use and more inviting and more
dynamic", with page visitors as the first goal. An audit of Rift, Dex, MTG, TCG Prices and OP (Playwright in Actions, phone at 4x
CPU slowdown and desktop, axe) set the list. The page body and the pages drawn in the browser keep their height while they load, so
the footer no longer jumps. The share button says "Share" from the first paint (its "get a deal" label test ended: the longer label
pushed the price table down on phones; the deal itself stays for everyone). Discord and Telegram buttons, the vote buttons and small
dots and arrows meet contrast and tap sizes. New on the region home: "What changed this week" (`HomeChanged`, after the guides):
price drops and restocks, the same rows and data as /price-moves and /back-in-stock, hidden in a week with fewer than three. No ad,
no new claim.

## 2026-12-22: The eBay row refuses a price under 60% of the cheapest store

A US$200 "Destined Rivals Booster Box" led a page where the cheapest of 62 stores asked US$359.99. The floor was 40% of the cheapest
store price. It is now 60% when three or more stores have the product in stock (`EBAY_FLOOR_OF_LOWEST_FIRM`, `lib/ebay-offer-row.ts`),
and still 40% with one or two, where a single dear store is a weak reference. The next listing up takes the row; with none, the row is
an eBay search. The strip and the quick view use the same floor. On the 22 Dec data: 28 of 1,886 rows with three or more stores change:
half boxes sold as boxes, cases at half price, "sale" listings, and some real UK bargains on Japanese boxes, which is the accepted
cost: a false price at the top of the table hurts more than a missed one. Owner brief, 21 Dec: "Fix incorrect prices".

## Every visitor is counted again: the 1-in-3 page view sample is gone (2026-12-22)

Bill, 22 Dec: "the biggest issue is dexcompare and mtg visitors dropped sharply within the past couple days … diagnose and fix
immediately and deploy urgently".

- **Our own counting made a real fall look bigger.** (Corrected the same day; this first said it was most of the fall. Phone visitors
  from Western countries, a figure that was never sampled, more than halved between 17 and 19 Dec.) From the release of 19 Dec 00:39 UTC page views were kept for 1 visitor in 3 (PR 655, to
  save on Web Analytics): the dashboard's Visitors read 991 on 18 Dec, then 251, 190 and 226. `stripQuery`
  (`components/SiteAnalytics.tsx`) sends every person's page views again; scripted browsers are still left out. For 19 to 22 Dec
  multiply Visitors and Page Views by 3. The saving was put at US$0.6 a day and was about US$0.05: page views are about 2,600 a day
  here, custom events 12,000 to 25,000, at the same price each. To spend less, cut custom events, never people.
  `tests/page-views-complete.test.ts`.
- **What really fell: the visitors ChatGPT sends**, from 160 to 220 a day (`ai_referral`, 14 to 17 Dec) to about 50, from about
  22:00 UTC on 17 Dec. It fell in the same hour on every site of ours, three of them with no release and no firewall change that week
  (ScentCompare, BrickCompare, WargameCompare), so the change is ChatGPT's. Its fetcher still reads this site freely (5,100 requests in
  24 hours on 21 to 22 Dec, none stopped), 16 pages open normally for it, for Google, for Bing and on an iPhone, and OpenAI has
  announced nothing that explains it. Watch `ai_referral` visitors.
- **Vercel's Bot Protection stays on "log", not "challenge"** (TCGEmpire DECISIONS.md, same day). In ten hours of challenge on 21 Dec it
  stopped no phone visitor's page here, but it did stop Meta's AI helper, link previews, site icons and 422 of our own server-side
  `go_click` events.

## 2026-12-22: The release-age alarm reads Vercel's new status name

- DexCompare's freshness check went red on every run from 21 Dec 15:42 UTC ("live build is 41 hours old") while the site had been
  released five times since. PikaCompare's Vercel project was attached to this repository on 20 Dec, and with two projects Vercel names
  the commit status after the project ("Vercel – dexcompare" instead of "Vercel"), so `scripts/last-build.sh` stopped at the last release
  under the old name. It now reads either name and never the other project's. `tests/last-build.test.ts`.

## 2026-12-22: An AI assistant that opens a buy link lands on our product page

Owner: "we need ai agents to come to our websites first before going directly to the merchant". In the 24 hours to 02:00 UTC on 22 Dec
ChatGPT's page reader opened 721 of this site's `/go` buy links. Each one handed it the shop's page, and a reader that ends on the shop's page names
and links the shop, not us.

- `lib/ai-reader.ts` names the READERS: they fetch a page to write an answer or build an index (ChatGPT-User, OAI-SearchBot, GPTBot,
  Claude-User, PerplexityBot…). `/go` sends one to the product page in that link's market. A browser an assistant drives for one person
  (Google-Agent, Claude-Agent, ChatGPT's own, which looks like Chrome) is not a reader and goes to the shop exactly as before.
- **The redirect picks by visitor, and the owner chose that** (his card, 22 Dec: "Yes, send AI readers to our page", which said the
  link picks by visitor type, that some call this cloaking, and that it holds even when the assistant's user asked for the store).
  The page itself is the same for everyone, with every store, price and link on it. `/go` is disallowed in robots.txt and noindex, so
  no search result changes. A person's click is unchanged. To undo it, delete the `isAiReader` line in `app/go/route.ts`.
- MTG Compare links straight to its stores and is left as the comparison. Read about 5 January: ChatGPT visitors for each page it
  opened (before: DexCompare 2.9%, MTG Compare 2.9%, TCG Prices 3.7%). `tests/ai-reader.test.ts`.

## 2026-12-22: Held back from Google is not held back from everyone

The EU, New Zealand and Singapore product pages have carried `noindex` since 8 November to spare Google seven near-identical copies of
each product (INDEXED_DETAIL_REGIONS). `robots: noindex` names every engine, though, so ChatGPT's own index, Bing (which Copilot reads),
Brave and Perplexity were told to leave those pages out as well. From 14 to 17 Dec none of the 51 visitors ChatGPT sent to these three
regions landed on a product page, against 164 of 440 (37%) in the four regions that are open; from 18 to 21 Dec it was 7 of 35. A sign,
not proof.

- A page with enough listings to compare in its own region (1,148 today: 759 EU, 254 NZ, 135 SG) now says `robots: index, follow` and
  `googlebot: noindex, follow` (`pageMeta` with `noindex: "google"`, `lib/seo.ts`). Google reads the same answer as before.
- A thin page (`productNoindex`: under three listings) is still `noindex` for every engine, in every region.
- Not changed: the sitemap, hreflang, titles, Google's rule, the guide and tool pages, and what people see.
- To undo it, pass plain `noindex` in `p/[slug]/page.tsx`. `tests/index-tiers.test.ts`.

## 2026-12-22: The first line under a heading is the answer

Free ChatGPT answers from its own index, which keeps a page's address, its whole title and about 200 characters from the heading on,
and opens no page at all in most of those answers (RESONEO and Peec's studies, December 2026). On our pre-order, set, restock,
collection and price-move pages those 200 characters were chatter or chips ("every store is picking its own opening price"). ChatGPT
opened 593 set pages, 161 back-in-stock pages, 102 pre-order pages and 97 collection pages here in one day.

- `lib/answer-lines.ts` writes the sentence, `components/AnswerLine.tsx` draws it straight after the h1: what is cheapest, the price,
  the store or how many stores have it, the day, then "DexCompare checked 295 US stores". Our name is in it because these pages' titles
  do not carry it, and an answer can only credit a name it was given. The product and type pages' own lines now name the site too.
- Every number is one the page already shows. TCGplayer is "on TCGplayer", never a store; eBay and Amazon are never in it; a page with
  nothing open says so. What stood there before was cut or moved under it, so no page got longer to read.
- Not changed: titles, headings and links (the core-update freeze ends 25 Dec). Not done: a "biggest deal" line on `/deals`, which
  would put the likeliest wrong listing first. `tests/answer-lines.test.ts`. Read with the entry above, about 5 January.

## 2026-12-22: Two buyer guides, and one store's cases left out of the case guide

Bill: "two each for today". Both are in the shape that gets read (one thing against another, or a question a buyer asks).

- `flowing-fists-vs-delta-reign` compares the next set with the one that is out. Its wording follows the release date, so it stops
  talking about pre-orders on 6 February 2027 without an edit.
- `pokemon-case-vs-booster-boxes` says what a case holds (6 boxes, 10 ETBs, 25 bundles) and does the sum with today's prices.
- **Primepull TCG's cases are left out of that sum** (`CASE_STORES_LEFT_OUT` in `src/content/guides/data.ts`). It lists every case 14%
  to 49% under the next cheapest seller, and its 64 products sit at a median of 71% of the US market. The guide would have said "the
  case is cheaper" on that one store's word. Its rows on the product pages are unchanged until the store is checked. (Same day: the store was blocked everywhere, next entry, and the list went.)

## 2026-12-22: Primepull TCG removed and blocked

Owner, on the decision card: "Remove and block it". It takes only Zelle, Chime, Revolut, Apple Pay, Wise, bank transfer or crypto, with payment instructions sent after the order; it names no address or
owner; it has a US$350 minimum order our rows never showed; and it sat at a median 70% of the other US stores on the 59 products we
could compare. No buyer complaint was found, so no page calls it a scam: it is simply absent.

- Out of `src/data/stores.json` and into `BLOCKED_STORES`, so no import, probe or older data file can show a row of it.
- Its store page redirects to `/us/stores` through `lib/retired-stores.ts` (URL freeze). It must never be probed back in.
- `CASE_STORES_LEFT_OUT` in the case guide is gone: the block covers it.

## 2026-12-22: The clean look: one ink, no glow, a menu you can read (Bill: "very clean websites … less like AI slop")

Bill, 22 Dec: "i want these websites to look less like AI slop and more like state of the art with no bugs", "visitor friendly first",
"apple and google's selling point is that they are clean and easy to understand. We want to be the same". The rules, on DexCompare, MTG
Compare, TCG Prices and RiftCompare:

- The styles are one block at the end of `globals.css` (`clean-look:start … end`). To undo it, delete the block.
- Headlines are one ink; labels are words, not small spaced capitals. No glows, rings, dot grids or colour washes behind a page, and no
  card lifts under the pointer. The brand colour is for what you can press.
- The phone menu is one list of groups; tap one to open it (the group of the page you are on is open). It was about 60 links in a row.
- A phone's first screen on a product: photo beside the name, then the best price with one button ("before shipping" said beside it), the
  price alert, then "I own this". A table row is name, price and stock with its button on the right.
- Fixed on the way: a long shop name ran off the best-price button ("Go to store" now, the shop named beside the price); `header {}` put
  a line under every page's title.
- Nothing changed in the URLs, titles, headings, prices, ranking, ads or structured data, nor in the palette (test th1 runs to 2 Jan).
- The approved slogan "Every price. One look." opens the home page's sentence.

## 2026-12-22: A shop that posts nothing is not the cheapest shop

`/us/in-stock-at-msrp` named Columbus Card Shop cheapest on five products and Larry's Game Store on one. Columbus's own banner says its
store is "not currently accepting orders", Larry's says "We are not shipping any orders", and both leave the cart button working, so
their feeds look normal. Ten US and Canadian shops were like this, cheapest on about 40 products.

- `lib/page-stock-check.ts` now reads those sentences on the product pages the import already opens, and the shop's rows are written as
  sold out until the words go. It wants a whole sentence about the shop's orders: "pickup available", one item's "local pick-up only",
  "we do not ship to PO boxes" and "not shipping until 2 January" change nothing.
- Some shops say it only on their shipping policy. A shop whose cart quoted no delivery in the last weekly check
  (`shipping-rates.json`) has that page opened once per import (`demoteShopsThatPostNothing`), and only its own words count.
- **A silent cart is not proof.** Asked again by hand, 40-odd shops' carts offered no delivery, and PVP Shoppe, Raptor Games and Ultima
  Supply were among them: all three ship. Never drop a shop on that alone.
- Tried on one real page of each of 848 shops before merging: the new rules refused the ten and no shop that posts.
  `tests/page-stock-check.test.ts`.

## 2026-12-22: Past low prices nobody could have paid came out of the price history

The Delta Reign booster box page said "30 days: +67% dearer" and "low $89.99" on a box that had fallen from $176 to $150. Table TCG had
titled an Elite Trainer Box "Delta Reign Elite Booster Box" on four days of November, so its $89.99 was recorded as the box's low. The
shops refused earlier today (the two entries above) had set the recorded low too, so taking them out would have read as a price rise
on every product they led.

- `classify` refuses "Elite Booster Box". It is the only title like it in two months of daily records.
- One-off, run as a workflow in the imports' own queue: each day since 15 October was read again from that day's last committed
  `offers.json`. Where the recorded low was a refused shop's row, the day now holds the next cheapest row, or "nothing in stock" when
  there was none. The same for a shop's row whose title today's rules read as another product AND whose price was under 70% of the
  day's middle shop price. 2,435 product-days on 165 products. Those shops also came off the days' store counts, or the charts would
  have shown a dozen shops leaving in one day.
- A day changes only if it still says exactly what the correction was worked out from, so running it twice changes nothing.
- **A low that is only odd stays.** TCGplayer's $110 Pitch Black box on 4 December was a real listing: we record prices, we do not
  smooth them.
- When another shop is refused later, its old lows stay in the history until this is done again for it.

## 2026-12-22: The phone's first buy button showed half a store name

Live pass on a 390px phone: the button in the first-screen price block (`#best-phone`) read "o Galactic Toys & Collectib", cut at
both ends with no arrow. `truncate` sat on the button, but a button is a centred flex row, so nothing was shortened: the words
overflowed left and right. The words now truncate in their own span and the arrow always shows. Any button that can hold a
store name does the same: the ellipsis belongs on a span inside the button, never on the button.

## 2026-12-22: No dead ends

In one day (to 04:00 UTC) AI assistants opened 269 pages here that were 404s, and search engines' crawlers 147. Nearly all were our own
addresses: a product no shop in that country lists today (1,773 addresses), one since renamed, merged or dropped by the import (270), a
shop's page under another country (1,827), a set or type with nothing in it, a list page past its end. The country switcher made many of
them by keeping the whole path, so people landed on them too. An assistant that opens a dead page answers from another site.

- `lib/nearest-page.ts` picks the nearest page here that has prices: the product's set, else its type, else every sealed product. The
  product, set, type, UPC, guide and list pages redirect there.
- An address the catalogue does not know is read by the rules that read a shop's title, which refuse rather than guess:
  `/us/p/151-elite-trainer-box` goes to Scarlet & Violet 151's box. Over that day's 2,065 dead product addresses it found a page for all
  but a handful. Words that name nothing, and another game's product, are still a 404.
- **A 307, never a 301**, except a shop's page (a shop belongs to one country for good): a shop may list the product here again tomorrow,
  and a browser keeps a 301.
- The switcher sends a shop's page to the other country's list of shops, a US-only page to the other country's home, and page 7 of a
  list to page 1.
- Unchanged: a pre-order page with no price here is still a 404 (2026-11-26), and nothing here is a new link or a new page, so the
  sitemap, titles and hreflang are as they were. `tests/nearest-page.test.ts`.

## 2026-12-22: The Hot 100 opens on its chart on a phone

The owner asked why the sites peaked in November and what would take them higher. The best week for real visitors (16-22 November) was
carried by three ranked lists posted on Reddit. Nine in ten of those visitors were on phones; MTG Compare's Hot 100 took 4,717 of them
and this site's 899. On a phone the page opened on three product cards about 110 px wide, whose prices ran out of their boxes, then an
email form, then the method; the first line of the chart they had come for was some 1,200 px down, its name cut after two lines and
"Buy" pushed against the price.

- On a phone (below `sm`) the heading and one sentence (`movesAnswer`, the week's biggest rise and fall, how many stores were checked)
  are followed by the chart. The first line sits about 400 px down.
- "Shop the top risers" is for wider screens only, where three cards fit. The method moved to the foot, word for word.
- The email and Discord box (2026-11-20) comes after the tenth line (`HOT_FIRST`): asked after ten lines read, not before one. This
  replaces its place under the three cards.
- One row for rises and drops (`ChartRow`): on a phone the place stands over the photo, so the name keeps the full width and may take
  four lines; the move comes before the stock line; Buy is under the price.
- Nothing Google reads changed: same address, title, headings, links and structured data.

Read at the next Hot 100 post (from 4 January): pages per phone visit from Reddit, visits with a buy click (2 of 2,596 on 19-20 Nov) and
`weekly_signup` with placement `hot-100`. If sign-ups per visitor fall by a fifth, the box goes back up to the third line, not above the
chart. `tests/hot100.test.ts`.

## 2026-12-22: Quick view on phones shows shop rows first; a four-figure eBay price fits its tile; the saving line is a whole sentence

The AI judges' review of the flagship sites (22 Dec) confirmed three faults in screenshots. (1) On a phone the quick view's
first screen ended at the heading "Every store's price": the small eBay and TCGplayer strip sat above the rows and the two
fixed buttons at the foot (price alert, see full page) took the rest, so no shop row or button was in view. Below `sm` the
strip now follows the rows (CSS `order`, the markup is unchanged, the paid eBay and TCGplayer rows still lead the table) and
the two fixed buttons are slimmer. From `sm` up nothing moves. (2) The strip's `w-24` tile was narrower than a four-figure price
("US$2,350.00"), which ran into the next tile: the tile is `w-28` and the price is 13px and never wraps. (3) The desktop price
box said "up to $210 — you save $X by buying at the cheapest", a sentence with no start; it now reads "Other stores charge up to
$210: you save $X by buying at the cheapest". The blank space in that box is the reserved height of the stacked tops (so the box
never jumps when eBay's price arrives) and was left as it is on purpose.

## 2026-12-22: d1, the Price Duel card, cut early (owner's 20 Dec cut rule)

New visitors were even (1,079 off, 1,037 on), but buy clicks fell from 351 to 240 (-32%, p < 0.0001) and paid clicks from 149 to
108, and coming back was no better (87 vs 75). d1 ends 22 Dec 05:00 UTC in `lib/xp.ts`, so everyone sees today's pages without the
card from the next release. The card code stays behind `<XpShow id="d1" arm="on">`, which no one draws now; `/daily` is unchanged.

## 2026-12-22: The shops that post nothing are shared with TCG Prices

`data/public/closed-shops.json` (`nextClosedShops`, `src/lib/page-stock-check.ts`, written by `scripts/import.ts`): the shops the import
refuses because they take no orders online or post none, each with the time its own pages last said so. TCG Prices reads it with our
prices and writes those shops as sold out for every game: Columbus Card Shop, Game Realm and Larry's Game Store were still its cheapest
shop on Lorcana, One Piece, Digimon and Weiss Schwarz products after our Pokémon rows were right. A shop stays listed for three days
after it last said so, because one run may fail to open it. MTG Compare publishes the same file.

## 2026-12-22: Listings filed as the wrong product

The owner's visitors come for the cheapest price, so a wrong cheapest is the worst thing a page can show. All 62,398 shop titles in the
day's data were read again by hand-checked rules; 410 are now filed elsewhere or refused, and each of the 410 was read. Refused means the
shop's row leaves the page; nothing was loosened. Every rule has a real shop title in `tests/sealed-title.test.ts`.

- **Other languages, however a shop writes them:** a code after the last bar or at the end ("| DE", "(DEU)", "S-CH"), a list of codes,
  the set's name in French or German ("Étincelles Déferlantes", "Evolutions à Paldea", "Paradoxrift"), "[RUSSIAN]", "*FRANCIAS*".
  "[POR]" is Perfect Order's own code, not Portuguese.
- **Not sealed, or faulty:** "Dinged Corner", "Rip in Wrapping", "ohne Folie", "senza pellicola", "nedostatky".
- **Not one of the product:** a build and battle display, "(10packs)" on a pack, "Booster Box/Case", "3-Card Booster Pack" (a promo
  pack), a graded card named after its box, a sleeve ("fundas").
- **A set's blister that names neither its size nor its card** is no product: a C$7 one-pack blister stood as the cheapest price of a
  3-pack blister that 68 shops sell from C$24.99.
- **Kept apart:** Mega Lucario Z ex and Mega Lucario ex; the First Partner Illustration Collection's box and its single pack, by series
  (a title with no series is no product); a sleeved booster and a loose one; Pokémon GO's Special Collection by team.
- A title that names several sets is a choice of products, not one.

Pages keep their addresses: `planMoves` moves a product to its new key when most of its listings go there, and anything left behind
redirects to the nearest page.

## 2026-12-22: A listing's option is read like a title before it is a price

A shop sells several things under one title and tells them apart in the option. The import took the cheapest option that was in stock,
so a Japanese booster box page led with €39.90 at a shop whose €39.90 option is "15 Boosters (origine Pokémon Center sans quotas)".
`src/lib/listing-options.ts` (`optionFaults`) now says which options are the product the title names; `priceOf` prices only those. It
replaces `MULTI_VARIANT` and `DAMAGED_VARIANT`, which knew a case and a dented box, in English, and only beside another option.

Refused, by what the shop itself writes: a case, a display, several of it, a set of them or one loose pack; another language ("German /
Normal"); opened, "no shrink", "contents only"; dented, ripped, B-Ware; a deposit; an event's ticket; "In-Store Pick Up"; and every
option of a single card named after its box ("Lightly Played", "English / Good / Normal"). An option that says none of this is the
product, as before ("Default Title", "Sylveon ex Tin", "Riley McKay").

- **Measured** on all 24,016 listings with named options in the day's feeds, old pick against new: 1,060 change. 539 leave, 332 cost
  more, 76 are now sold out in English while another language is not, 106 come in (their product was one option of several), 7 other. Every
  one of the 1,060 was read. On the site: 56 product pages get another cheapest shop price, 18 of them none in stock, and 5 pages lose
  their only listing (four are single cards). The 5,911 in-stock picks that 4 or more shops can be compared on were then held against
  their middle price, and the 71 far from it read as well.
- **A lone option is judged too.** "German / Normal" alone on an English title is the German one; "Sealed Case of 4" alone is a case.
- **Pack counts are what is inside, not how many are sold**: "Boîte de 36 paquets" is the box, "15 boosters" is fifteen packs.
- **Only Shopify's feed names its options.** Other platforms' listings read as one unnamed option, as before.
- A refusal can only take a price away. The import prints how many options it left out, by reason.

`tests/listing-options.test.ts` holds real listings, one per rule; add the shop's own words there before changing a rule.

## 2026-12-22: Bing hears about every product page open to it, and again when one says something new

Copilot, Yahoo and most of DuckDuckGo answer from Bing's index, and IndexNow is how we tell Bing that a page changed. The daily job read
the live sitemap, and the sitemap names only 850 product pages, a cap that is there for Google's crawl (SITEMAP_PRODUCTS, 7 November).
5,253 product pages are open to Bing, so it had never been told of 4,403 of them; it holds 3,195 of our pages of every kind (21 Dec).

- `openProductPages` (`src/lib/indexnow.ts`) adds them from the checkout's own data: every product page with enough listings to compare
  (`productNoindex`), most stores in stock first, EU, NZ and SG included, whose `noindex` names Googlebot only. The sitemap is unchanged.
- **A product goes again when its cheapest price moved 5% or more** since it was sent, not every week. The other pages still go about
  weekly, now 150 a run. `INDEXNOW_REWORDED` makes everything sent before that day due once: the first lines of our pages changed on the
  22nd. Set it to the day after a release that rewords most pages.
- At most 1,000 a run (it was 300), still 100 a request: the first round of 6,250 pages takes a week, then a normal day is a few hundred.
  If Bing Webmaster shows its "batch mode" note again (8 November), lower `INDEXNOW_RUN_MAX`.
- The job still needs no install and fails loudly. `tests/indexnow.test.ts`.

## 2026-12-22: Released the same day, on the owner's yes

The owner asked for one urgent release of everything merged on 22 December ("When all pending tasks are done do an urgent deploys of all
these changes"), rather than waiting for the next scheduled build. This entry is that release; no code changes with it.

## 2026-12-22: One listing, a row for each product its options are

"A listing's option is read like a title before it is a price", above, leaves an option out of the price when it is not the product the
title names. Often it is another product we list: the case beside the box, the loose pack beside both. remicardtrader.ca's Delta Reign
case at C$1,199.95 is the second option of its "Booster Box", so the case's page led with C$1,350.99 at another shop. Ported from MTG
Compare (mtgcompare 606).

`otherProducts` (`src/lib/listing-options.ts`) says which product such an option is, and `rowsFromReads` gives it a row on that page,
without the listing's photo. The row opens the shop at that option, and the price floor and the outlier rules judge it like any other.

- **Only an option that names the product and nothing else.** A box, pack, sleeved pack, bundle, trainer box or case of the title's set;
  of a Japanese title, its Japanese box or pack. Every number it states has to be the product's own ("Caisse de 6 boîtes", "Booster Box
  (36 Packs)", "Paquet de 10 cartes"), and then it must pass every rule of `optionFaults` as that product. "Booster Box + Case",
  Enhanced and half boxes, a display of ten, a case of 60 bundles, 144 sleeved packs and Japanese cases name no product of ours.
- **Measured** on the day's 24,016 listings with named options: 538 more rows from 46 shops, 162 of them in stock, none lost and none
  changed. 138 pages gain a shop that has it in stock; 23 get a new cheapest price and 14 their first. Every wording placed and every
  in-stock wording left out was read, and nine listings were checked at the shops.
- **A sold-out option never starts a page** (`dropUnlistedOptions`). 29 old cases would have had one with nothing on it but a price
  nobody can pay (a 2017 case, at the one shop whose box listing still names it). An option in stock does start one, as a listing does.
- **One listing now holds rows of several products**, all with the same address but for `?variant=`. `planMoves` takes every product a
  listing sells, and a stored row votes for its own (`keyOfOffer`): otherwise a case's page could follow its shops to the box.
- The import's line on options left out also says how many of them were priced as the product they are.

## 2026-12-21: a public changelog

From the owner's Reddit feedback brief ("a feedback system and a public changelog"). `/changelog` (noindex, follow; a new URL,
nothing else moved) lists every visible change, newest first, with who asked when visitors did (`src/lib/changelog.ts`); /feedback's
"You asked, we built it" is the same list filtered to `from`. Add a line with every visible change; never invent one.

## 2026-12-22: Every page fits its window

After the day's release every kind of live page was opened at 13 widths, from a 320px phone to a 1440px computer. The header, the sale
pages, long set names and a few others were 2 to 60 px wider than the window, so the page slid sideways and a price or a button could sit
outside the screen.

- **A bare `grid` or `1fr` is as wide as its longest word.** The sale list was as wide as the email box inside it, and the landing page's
  "best prices" as wide as its longest product name. Lists drawn on a phone say `grid-cols-1`, and a row's word column
  `minmax(0,1fr)`: both shrink.
- **A section's link** ("See all …" with a long set name) may wrap now. It is still 40px tall.
- **The header.** Between 1280 and 1500px its controls needed more than the page column. The header's own column is 90rem wide from 1280px,
  and the search box keeps 15rem from 1400px only.
- **Set tiles** (`.set-tile`) may shrink below their longest word, and the privacy page's long links break.
- The compare page said "38 in stocks"; it says "38 in stock".
- `tests/fits-the-window.test.ts` holds the two causes and the places fixed. No words, links or addresses changed.

## 2026-12-22: The eBay purchase bonus is built, and off until eBay approves it

The owner chose to build it so eBay Partner Network can test it (case 00460170). RiftCompare decides who it is on for
(`src/lib/ebay-bonus.ts` there, the full entry is in its DECISIONS.md): today only eBay's reviewer. Here: the giveaway panel shows the card
when RiftCompare sends it, and `src/lib/ebay-bonus-tag.ts` (the same file as RiftCompare's) adds the entrant's random code to `customid` on
eBay links while they are signed in. Never on Amazon, TCGplayer or a store, and no extra request. When eBay says yes, add the rule to this
site's official rules and privacy page in the same release that turns it on.

## 2026-12-22: The home pages open with a price, a store and a day

We counted which pages ChatGPT opens for its users (Vercel's own request counts, 24 hours to 07:00 UTC, 5,217 on this site). The page
it opened most was `/`, 102 times, then the lists: All sealed in Singapore 52 and the UK 48, the US and Canadian deals pages 53,
Elite Trainer Box cases 29. The first-line change above had not reached any of them: they opened with how many stores we read, and an
assistant's index keeps about 200 characters from the heading on.

- **`/`, `/<region>` and page 1 of `/<region>/sealed`** open with "Cheapest Delta Reign Booster Box in US stores on 22 Dec 2026:
  $149.99 at Black Vault Gaming." (`lib/home-line.ts`, `wantedAnswer`). It is the first of the region's three most wanted in-stock
  booster boxes (the shelf's own ranking) that a store has, never "the cheapest booster box": that is often a listing filed as the
  wrong product. The day is the day that price was read. "in US stores", not "in the US": a TCGplayer seller may ask less, and is no
  store. The owner's "Every price. One look." stays first on a region home. A region where no store has a box (the UAE) keeps its
  old sentence.
- **`/` is one page for the world**, so its server HTML says the US line, and `components/home/HomeLine.tsx` moves it to the
  visitor's region with the product grid, on the same `/api/picks/<region>` request. Two lines are held from 640px up, so nothing
  moves; a phone does not show the hero's line (since 26 Nov).
- **`/<region>/deals` and the sale pages** (Boxing Day, the January sales, Lunar New Year) open with the two deals most people want,
  of two types, each with its price and how far under the store median it is (`topDeals`). Never the widest gap: that is the likeliest
  wrong listing, the reason `/deals` was left out above. A sale page then says when the sale is; what the day is and how the page
  ranks moved under its products, so the top is shorter than it was.
- **Type pages** name the day beside the price instead of at the end of the line.
- Titles, headings, descriptions and links are unchanged (the core-update freeze ends 25 Dec). `tests/answer-lines.test.ts`. Read
  about 5 January with the entries above: `ai-reads.json` (TCGEmpire, branch `ai-reads`) counts the opens a day.
- **Found on the way: at 1280 to 1336px wide every page slid sideways** and the header's cart sat off the screen, since the clean look
  gave the search 15rem from 1280px up: the row then needs 1337px. The 15rem now starts at 1344px.

## 2026-12-22: One product, one page

30th Celebration has about 35 products and had 237 pages, 173 of them with one or two shops. "ex Tin [Greninja ex]", "Tin - Night",
"Greninja ex Collector's Tin" and "Tin Greninja (1 Foil Promo Card, 4 Booster Packs)" were four pages of one tin, each missing the
others' prices, and Google saw four thin pages instead of one full one. A collection, tin, deck or blister is keyed by the words left in
its title, which only works while shops use the same words.

- **A line whose maker prints a list is read by that list** (`lib/product-lines.ts`): 30th Celebration's tins, decks, blisters and
  collections, the Black Bolt & White Flare products sold for both sets at once, the Lumiose City mini tins and the World Championships
  Decks. A title that names one of its products is that product, whatever else it says. One that names none is the line's own page only
  when it says nothing else, so a product we don't know yet still gets a page of its own.
- **Two names of one product elsewhere are a list, never a rule** (`SAME_PRODUCT`): the word that is noise in one place is another
  product in the next ("Special" and "Premium" Charizard ex Collections). Every title of each pair was read and the prices compared.
- **30th Anniversary, "30th Ann." and a bare "30th" are 30th Celebration** (`SAYS_30TH` in `lib/sets.ts`) unless the title names another set
  or the 30th is a date. Some forty shops write only that, so their Elite Trainer Boxes and bundles were on no page of the set.
- **Shops' spelling** ("Geninja", "Spirtzee", "Celebeations"): `lib/title-spelling.ts`, only words that mean nothing else in any language.
- **Refused now:** a box its shop calls damaged ("(schade)", "DAÑADA", "B-Ware", "*Cosmetic Damage*"), 70 listings that counted as new; a French,
  German or Spanish edition that names no language; China's own First Partner boxes (A$28 beside the English collection's A$60); a
  single card of a World Championships Deck; several tins at once ("Mini Tin (10pcs)", "10 ETB").
- **Its own page now:** Costco's and Sam's Club's packs of mini tins (US$250 on the page of a US$45 tin); two decks in one box; and "Mega
  Charizard Tin" naming neither X nor Y, or both: whichever of the two the shop sends. That replaces the October rule that refused an
  "assorted" ex Box or Mega Charizard: each has its line's own page.
- **The bigger page keeps the product.** `planMoves` used to leave the key with the page that already held it, however small. A page with
  no listing left on its own key now takes the key of a smaller one, which ends.
- **A page shows its own photo** (`isBorrowedPhoto`). A TCGplayer photo is kept for good, so the page of one mini tin kept the four-pack's from the
  days both were one page. A photo whose product TCGplayer's row now puts on another page is replaced by the page's own best one: 4 pages.
- `/us/missed-the-drawing` named Target's First Partner Series 2 by the page of listings that say no series, which ends; it names Series 2's own page.
- **An address that ended leads to the page that stays, for good.** `data/public/culled.json` was said to do that and did not: the exporter only
  looked at products still in the database, and the import had already deleted the ended ones. `mergedPages` (`lib/focus.ts`) reads the snapshot it is
  about to replace, by key, name and address, and writes `"p:<slug>:<old id>"`; the page 301s there, now from the newest snapshot instead of
  the build's. An address it cannot place still goes to the nearest page by its words (307).
- **Google's demand for an old address counts for the page it leads to**, so a merge cannot make the low-traction cull drop a page people search
  for. That demand file had been read from dexcompare.app, the address the site left on 17 November, so the cull was working from 9 pages
  instead of 1,007 (TCGEmpire 1222). The harm was small: one product with searches had been taken down.
- **Price alerts follow.** `/alert-feed.json` carries `moved`, old product id to today's; RiftCompare's service reads it.

**Measured** by an import on a full copy of the database, as if every shop still sold what it sold at 04:38 UTC. No import had run yet with
"Listings filed as the wrong product" or the option rules above, so their effect is in these numbers too. Of 110,751 listings 1,017 are
refused. 334 products move to another key, 28 of them over a smaller page. 9,345 products become 7,456, listed pages 1,873 become 1,531,
and 30th Celebration's 237 become 52, 10 of them with one or two shops. Of the 362 listed pages that end, 300 redirect to the page that
has their listings. The cheapest shop price stays on 4,350 region pages, falls on 105 and rises on 51 (each read: the low one was damaged,
foreign or another product), and 123 get their first. A second export wrote the same files.

**How it was checked:** all 77,920 titles in the database were run through the old and the new code and every one whose key changed was read;
then each moved listing far from its new page's middle price was looked at, which found what reading had missed (the Chinese boxes). Do both
again for the next rule. `tests/product-lines.test.ts`, `tests/sealed-title.test.ts`, `tests/focus.test.ts`, `tests/importer.test.ts`.

## 2026-12-22: "In stock at MSRP" shows its products when the link is posted

A Reddit link post shows its title and one picture, and this is the page we post most weeks. Its picture was the site's general card. It is
now `/og/msrp` (`src/lib/og/msrp-card.tsx`): up to four of the day's rows, one of each type (box, ETB, bundle, pack; the newest set's first),
each with its photo, its price and TPCi's MSRP. Only what the page itself lists with a buy button: never a pre-order, a product no store has, or
one without a photo; with nothing at MSRP the page keeps the general card.

- Drawn on its first request and kept by the CDN for a day, like `/og/p`. The page's og:image carries the day its prices were read (`?d=`), so
  a link posted after an import never shows an older day's prices, and it is one picture a day at most.
- `/advertise` had no picture at all: a page's `openGraph` replaces the site's whole one. It names the general card now. We opened 86 pages of
  this site, and no other kind was missing one.
- `tests/msrp-og.test.ts`.

## 2026-12-22: What the eBay row is: every stored title read again (Dex)

The eBay row stands at the top of a product's price list with the cheapest delivered listing, so one wrong title is the first price a visitor
sees. All 14,943 titles stored for the products were placed again by today's rules and the odd ones read: a fan-made pack led the page of
Stellar Crown packs (A$11.10), half a Lost Origin box the page of the box (£389 beside £650), "10 BAGS" an Evolving Skies box (£97).

- **Refused now** (`lib/ebay-rules.ts`): fakes and fan-made packs; one thing out of a box (a pin, a coin, the promos, the booklet, a mini tin's
  card); "(2×)", "10 BAGS", a page of eight bundles to choose from; opened on a stream ("RIP LIVE ONLY"); half a booster box, and its packs with
  no box; three-card packs on the ten-card pack's page; another language's edition in more spellings; China's own 151; on a case page, one
  box in a protector ("with Free Acylic Case", "CASE INCLUDED").
- **Japan's name for a set is the Japanese product** ("Inferno X Booster Pack … (Phantasmal Flames)", "Ninja Spinner M4 (Chaos Rising)"), unless
  the listing says English. A Japanese single-pack page takes one pack: no box, no "10 Booster Packs". A bare "Booster Packs" stays:
  sellers there write it for the one they sell.
- **Japan's own wording is right on a Japanese page.** "Pokemon Card Game Scarlet & Violet High Class Pack …", "Expansion Pack", "Pokemon Card
  151" and "Japanisch" were refused everywhere, so the Japanese pages lost listings for carrying their ordinary name. `refusedListing` takes
  the type the title is read as and refuses them for the other types only. Measured on our shops' 7,111 titles on Japanese pages: 219 were
  refused by the eBay rules, now 76.
- **"Celebrations" is 2021's set, unless the title says the 30th and never the 25th** (`the30ths`, `lib/sealed-title.ts`): "Celebrations Elite
  Trainer Box 30th Anniversary" (£84) stood on 2021's box (£320).
- **Two shop titles** go with it: Singapore's collections page opened with a card storage box (S$15, "Long Card Box 30th Celebration"), and a
  "Mew Ultra Premium Collection Box China". Nothing else among our 62,401 shop titles changes page.

The website applies the refusals to stored rows too (`lib/ebay-read.ts`), so they work from the release; what a title is read as follows at the
next eBay import. 126 stored titles leave or move, each one read; the eBay row changes on 46 pages, 24 of which show our labelled estimate
until a right listing is found. Titles that came close and stay are in `tests/ebay-rules.test.ts`.

## 2026-12-22: English Black Bolt and White Flare never had a booster box

`/us/type/booster-boxes` opened with "The lowest in-stock price … is $133.75 USD for Black Bolt Booster Box", and the set's page gave that box 36
packs, $3.72 a pack and a list price of $161.64. There is no such box. TCGplayer lists a bundle, a pack, the Elite Trainer Boxes and their cases
for both English sets, and its only "Black Bolt Booster Box" is Japan's (SV11B); the sets' announcement named no box either. The 17 listings on
the two pages have titles that say nothing of it; the shops' own pages do: Japan's box (20 packs of 7 cards) at the two cheapest in the US and
Australia and at a French shop, Japan's Deluxe box (four packs) at a Dutch one, and China's Jumbo box at a Finnish one.

- **Both sets are in `NO_BOOSTER_BOX`** (`lib/sets.ts`). They were missing from the hand-written list, though sets like them (".5", or sold as
  Elite Trainer Boxes only) are on it; for a new set `scripts/discover-sets.ts` asks TCGplayer. The title rules then refuse such a listing. One
  that says it is Japanese keeps its page in the Japanese section.
- **The old pages lead to Japan's box** (`japansBox`, `lib/focus.ts`): it is the box people meant, and price alerts follow. Other sets with no
  booster box work the same way where Japan has a set of that name.
- **A box never sold has no list price** (`usMsrpCents`), so the type page's "$161.64 for … Scarlet & Violet sets" now reads the newest set that
  had one, and a guide's table never shows a store's "booster box" of such a set (`linesFor`).
- **The guide answers the question people ask** ("Black Bolt booster box price"): the box is Japan's, its price today, and what English Black Bolt
  comes in. `SetBoxSpec.japan` names the two Japanese sets.
- The two set pages' titles go from "cheapest booster box & ETB" to "cheapest ETB & bundle". Titles are otherwise frozen until 25 December; this
  one named a product that does not exist.
- `tests/sealed-title.test.ts`, `tests/tcgplayer-join.test.ts`, `tests/guides.test.ts`, `tests/packs.test.ts`, `tests/hubs.test.ts`.

## 2026-12-22: The quick view's first screen shows the shops

Owner, 20 Dec: a quick view must show other stores, never only eBay and TCGplayer above a fold. Without the "View deal at" button above the
rows (gone this morning, his ask, and it stays gone) no store had a button on the first screen: the rows began too low. Most buy clicks start in
this panel. The rows moved up; eBay, TCGplayer and Amazon still lead the list.

Buttons in full view when the quick view opens (the Delta Reign Elite Trainer Box, US):

| Screen | Before | Now |
| --- | --- | --- |
| iPhone 13, 390×664 | none | eBay, TCGplayer, Amazon, the cheapest store |
| iPhone SE, 375×553 | none | eBay, TCGplayer, Amazon |
| Pixel 7, 412×839 | eBay | the three and two stores |
| iPad upright, 768×1024 | none whole: each was cut off at the edge | the three and five stores |
| Laptop, 1366×768 | eBay | the three and three stores |

- **eBay's small strip stands under the photo on a computer**, two by two in a column that was empty below the name; it was above the rows. On a
  phone it follows the rows, as since this morning.
- **A phone's rows are the product page's compact ones**, the button beside the price: the quick view had been left out of that change.
- **A tablet gets the phone's order with a computer's rows.** From 640 to 1023px the rows stood beside a 300px photo and were wider than their
  list, so "View deal" was cut off: by 102px on an iPad, wholly at 700px.
- **"Ad" beside the name of every paid row**, on a phone and in the quick view: TCGplayer and Amazon said "affiliate link" on a line of its own
  there, and a shop that pays us had lost its label on phones with the compact rows. A row whose line says more ("US$, ships from the US")
  keeps it. Wide product pages are unchanged.
- **Amazon's row without a price is one line**: it said "Check on Amazon", "Search" and "Check Amazon".
- **A phone's sheet is measured against the visible screen** (`100%`), not `vh`: in Safari `vh` counts the space behind its own bars, so 92vh could
  start above the top of the screen, Close with it.
- **The cheapest-price box is two columns**, the two buttons at the foot share a row, the share button sits under Close, and a phone keeps the
  heading "Every store's price" for screen readers only. The Compare button (half of visitors, test m1) follows the rows below 1024px, where it had
  taken 50px above them; on a computer it stays under the photo.
- `tests/quickview-first-screen.test.ts`.

## 2026-12-22: Three European shops' prices were not in euros

Card Horizon's €79.99 bundle stood at €299 and Card Collective's prices at ten times everyone else's. We ask a Shopify shop for the prices of its
home country (`?country=`), because without it a shop with several currencies answers in the runner's dollars. A shop on Shopify Markets then
answers in that country's money: złoty for Card Horizon (Poland), crowns for Card Collective (Denmark). Magic Traders' country was written "EU",
which is no country, so it answered in US dollars. `/meta.json` says EUR for all three, so the currency guard let them through.

- **`feedCountry` (`lib/stores.ts`)**: a shop of our EU market whose home doesn't pay in euros is asked for Germany's prices, the same shop in the
  currency it charges euro customers. Its own country stays in `stores.json`: the pages show it. Both probe scripts ask the same way. A test holds
  every Shopify shop to a country that pays in its market's currency.
- **`refuseOtherCurrency` (`lib/importer.ts`)**: a read whose in-stock prices are three times the other shops' median or more, on five products and
  on half of those compared, is refused; the shop's last rows stay. The two stood at 3.7 and 9.7 times. The dearest real shop of the two sites is at
  2.1 times, and a few old boxes at a collector's price don't trip it. It runs before the other price checks, whose medians such prices lift.

## 2026-12-22: The last listings on the wrong page

Every listing priced far from its page's others was read (comparing prices over the whole database finds what reading titles misses). 104 listings
move or leave; 16 lowest prices change, each checked. Among them Europe's cheapest "151 Ultra-Premium Collection", €222.50, was its two promo cards
(the box is €749.99), and New Zealand's cheapest Black Bolt box was the four-pack Deluxe one.

- **Several packs sold as one**: "Booster Pack x 5", "10x … Booster Pack", "Pack 5 Sobres", counted with an x or in Spanish.
- **A box on its pack's page**: "High Class Pack VSTAR Universe Box", "Booster Pack Clay Burst Box", "Box 36 booster", French "Boîte de 10 boosters".
- **Another product under the set's name**: Japan's Deluxe packs of Black Bolt and White Flare (35 cards, four to a box), sample and jumbo packs, a
  Japanese film's own packs, an Ultra-Premium Collection's promo cards without it, prices in a shop's loyalty points.
- **One box with a protective case** is a box, not a case of ten.
- **A fault named only in the page's address** (`damagedByHandle`): "…-collection-damaged", "…-booster-box-no-shrink".
- **The Mega Forces Tins** under their Dutch ("3D Mega Forces Tin") and German ("Mega Zeraora ex Tin Box") names join their pages: the barcode is the
  same. So does Celebrations' Ultra-Premium Collection in Spanish.
- `tests/sealed-title.test.ts`, `tests/japanese.test.ts`, `tests/product-lines.test.ts`, `tests/importer.test.ts`.

## 2026-12-22: Closed shops, from one daily list of every shop

- Our own check opens one product page a shop and knows a few wordings. Dragon Egg Games ("We do not offer shipping") says it in another one and was the
  cheapest US store on 9 products here, such as the Lost Thunder Elite Trainer Box at $900 (the next shop asks $1,999.99).
- **RiftCompare now asks every card and wargame shop once a day,** on its home page and shipping policy (1,658 today, 34 closed), and publishes one
  list on the `closed-shops` branch of TCGEmpire. `lib/closed-shops.ts` reads it after the shipping policies and before `verifyCheapestPages`, so
  that pass opens the next cheapest shop's page instead. Same terms: only the shop's own words, 72 hours, and a list that cannot be read closes
  nobody. A shop that posts only single cards is closed here, because we sell sealed product.
- **What it changes:** 110 in-stock rows, the lowest price on 10 products and the only one on one.
- `data/public/closed-shops.json`, which the sister sites read, stays what our own reads found: a listed shop is still asked here.
- "Local Pick-Up and Purchase Only" in a title is pickup only (`lib/pickup-only.ts`): 11 listings of one shop, none the cheapest.
- `tests/page-stock-check.test.ts`, `tests/pickup-only.test.ts`. Undo: the `demoteListedShops` line in `runImport`.

## 2026-12-22: The page check believes only what a page says about its own product, and asks as a local

`verifyCheapestPages` opens the product pages of the cheapest shops, because a feed says "available" for boxes the shop will not post. Its rules read
the whole page as one text. Gameology (Australia, posts nationwide) carries an "in store only" block on every page and hides it, so 224 of its
listings were written as sold out; it would be Australia's cheapest on 105 products. "In store only" also stood in a menu (Goblin Games), a banner
(Gamelandia), another product's card (Mana Market, Nova Games, 1 Collectibles) or the shop's terms (Gootzy Gaming), and "by invitation" in a closed
dialog (Total Cards).

- **`lib/shop-page.ts` reads a page with places**: what the shop hides, what belongs to the site (menu, header, footer, banner), what is about another
  product (the nearest block that links to it) and what is about this one (the block with the title or the order form). A rule about the item reads
  only the last; a rule about the whole shop still reads everything a visitor can see. No new dependency.
- **An item sold out on its own page is written as sold out**: its own order button says so in the shop's language, or the page's product data knows
  no other state. A button that carries every state at once, or is only disabled, proves nothing.
- **Shopify pages are asked for the shop's own country** (`?country=`, `feedCountry`, as the feeds are). Our runner sits in the United States, and a
  shop that doesn't post there answers "Sold out" for everything: 15 shops did. A sold-out sign counts only when the page answers for the country asked.
- **More wordings, each read on the shop's page**: Geekery's "Warehouse - Shipping Only Out of stock", Trove of Collectibles' "Requires 10
  promotional points each", Kollect Korner's "This content is protected", Versus Gamecenter's "Temporariamente Esgotado". "Everything you need to play
  in a Prerelease sealed event" (Spell Roo) is no gate.
- **The cheapest shop of every product is checked first**, 20 products at a time, one request at a time per shop. The last run used up its 25 minutes
  with the shops at the end of the list unread; the same pages should take about 12 now. A shop that answers 429, or refuses three pages running, is left
  alone.
- **$9,999.00 and $99,999.00 are placeholder prices** like $9,999.99.
- **Checked** by running the old and the new rules over every page of both sites' cheapest shops, 21,658 pages: 64 refusals here end, 104 stay and 39
  are new (33 sold out since the last read, 5 behind an account or points, 1 in words). Every shop on the three lists was judged by its own pages.
- `tests/page-stock-check.test.ts`, `tests/importer.test.ts`.

## 2026-12-22: A price import can be started by hand without a release

A fix in how prices are read shows at the next import, and GitHub starts the scheduled ones one to nine hours late. Started by hand, the import was
always a release, so a wrong price stayed up until the schedule got round to it. `dexcompare-sealed-import.yml` now takes `prices_only`: the run a schedule
would have made, started now. Its prices go live the usual way (`publish-live-data.sh`); its data commit carries no `[deploy]`, so nothing builds. Left
unticked, a run by hand is a release as before, and so are the runs the freshness check starts. `tests/vercel-ignore-build.test.ts`.

## 2026-12-22: A product page's first line names the cheapest store, with TCGplayer's lower price beside it

A free ChatGPT answer has a page's title and about 200 characters from its heading on. Read against the day's 1,379 US products with something open:

- **No store was named on 562 of the 1,232 products a US store has:** a TCGplayer seller asks less, so the sentence gave that price alone. It now gives
  both, as MTG Compare's does (one function on both sites): "Cheapest in-stock price for Pokémon Stellar Crown Booster Box in US stores (checked by
  DexCompare 22 Dec 2026): $306.75 at Common Lands ($302 on TCGplayer), 7 of 8 US stores in stock." TCGplayer stays "on TCGplayer", never a store. The 147
  products only TCGplayer has say so.
- **A long name pushed the price out of the 200 characters** on 98 products, because the heading and the sentence both say it. When both don't fit, the
  sentence leaves the name to the heading right above. None is left.
- The pre-order pages read store pre-orders only, so their line says "in US stores" as well.
- `productAnswer` in `lib/answer-lines.ts`. Titles, headings and descriptions are unchanged. `tests/answer-lines.test.ts`.

## 2026-12-22: The tags of a WooCommerce shop's products are read like a Shopify shop's

The most looked-at product, the 30th Celebration Elite Trainer Box in the US, led with $54.99 at Northeast Games & Hobbies when the cheapest of the other
57 shops asked $98.95. Its page has a working "Add to cart" button and no word about posting: the shop says it in a product tag, "In Store". The reader of
Shopify shops has always read tags; the reader of WooCommerce shops (59 on this site and MTG Compare) never did.

- `wooProduct` in `lib/feeds.ts` puts a product's tags with its name and its words, for the pick-up rule and the raffle rule, as on Shopify.
- **"In Store" alone counts at that one shop only** (`COUNTER_TAGS` in `lib/pickup-only.ts`): elsewhere it can mean "in stock". There it marks the counter's
  price list: single packs, a "Magic Fat Pack" at $2.00 and the newest releases at list price. What the shop posts does not carry it.
- "Retrait boutique uniquement" (La règle du jeu, France, 91 products) is "collected in store only" too.
- Read against the shops' listings of the evening: 14 are refused, all at that shop (8 in stock: the 30th Celebration box, its Poster and Knock Out
  Collections, five packs), and none at the other 58.
- `tests/pickup-only.test.ts`. The file is the same on MTG Compare.

## 2026-12-22: The Black Friday and Cyber Monday pages open with a price too

They stay up all year, and ChatGPT opens MTG Compare's 13 times a day. Their first words were a count ("76 deals today, up to 50% off"), so an assistant that keeps about 200 characters had no
price from them. They now open as the deals pages do: the two deals most shoppers want, each with its price, and the day. The two come from the page's own
list, in stock and never a pre-order, at the price and the discount the list shows, so the first line cannot disagree with it. A country with no deal under its
stores' median keeps the count. `HolidaySalePage.tsx`, `topDeals` in `lib/deals.ts`, `tests/black-friday.test.ts`.

## Blank product photos show the site's mark (Bill, 2026-12-22)

The live audit found dead store photos leaving empty tiles. `ImageFallback` (one listener in the layout) retries a failed photo once,
then shows the site's mark at 35% on the same plate. It also catches a photo that failed before the script ran. Nothing moves, and
no store photo is copied or replaced in our data. `tests/image-fallback.test.ts`.

## 2026-12-22: Offers most visitors cannot take, in the shops' own words

The pages of the two cheapest shops of every product were read for what they say about who may buy and how it arrives (7,724 pages here, 6,259 on
MTG Compare). Fifteen listings in stock here were not a box anyone could order and have posted. The wordings are rules now, each with the shop's text in the tests:

- **"Pre orders are limited to Pokemon league attendees only"** (Dice Cup Cafe, UK): its Flowing Fists box at £160 and Elite Trainer Box at £50 led, the next
  shop asking £200 and £75. `lib/invite-only.ts`.
- **"LIVESTREAM ONLY", "(LIVE RIP ONLY)", "(Cassius Marsh Stream Only)"** on the title is a box the shop opens on its stream, never sent sealed (Roboskillz:
  "Product purchases are to be opened during livestream"), and **"(local only)", "… IN STORE PICKUP"** one it does not post: `isTitledNotPosted` in
  `lib/pickup-only.ts`. It reads the title alone, because a description says such things about tournaments and about pick-up in general. The listing still
  names its product; it is only never a price. "Blue Sky Stream" is a Japanese set.
- "(IN STORE, NO SHIP)" (Cellys Sports) and "LOCAL PICK UP/DELIVERY ONLY." (LVLUP Games) in the text a shop's feed gives, the same file.
- "En magasin seulement" beside the price (Remi Card Trader) and "Only available in-store." as a sentence of its own, on the listing's own page:
  `lib/page-stock-check.ts`.
- Left alone, because anyone can buy: "(IN STOCK IN STORE)", "£5 cheaper in store", limits per customer, deposits, a shop that opens packs on its stream unless
  the buyer asks for them sealed.
- Read against every sentence and all 94,077 titles of the day: only these listings change. `tests/pickup-only.test.ts`, `tests/invite-only.test.ts`,
  `tests/page-stock-check.test.ts`. The rules are the same on MTG Compare.

## 2026-12-22: A single pack blister and a checklane blister of one Pokémon are one page

One pack, one promo card, two names: TCGplayer and most US shops say "Single Pack Blister [Slowpoke]", most Canadian and British ones "Checklane Blister -
Slowpoke". Each name had a page, 35 pairs in all, from Vivid Voltage to Flowing Fists (6 February). Pitch Black's had 28 US shops on one page and 8 on the
other, and the cheapest of all, $5.99, stood on the smaller while the bigger said $6.95.

- `signatureTokens` in `lib/sealed-title.ts` files a one-pack blister that names its Pokémon under the "checklane" key. It is a rule and not a list, so the next
  set is right from its first pre-order. TCGplayer lists no pair of the two for any Pokémon, and the two halves of each pair cost the same.
- **With no Pokémon named they stay apart.** A bare "Checklane Blister" may be the premium one (three evolution cards, no coin), so it says less than "Single Pack".
- "Delta Reign Spritzee Blister Pack", with no size, is the same one (`SAME_PRODUCT` in `lib/product-lines.ts`): the three-pack's Pokémon is Seel.
- Read against every shop and eBay title of the day (78,119): 573 change key, every one a one-pack blister. The bigger page of each pair stays and the other
  301s to it at the next price import (`planMoves`).
- The page that stays takes the other's name when only that one says how many packs it holds (`joinedName` in `lib/importer.ts`): the pack count and the price per
  pack are read from the name. Its address does not change. It also takes the other's ASIN when it has none (`carryAsins` in `scripts/amazon-asins.ts`).
- On eBay a one-pack blister of a Pokémon we do not know is still never the set's bare "Checklane Blister" (`matchListing`).
- `tests/sealed-title.test.ts`, `importer`, `ebay-sweep` and `amazon-api`.

## 2026-12-22: The eBay row's listing is one new, unopened unit of the product, at a price that can be true

The peak study read every first eBay row on this site and on MTG Compare. About 100 were wrong: a graded card or a used box under a sealed product's name, a
display or a set of two on one item's page, a "booster box" at half of what 59 shops ask. The eBay row stands first in every price table, so that is the first
price a visitor sees.

- **eBay's own condition counts** (`notNewCondition` in `lib/ebay-rules.ts`): graded, used and opened are refused in every language we read, by the sweep, by
  each product's own search and when a stored row is read. "Ungraded", "Unspecified" and "New without tags" stay: sellers of sealed packs pick them.
- **New refusals by title**, each from a listing that opened a table (`tests/ebay-rules.test.ts`): "Geöffnet!", "Riss beachten", "split seal", "36 Booster Packs
  Same As Booster Box", "| 2 Sets", "5-fach sortiert", "8er Pack" on a tin, twelve packs on a blister, "ETB Promo", "(Lucario + Gardevoir)", a Japanese flag on
  an English product.
- **Special Collection and Premium Collection of one Pokémon** (`SPECIAL_AND_PREMIUM`): with any extra word in the title the classifier dropped "special", so the
  cheaper Special Collection opened the Charizard ex Premium Collection's table in four markets. `wordsAgainst` in `lib/ebay-normalise.ts` puts it back.
- **The price band** (`ebayFloorFor` in `lib/ebay-offer-row.ts`). With three stores in stock and a cheapest of 100 or more, a listing must ask at least 70% of the
  cheapest store or of TCGplayer's market price, whichever is lower (60% before). None may ask more than three times the higher of the two, or ten times a sold-out
  product's last store price. TCGplayer's price is a yardstick here and is never shown by this rule.
- **Stored rows are read again at every eBay run** (`refusedToday` in `lib/ebay-sweep.ts`). A row lives three days, so a new rule left the wrong listing up until its
  feed was next replaced. A row goes when its condition is not new, or when neither matcher takes its title for the product; a product left with none is searched in
  the same run. If the rules refuse more than a fifth of what is stored, nothing is dropped and the log says so.
- Measured on the day's 3,813 first rows: 32 show another listing and 102 become an eBay search, 38 of those on the one-pack blister pages that are about to join
  their checklane page. A few of the rest were right but very dear or very cheap (a UK 151 Booster Bundle at £85.98 against £139.95). 240 of 15,988 stored rows go.

## 2026-12-22: A page left out while its listings are on another product's page leads there

When two names turn out to be one product, one page gets every listing and the other ends, its address kept with the product (`mergedPages` in `lib/focus.ts`). A
page only ends when its last row goes, and a store we could not read that day keeps its old row for up to three days. In between, the page had too few stores to be
listed, so its address led to the list of every blister: 37 products tonight, among them "Destined Rivals Single Pack Blister [Eevee]", 14 of whose 15 stores had
moved to the checklane page. `movedAway` sends such an address to the product its name reads as today, when that one is listed, with the product's id so that its
price alerts follow. A page that is listed is never sent anywhere. All 37 read, all right. `tests/tcgplayer-join.test.ts`.

## 2026-12-22: Small words and misspelt names no longer give a listing a page of its own

A product's key keeps every word of a title that could tell two products apart, so one small or misspelt word made a second page, too few stores for a list, and
its price was missing from the product's page. Read against all 76,990 store titles and 20,000 eBay titles we hold; every title whose key changes was read.

- **"und"** ("Mini-Tin Leon und Charizard", "Englisch NEU und OVP") says nothing. Two right eBay listings had been cleared out for it.
- **"Collector's Tin"** is a tin: every tin is sold under that name by some store ("Hidden Fates - Collector's Tin (Raichu GX)"). The Collector Chest is not.
- **Champion's Path's Pin Collections** are read by the gym (`CHAMPIONS_PATH_PINS` in `lib/product-lines.ts`), whatever the wave, the word "gym" or the promo card
  beside it. A title with several gyms, or none, is no gym's.
- **`SAME_PRODUCT`** gains Shining Fates' two Premium Collections (split over 13 pages, so neither was listed), the Celebrations Collector Chest, and the
  2-pack blister of the three Galarian birds.
- **130 misspellings** (`lib/title-spelling.ts`), each a name that is nothing else in any language our stores write in: "Mega Moonlight Tin" (Moonlit), "Cynthias
  Garchomp", "Ninetails", "Mega Diance". "Lilie" and "Evoli" are names in French and German, so they are not there.
- Left apart on purpose: "Mabosstiff ex Showcase" and "Mabosstiff ex Box" (two products at TCGplayer), the "International" Galarian tins, "Battle Academy" by year.

## 2026-12-23: The search box finds a product by what people call it, and says what is close when nothing is

About two hundred visitors in a month searched and got nothing (`search_zero` events, 23 November to 22 December), though we list most of what they asked for. The
old search wanted every word typed to be in the product's name, type or set. Of 133 such searches 39 now find the product and 44 show the closest ones; the rest
are things we do not list ("Chinese", "graded") or not words. 250 everyday searches were read before and after: the first results are the same or better.

- **The dictionary is one file**, `lib/search-words.ts`: the series before the set ("sword shield vivid voltage"), other names ("30th anniversary", "advent
  calendar", "single pack blister" for a checklane, "spc"), set codes however written ("SV08", "sv8.5"), and words that name no product ("cheap", "factory
  sealed"), left out only when nothing has them. A new name goes there with a test in `tests/search-words.test.ts`. A year is such a word too ("etb 2026"), but a
  product that names another year is never shown as found ("world championship deck 2024" where only the 2025 one is sold).
- **A product found by its series comes after those that say the words themselves**, and a whole word counts for more than the start or the inside of one, so
  "celebrations" opens with that set and "3 pack" not with "30th".
- **Typos**: a missing space ("boosterbox"), the start of a word still being typed, and of the three-letter words only box, etb, tin and upc. A figure is never a
  typo, and a word the catalogue knows is never changed.
- **Nothing has every word**: "No exact match for “…”. The closest:" and up to 24 products (five in the box), a rare word counting for more than a common one, the
  set and kind the visitor named first ("prismatic evolutions booster box", which does not exist, shows that set's bundle and packs). They are never counted as
  found: the event still goes out as `search_zero`.
- **Outside the US**, after a miss the page looks in the US list as well and links to it when a product matches there ("30th Celebration UPC" from Singapore, weeks
  before a store there had it). It never guesses at shipping.
- The privacy page now says that the words of a search that found nothing are counted.

## 2026-12-22: A price without shipping is the best price only when it beats every store's price too

The live check of the clean look found `/us/p/flowing-fists-booster-box` naming TCGplayer's $162.06 "Cheapest pre-order among 14 tracked shops" while a store on the same page asked $159.95. Under "Price + shipping" TCGplayer
(shipping at checkout) was compared by its price with the stores' totals, so it won whenever a store's shipping was larger than the gap. It now also has to be below every open store's own price (`lowestStoreCents` in
`lib/best-price.ts`; the card, the table's badge, the quick view and the buy bar). An eBay listing that states no postage is held to the same rule. The card also printed the cheapest store's measured shipping under TCGplayer's price;
it says "+ shipping, shown at checkout" there. TCGplayer's row stays pinned at the top of the table. `tests/best-price.test.ts`.

## 2026-12-22: The list pages an assistant's index reads every day open with their answer

OpenAI's index reads `/us/compare-pokemon-card-prices`, `/us/cheapest-packs` and the other list pages daily (its own reader, 21 December: up to 58 reads a page). Free ChatGPT answers from its own index, which keeps a page's title and about 200 characters from the heading on. On these pages those characters described the
page ("Every sealed product that holds a fixed number of booster packs, ranked by ..."). Each now opens with what its heading asks, from the figures the page already shows (`lib/answer-lines.ts`):

- `compare-pokemon-card-prices`: the booster box most shoppers want, at the cheapest store that has it (the home pages' own line).
- `cheapest-packs`: the price of one pack today and what buying it that way costs.
- `in-stock-at-msrp`: the most wanted booster box and Elite Trainer Box in stock at MSRP or less, and who has them. Over MSRP is not "at MSRP".
- `japanese`: the Japanese box most shoppers want, at its cheapest store.
- `releases`: the next set, its day and its cheapest pre-orders. `out-of-print`: two older products most stores still have.
- `chase-cards`: the newest set's three dearest cards at TCGplayer's market price, with the day it was read.

A pre-order is never the pack price's answer, because it is not in stock. The sentences that followed are shorter, so no page grew. Titles, headings and
descriptions are unchanged (Google's title freeze runs to 25 December). `/us/chase-cards` now tells only
Googlebot not to list it, like the other pages held back for Google's sake; the other regions repeat its US-dollar cards, so they stay out of every index. `tests/answer-lines.test.ts`. Undo: take `<AnswerLead parts={line} />` off a page.

Reading those first lines found one wrong answer: `/us/cheapest-packs` and `/uk/cheapest-packs` were led by "Tournament Folio 3 Pack" at $2.83 a pack, which is three
Ultra PRO folders for a deck. A folio is an accessory now (`ACCESSORY` in `lib/sealed-title.ts`) and never has a pack count (`lib/packs.ts`). No other product of the
1,501 has the word.

## 2026-12-23: The empty shortlist says what works

The phone bar's "Shortlist" tab and the header's cart open a drawer that is empty for nearly everyone, and it told them to "Tap + Shortlist beside any store's price".
The rows have had no such button since 12 December (`CART_ADD_ON` in `components/cart/CartAddButton.tsx`, the owner's cut). The drawer and /cart now say what helps with
an order of several products, Best Basket, with a button to it in the visitor's own region (`regionPage`), then the deals. Prices saved before 12 December still show and
still check out. If the save button comes back, `tests/shortlist-empty.test.ts` says so and the old words can too.

## 2026-12-23: Search: a long word with one letter wrong is put right beside a word nothing has

From reading everyday searches against the new search of the same day (above). "prismtic evolutions sleeve" stayed as typed, because "sleeve" is a word no
product has and the rule was all or nothing. A word of eight letters or more with one letter wrong is now put right on its own; a shorter one still waits until every
word can be placed ("heroic charge" stays). A search of words that name no product ("in stock", "pre order", "cheap") lists every product, not the ones with a word
that starts like one of them. Every letter typed asks again about the words before it, so the answers are kept: a keystroke costs 3.1 ms where it cost 5.4.
252 everyday searches give the same products as before but one ("stocking stuffer", which now shows the Stacking Tins as the closest). `tests/search-words.test.ts`.

## 2026-12-23: One Sort box over a list, and it says the order the list is in

The browse page had two Sort boxes on a computer: its own ("Recommended") and a second one a row lower that said "Price: low to high". The second bar took every list
to be cheapest first, so that was its default everywhere and picking it did nothing. Only the type pages are: a set's page goes by kind of product and /deals puts the
biggest saving first. Its price filter also covered only the 48 cards on the page, so "Under $50" showed a few of the 593 there are in the US.

- **The browse page's own bar alone sorts and picks the set and the price** (`BrowseGrid.tsx`). A price band works over every product, is in the address
  (`?price=0-50`, `bandKey` in `lib/grid-sort.ts`) and in the phone's Filters sheet. The second bar (`GridControls.tsx`) keeps what the first lacks: era, language where
  there is more than one, and the Premium filters, padlocked as before.
- **Elsewhere the box names the order the list is really in** (`ownSort`): "Price: low to high" only when every price is in order, else "Recommended", on /deals
  "Biggest saving". Picking the price then sorts by it.
- The bar reads its cards again whenever the list changes. Its mark was the first product and the length, so a search that kept both left the old cards filtered.

`tests/grid-sort.test.ts`. The server's HTML keeps the same products in the same order.

## 2026-12-23: the short addresses people and assistants guess lead to the page they mean

Read from Vercel's own request log (22 Dec 00:52 to 23 Dec 00:52 UTC). Of 7,730 not-found answers, 5,354 were scripts taking the site for a Shopify shop and nearly all
the rest robots; dead product and shop addresses fell from about 200 an hour to 1 to 4 with #706. What was left was mostly guesses made for a person: ChatGPT opened
`/us/preorders` and `/uk/preorders` twice in an hour, Claude `/eu/preorders` and `/eu/booster-boxes`, Meta's search `/uk/elite-trainer-boxes`, and each got a 404.
`next.config.js` now sends each to our page in one hop: pre-orders to the release dates, `product`/`products` to `/p/`, `set` to `/sets/`, a kind of product without `/type/`
to its page, `/search` to the product list in the UAE too. A new kind of product in `lib/sealed-title.ts` needs its slug in that rule; `tests/short-addresses.test.ts` fails
until it has it, and also when a rule catches a page we serve.

The country menu on one week's price chart (`/au/charts/2026-12-20`) led to a 404 in a market where too few prices moved to draw that week: it opens that market's list of
charts now (`regionSwitchHref`, `tests/shell.test.ts`).

## 2026-12-23: The quick view follows a product to its new page

A product card is drawn once and tapped later: in a tab left open, or on a page the CDN still holds. When its page has joined another product's in between
(`lib/focus.ts` mergedPages), the product page redirects, but `/api/quick` answered 404 and the panel had no prices. On 22 December a visitor of MTG Compare with an older tab open got five empty panels in a row; the code is the same here. The route now answers with the product the page joined, by the product page's own rule (`mergedTarget`). A product that
was culled, or that nothing lists here, still gets the 404 and the panel's link to the full page.

## 2026-12-23: One Filters button, and every filter covers every product

On a phone the product list had two filter buttons, "Filters" and under it "More filters". The second stood on a row of its own above the first product and worked on
the 48 products of the page alone. On the first page those are all one era and all English, so all it opened was three padlocked Premium buttons, while the 125
Japanese products of the US list were on later pages.

- **The browse page has one bar** (`components/BrowseGrid.tsx`). Era, language, the Premium floors and saved views moved into the phone's Filters sheet; from md they are a
  row under the search bar. The products start about 60px sooner on a phone. The set, type and deals pages keep their bar (`GridControls.tsx`), which holds their whole list.
- **Each filter covers every product of the region**, as the price has since yesterday. Era and language are in the address (`?era=scarlet-violet&lang=ja`), so a view can
  be shared. The Premium floor is not: it counts for members only. Japan's "MEGA" and our "Mega Evolution" are one era there.
- **The padlocks stay in sight** (owner, 2026-12-03): "With Premium" at the end of the sheet, one tap away as before, and in the row on a computer.
- **A member's saved views still open.** The ones kept by the old second bar bring back their era, language and floor (`openView`, `lib/browse-filters.ts`).
- Rules and tests: `lib/browse-filters.ts`, `tests/browse-filters.test.ts`. A new filter on this page goes in this one bar.

## 2026-12-23: Boxing Day sales take over from Christmas Eve

The owner, 23 Dec: "We need to start re theming the site for boxing day", "I don't think any of the Christmas theme is going to
convert to any money as none will be buying at this time", "We want to leverage as much boxing day promotions as possible".

- **The sale calendar (`lib/offer-calendar.ts`, the same file on every site):** `boxingDay` now runs 24 to 26 December in the
  visitor's own time (Amazon AU and many AU and UK shops open their Boxing Day sale on Christmas Eve), labelled "Boxing Day
  sales"; 27 to 31 December is "Boxing Week" (`afterChristmas`). The bar under the header (`OFFER_BAR_PHASES`) now shows on
  Boxing Day, through Boxing Week and in the January sales' first week (`newYear`, 1 to 7 January), still without the paid button.
  On a site with a Boxing Day page the bar links it on Boxing Day too (`hrefs.boxingDay`).
- **The Christmas look ends on 23 December** (`lib/season.ts`): the hat, the red and green line and the gift card go on Christmas
  Eve, three days early. No palette, snow or new decoration replaces them: the winter look test (wt1, 21 Dec) lost buy clicks.
- Copy says only what is true: Boxing Day sales, our own prices today, TCGplayer's standing offer. No invented discount.
- Undo: `if (d >= 24 && d <= 26)` back to `d === 26`, `OFFER_BAR_PHASES` back to the three sale days, the Christmas window back to
  26 December. Pinned by `tests/offer-calendar.test.ts` and the season tests.

## 2026-12-23: The best-price box says one price from the start, and has no hole in it

Every product page on a computer opens with the best-price box (`BestPriceCard.tsx`, drawn from `lg` up; phones have `#best-phone`,
which was never affected). Two faults, measured at 1366px on seven pages of a local build:

- **An empty band of 22 to 60px under the button** on six of the seven. Both rankings' tops ("Price", "Price + shipping") were stacked
  in one place and the unpicked one was only `invisible`, so the taller one's height stayed.
- **The first price and shop a visitor read changed about half a second after the page loaded.** The server drew "Price", the browser
  switched to the default, "Price + shipping": $59.98 at ChaseCard TCG became $60.99 at Gamelandia.

Now the unpicked top is `hidden` and the server draws the default: `useShipMode("total")` takes what the server should say. The price
table keeps `"price"` on the server (`tests/mobile-fixes.test.ts`); it sits below the first screen. After the change all seven pages
have no band, the same price and shop before and after, and no layout shift. Someone who has picked "Price" sees the box change once
(shift 0.006 to 0.010, well under the 0.1 that counts as good).

- **Every top has the same lines** (label, price, per pack, shipping, shop and time), so eBay's listing can take the place of a shop's
  without moving the page. Under "Price + shipping" eBay's top speaks in delivered figures only: the cheapest shop delivered, per pack
  with shipping, the saving against the median delivered price.
- "Prices exclude shipping" is now "before shipping" beside the price itself; as a longer label it pushed the button onto its own row.
- A reader without scripts (a search engine, an AI assistant) now finds the delivered price as the box's headline. The answer line above
  it, "Best buy" and the table still give the item price.
- Pinned by two tests in `tests/ebay-offer-row.test.ts`. The same change is in MTG Compare.

## 2026-12-23: Two ranked guides, "best … to buy right now", redone from the prices at every read

The owner, 23 Dec: "the more new strategies we adopt and the more things we fix … we can bounce back … extensive research, A/B
testing, and learning from others as well". ChatGPT's links have moved to "best of" lists: 66% of them in the first ten days of
November 2026 against 38% a year before, and it favours pages with the year in the title (iPullRank, 416 prompts a day:
ppc.land/best-of-lists-climb-to-65-of-ai-black-friday-toy-links-ipullrank-finds). We had "cheapest" pages and no "best" one.

`/<region>/guides/best-pokemon-booster-boxes-to-buy` (every region but the UAE) and `…/best-pokemon-elite-trainer-boxes-to-buy` (US,
UK, Canada, Europe; Australia has its own, New Zealand and Singapore have too few). Rules: `content/guides/ranked.ts`, words:
`ranked-kit.tsx`, pinned by `tests/ranked-guides.test.ts`.

- **"Best" is a rule a reader can check:** price per pack today, among released boxes that 5 or more of the country's stores have in
  stock (3 where fewer than eight boxes reach that). A tie goes to the one more stores have. No opinion, no paid place.
- **Then a pick for each reason to buy one:** a big chase card (the dearest card's TCGplayer price, never a chance of it), an older
  series, a set with no booster box, Pokémon Center's version, the next set on pre-order, one well under its typical price. A pick comes
  from the table's top ten, or stands apart when it is not in the ranking at all; "under its typical price" once picked a C$2,236 box.
- **One wrong price can't win:** a box whose lowest price is more than a third below what the middle store asks is left out of the page
  (`SOUND`; real lowest prices were 67% to 97% of it in seven countries on 23 Dec). A store is named only when the listings we read explain the price;
  where TCGplayer is lowest, its price is named as its own with the cheapest store's beside it.
- **The month in the title and "Updated" come from the prices' own date, never the clock,** and never go in the address. This is the one
  exception to "`published` and `updated` are set by hand" (`ranked: true`, `guidePageTitle`). The sitemap gives these two the day of
  the import; every other guide still has no lastmod.
- **The answer is the first line under the h1** (`bestAnswer`, `lib/answer-lines.ts`): the box, its price and store, the two after it.
- **Europe, New Zealand and Singapore are held back from Google alone** (`noindex: "google"`), as product pages there are since 22 Dec:
  each country's list is its own, so other engines and assistants may show it.
- Linked from the booster box and Elite Trainer Box lists, two older guides, product pages and the home shelf (the newest guides).
- **Read about 21 January 2027:** each page against our best "cheapest box" guide over 28 days (figures in the data loop log). Under it,
  no more of them. Undo: take the two entries out of `index.ts`, `modules.ts` and `photos.ts`, and redirect the addresses to
  `cheapest-pokemon-booster-box` and `whats-in-a-pokemon-elite-trainer-box`.

## 2026-12-23: a guide ends soon after its last word: six near guides, the rest as a folded list

Every guide page ended with "More guides", which drew all the others as picture cards: 60 of them, one under the other on a phone. The
"Cheapest Pokémon Booster Box" page was 38,900 px long and its own text stopped at 9,800: over 30 phone screens of cards before the footer,
and 646 KB of HTML. Nobody had chosen that; the list grew with every guide.

- **Six guides near to this one** (`nearGuides`, `src/content/guides/index.ts`), as the home page's tiles: a swipe row on phones, three
  across on a computer. A shared set counts twice as much as a shared kind of product; two guides about no set in particular go together;
  the newest first where nothing else decides.
- **`dated: true`** on a guide about one moment (Black Friday, Christmas, a piece of news): it is never offered as the next thing to read.
  It stays in the list below and in the guides index.
- **Every other guide is a line in a folded list** ("Every other guide", one tap). The links are all still in the page, so a search engine
  or an assistant finds each guide from every other as before (`tests/more-guides.test.ts` counts them).
- The same page is now 13,000 px long on a phone and 423 KB. Undo: draw `guidesFor(r.region)` as `GuideCard`s again in the guide page.

## 2026-12-23: the guides index on a phone is one row a guide; a "best" pick says when it was cheaper

- **Index.** Sixty guides as full cards made it 37 phone screens long, two guides to a screen. On a phone each is one row now: its kind, its
  title and its photo at 96 pixels (`.gc-list` in globals.css). 14 screens, five to a screen. Computers and tablets are unchanged, and so are
  the swipe cards at the end of a guide. MTG Compare has the same rows.
- **Ranked guides.** A pick whose price today is 10% or more over its own 30-day typical price says so ("It has been cheaper lately: its
  30-day typical price here is £59.99"). The ranking is of today's prices, and a buyer in no hurry should know. MTG Compare's had it first.
  Its other rule, a price far under the middle store's counts when a second seller asks about the same, is not needed here: on 23 December
  no Pokémon box left out for its price had such a second seller in any country.
- **Lists of one kind.** The "In stock only" switch touched the row of buttons above it. It has its own space now, on MTG Compare too.

## 2026-12-23: Every file a link picture opens is named in next.config.js

On 22 and 23 December Rift Compare's links to its posts, sets and lists showed no picture for 15 hours: a release had not packed the
typeface with the functions that draw them, and each answered with an error. Next packs a file with a function by itself only when it can
follow the read in that function's own code. Our pictures open their typeface in shared code (`lib/og-card.tsx`), so it is down to how a
build happens to be divided. A trial build of today's main packed no typeface with `/[region]/deals/opengraph-image`, while the live site
still answered with a picture.

- `outputFileTracingIncludes` now names the typefaces for `/og/**` and every `opengraph-image`, and the photos of `/og/upc` and
  `/og/preorders/*`. A trial build holds them for all eleven pictures.
- `tests/picture-files.test.ts` follows each picture's code and fails when it opens a file that is not named there.

## 2026-12-23: a set's pre-order page is a price list, and after release it is the launch board

What a link post, a search or an assistant sends to `/<region>/preorders/<set>` comes for prices. The page drew every product's whole table
one after another, under a sign-up box, four tiles, an alert button and a release card, with a second table of the same prices above them:
41 phone screens for Flowing Fists' 16 products, the first price list on the third. After release the tables went, and the launch board that
replaced them hid its prices on a phone.

- **One list** (`components/SetPriceList.tsx`), right under the answer line: a row a product, with its photo, its name without the set's,
  its cheapest store and price before shipping, a pack's price against MSRP, and how many stores have it. The same page is 9 phone screens.
- **A tap opens every store's price in place:** the same table as before, eBay, TCGplayer and Amazon first, then the stores in order. The
  tables are in the page's HTML from the server, so find-in-page, search engines and assistants read every price without a tap. An opened
  product's row stays under the header while its stores scroll by; closed from there, the page goes back to the row (`RowSummary.tsx`).
- **The marketplaces are one line each on a phone,** the button beside the words (`PreorderMarketplaces`): with their buttons on rows of
  their own, no store was on the screen an opened product starts with, against the owner's rule of 20 December for the quick views.
- **The order is what can be bought, then what no store has** (in the UK that is 3 of Flowing Fists' 14). The sign-up boxes come after the
  first four products and the one-product alert after the list, never above the prices.
- **After release the same list is the launch board:** in stock instead of on pre-order. The launch alert is offered only while what it
  promises is not already on the list (`launchAlertMet`: both the Elite Trainer Box and the booster box at MSRP or less).
- **At the same price the store with the lower measured postage is named** (`cheaperDeliveryFirst`), on every page that names a cheapest
  store, as the opened table ranks them.
- An automatic page's release card had a "Set size" with nothing under it: the line shows only when the size is known.
- No "pre-order at <store>" button on a row: the owner had such buttons taken out of the quick views, and an opened row has every store's.
- `tests/set-price-list.test.ts`. MTG Compare's page is the same. Undo: revert this change; no address, title or structured data changed.

## 2026-12-23: "In stock at MSRP" and "Price moves" open with their products

Reddit posts (weekly from 28 December) and notifications lead to these two pages, mostly on phones, and both opened with text about themselves.

- **`/us/in-stock-at-msrp`:** the first product is on the first phone screen, not a screen below it. On top stay the answer line and one line
  with the count; the groups are one row that scrolls sideways on a phone; what "near retail" means is in the section about MSRP.
- **A store's whole name fits its button on a phone** ("Buy at Black Vault Gaming", not "Buy at Black Va…"): the link beside it is only
  "Compare" there, "Compare 120 stores" for a screen reader and on a computer.
- **The notification button follows the first group.** It draws itself once the page has loaded, so above the list it moved every price down
  under a reader's thumb. Its opt-ins are read on 4 January: count from this release on apart.
- The lists said "Closest to MSRP first" while the furthest under it came first: now "Cheapest against MSRP first".
- **`/<region>/price-moves`:** the week's falls first (what a shopper can act on, and where the weekly price-drop posts lead, `#down`), then the
  rises, then how a move is counted. A week with only rises opens with those. MTG Compare's page is the same.
- Titles, headings and addresses are unchanged. `tests/near-retail.test.ts`, `tests/stock.test.ts`.

## 2026-12-23: Link pictures with a photo are JPEGs, light enough for WhatsApp

WhatsApp asks for link pictures "under 600KB in size" and says a link may otherwise be "not previewed"
(https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews/). On 23 December 9 of 50 products' pictures were
heavier (676 KB the heaviest); the giveaway's was 533 KB and the UPC page's 475.

- **Why they were heavy:** `next/og` writes PNG and nothing else, and a photo makes a heavy PNG. Asking the photo server for a smaller photo
  does not help (measured): the weight is in the drawing.
- **Now** every drawing with a photo goes out as a JPEG of quality 88 (`lib/og/jpeg.ts`, the same file as Rift Compare's; `jpeg-js` is all
  JavaScript, so there is no binary for the build to pack): products, the giveaway, Hot 100, MSRP, the UPC page and the pre-order pages.
  Twenty-six of them, the nine heaviest among them, drawn on GitHub's runner with the real photos and looked at one by one, weigh 101 to
  225 KB. Pictures of words only (the home pages, the deals, a product whose photo is missing) stay PNG, about 135 KB at most.
- **A photo that cannot be drawn** no longer costs the link its picture: the product's card without a photo goes out for a minute, as it does
  when the photo server does not answer. The giveaway's the same.
- **A pre-order page's picture says "store prices" once the set is out.** Delta Reign's still said "pre-order prices" seven weeks after its
  release.
- **The prices-by-country guide's link shows a real booster box.** It was the one guide left with a cover of words only (owner, 18 December:
  a real product photo on every guide); `tests/guide-photos.test.ts` now covers it.
- `tests/og-jpeg.test.ts`. Undo: revert this change. No address, title or text on a page changed.

## 2026-12-23: A pre-order page's link shows the set's products, for every set, by itself

A shared link shows its picture before anybody reads a word of the page. `/og/preorders/<set>` drew the products from files committed by
hand, and only Delta Reign had any: a link to Flowing Fists (out 6 February) showed its name and date beside an empty half. The pages have
come by themselves since 2 November (`blankGuide`), so every set after it would have been the same.

- **Now the picture takes up to four of the set's products from the day's data, in TCGplayer's photos** (`lib/preorder-og.ts`): the booster
  box in front, the Elite Trainer Box, the bundle, and a pack or the Build & Battle Box. A set without those shows what the most stores
  sell. Never a shop's photo: Flowing Fists' booster pack has one, a blank white pack with the set's name on it.
- **The white around a product is cut off first** (`lib/og/trim.ts`): some of TCGplayer's photos are tight and some padded to a square, and
  drawn as they come the products would stand there at different sizes.
- **A photo that does not come** leaves its place to the next product's. With none at all the words go out alone, for a minute. A browser
  no longer keeps the picture for a year: next/og's own header had been sent beside ours.
- **The drawing takes a third of the time** (1.0 s, was 3.1 with the new photos): a blurred shadow costs half a second each to draw. Three
  plain steps look the same at the size a link is shown.
- Delta Reign's four committed files are gone. Nothing else used them, and the same four products' photos take their place.
- Both sets' pictures drawn with the real photos and looked at: 217 and 213 KB. `tests/preorder-og.test.ts`. MTG Compare gets the same.
  Undo: revert this change. No address, title or text on a page changed.

## 2026-12-23: A page's shop photo follows its shop, and a refused price leaves TCGplayer's photo

A page keeps the first photo it gets until TCGplayer has one. Shops open a pre-order with a stand-in, and put the real picture up when the
maker shows the product: the page never noticed. On 23 December the 215 products that show a shop's photo were gone through: seven of
Flowing Fists (its booster pack, sleeved pack, both blisters and three cases, all on pre-order) showed a blank white pack or box with the
set's name on it, the Mega Lucario Z ex Premium Collection showed the box of another Mega Lucario, and four photos no longer loaded.

- **When the shop whose photo it is shows another one of this product now, and no shop shows the old one, the page takes the new one**
  (`nextPhoto`, `photoOwner` in `lib/importer.ts`; full runs only). On the day's data 22 of the 215 change. Each was looked at
  beside the photo it replaces: the seven stand-ins become the real product, the Mega Lucario its own box, and none got worse. The largest
  photo of any shop, looked at the same way, would have put one shop's banner and a tin of another kind on pages that were right.
- **A shop that stops listing a product leaves its photo**, which is fine while it loads. Those (15 a run) are asked for with a HEAD, and only
  one the server says is gone makes way for the best on offer.
- **A TCGplayer ask that is refused as a placeholder keeps its photo** (`dropPlaceholderAsks`): the price is refused, not the product. The
  booster pack and the sleeved pack get TCGplayer's own photo. With it goes the product's number, by which TCG Prices reads our shop prices:
  its page of that pack showed TCGplayer alone, at US$14.70, while 18 shops had it in stock here.
- Not covered: three pages show only a set's logo. Two shops show that today, and the third no longer lists the product.
- `tests/importer.test.ts`, `tests/tcgplayer.test.ts`. MTG Compare gets the same. Undo: revert this change. No address, title or text on a
  page changed, and no price.

## 2026-12-23: the import's log says which prices the type floors keep off the pages

`floorCents` (`sealed-title.ts`) is one guess per KIND of product, and `priceOf` drops any price under it without a word. On MTG Compare the
guess had gone wrong unseen: Marvel's scene boxes sell at US$20 under a floor of US$25, so their pages showed US$25 as the lowest price. Here,
read against TCGplayer's market prices the same day, no product with a page sells under its floor, but single blisters in Canada come close
(C$6.95 against C$6.85). `floorReport` now prints every such listing (`StoreRead.underFloor`): a line per product with three or more in stock,
and the listings themselves in a folded group. It changes no price; read it before moving a floor.

## 2026-12-24: a premium checklane blister that names no Pokémon is its own product, and an unnamed single pack blister joins the checklane page

Reverses one line of 2026-12-22 ("With no Pokémon named they stay apart"). A checklane blister holds one pack and a promo card; a PREMIUM one two or
three promo cards. Named premium blisters sell in the US at a median of $16.55 against $8.99 (Pitch Black), $13 against $7.28 (Chaos Rising) and $19
against $8 (Delta Reign). With no Pokémon in the title both were filed under one key, so "Pitch Black Premium Checklane Blister" opened at US$6.00, the price of
a plain one.

- **`checklane-premium`** (`signatureTokens`, `sealed-title.ts`): the title says premium, or two or three promos. One that names its Pokémon keeps its key: no
  Pokémon is on both kinds.
- **"Single Pack Blister" with no Pokémon is `checklane`** now that the premium ones have left: seven sets had two pages for one product, at the same price.
- "Three-Booster Blister (Single Pack)" is one blister of three packs, not a one-pack blister.
- eBay: a listing that says premium never lands on the plain page, also when we list no premium one (`matchListing`).
- **An emptied page no longer takes a key fewer than a third of its listings went to** (`planMoves`): Twilight Masquerade's one-pack page would have become
  the premium one for one listing in six. It ends, and its address redirects to the checklane page.
- Three Amazon links found while both kinds shared a page (Phantasmal Flames AU and CA, Obsidian Flames CA) are cleared, so the next import searches again.
- Checked on 77,991 shop and eBay titles, old code against new: 243 change, all read. The cheapest prices of every blister page were compared too.
- `tests/sealed-title.test.ts`, `tests/ebay-sweep.test.ts`. No address is lost: joined pages 301, a renamed page keeps its own. Undo: revert this change.

## 2026-12-24: two products that sell for less than their kind have a price floor of their own

The first use of the list of 23 December (`floorReport`). Read whole for the import of that evening, it names two kinds of listing in stock at a real price
that were kept off the pages:

- **The Deck Crafter's Collection.** A collection must reach US$8 to be believed, and this one sells for less: 25 listings at US$5.00 to US$7.99 and CA$6.94
  to CA$10.49, TCGplayer's own US$6.40 among them. Its two pages opened at US$8.00 and US$8.37 (CA$11.22 and CA$10.99) with 37 and 59 US shops.
- **Blisters of one pack** (the checklane ones). A blister must reach US$5, so four US shops at US$4.99 and eleven Canadian ones at CA$5.94 to CA$6.75 were left
  out, and the pages of the five newest sets opened at CA$6.90 to CA$6.99.

`floorCents` takes the product's name or key and gives these US$4 and US$3.50 (`OWN_FLOORS`, `sealed-title.ts`; a booster pack's floor is US$2.50). A premium
blister, with two or three promo cards, keeps US$5. The importer, the deals lists, the alert feed and the near-MSRP list all ask it so: MTG Compare's first change
of a floor moved only the importer, and its deals lists dropped 15 real deals. eBay keeps the type's floor (`typeFloor`).

- The rest of that list, 157 listings in stock, is rightly out: stickers, sleeves, play mats, empty boxes, accessories and single packs filed under a box.
- "Deck Crafter's Collection (Meowth)" without its "ex", and the one shop that files it under Pitch Black, join the pages it has (`SAME_PRODUCT`), and "Bister" is
  a blister (`title-spelling.ts`): under the floor they had no page, and above it they would open three more.
- `tests/sealed-title.test.ts`, `tests/importer.test.ts`, `tests/deals.test.ts`, `tests/alert-feed.test.ts`. No address, title or text changed. Undo: revert this change.

## 2026-12-25: shops that renamed their collections, and pre-orders refused for how they say when

Sixty-two shops that read empty, or had lost half their listings, were asked again (`probe-stores-eu.yml`), and every in-stock listing the import leaves out at
the 897 Shopify shops was listed with its reason (32,000 kept, about 970 left out). Most of those are rightly out: single cards, sleeves, other languages, "In-Store Only".

- **A renamed Shopify collection answers with an empty list, not an error.** The import looks for a shop's new collections only when every one we know is empty, so
  a shop that renamed some of them lost those products quietly. Six shops have their collections of today in `stores.json`: Sky Fox Games (Canada, 185 sealed products in stock
  against 148 shown), OTK Cards (Slovenia, about 46 against 20), and a few listings each at Kofuku, Nordic Legends, L.A. Mood and Just Card Stuff.
- When it does look (`discoverCollections`), an empty or deleted collection no longer uses up one of the four places: shops leave old ones in their sitemap. At most eight are
  asked, and a shop that turns us away is left after four, as before.
- **"Will not be shipped early" and "will not be shipped out … until" the release day are pre-orders, not counter sales** (Mystical Spark TCG, Canada, 24 listings; Pro
  Hobbies, Australia, 6), nor is "ready to collect only once you have received a notification" (Cherry, Australia), nor "sold by lottery in Japan" (GD Games, Australia).
  "Will not be shipped out." alone stays refused. The product page check (`page-stock-check.ts`) knows "early" too, or it would have written them sold out. These four are the rules' only loosenings, each held to its words by a real text and a counter-example.
- Fourteen shops gave no product list at all (Zatu, Pokéstadium, Goblin Gaming, Blake's Toise and others). They stay listed: their rows go unknown after 72 hours by
  themselves, and some were read two days ago. Nothing was asked twice of a shop that refused.
- `tests/discover-collections.test.ts`, `tests/pickup-only.test.ts`, `tests/invite-only.test.ts`. No address, title or text changed. Undo: revert this change.

## 2026-12-25: a partner store's dated sale takes the season bar's place in its own market

Owner: "Cardboard Hero ... 20% off on both stores ... advertise on our site ... we need like a time period on it as well." `lib/store-offers.ts` holds the
offers (empty until the store's own terms and dates are read), `StoreOfferBar` draws the running one on that market's pages in place of the Boxing Day bar,
so no second line is stacked. Both ends are checked in the browser, so it leaves on time with no build. Links carry our referral and an Ad label
(placement `store-offer-bar`). It never changes a price, a rank, an alert or a feed (`tests/store-offers.test.ts`).

Later the same day, the terms from its email and two banners: 25 and 26 December, online at both shops, off at checkout with no code,
items already on sale excluded. Entered in `lib/store-offers.ts`; it ends by itself at midnight Atlantic time on the 26th. Each shop's own
banner shows on that shop's page only (`StoreOfferBanner.tsx`), while the offer runs; the bar across the Canadian pages stays one line of text.

## 2026-12-25: One product's prices no longer load every price

Bill, 25 Dec: "when I click the pricing, it takes ages to load". A day of Vercel's request log showed that most real openings of the price
pop-up are worked out by a server, not answered from the CDN (Dex 70%, MTG 97%: a long tail of products, six edge regions with a copy each, and
every release empties them all). The first of them on each server instance, and again after each new price snapshot, read and parsed all of
`offers.json` (95,000 rows, 38 MB) to show one product, and held up every other visitor of that instance meanwhile.
`lib/public-data/sorted-file.ts` now finds one product's rows (and one eBay feed's) by a binary search on the file, which the export has always
written sorted, one row per line; a store's rows by a pass over the bytes. A file in any other shape, or a query over every row, loads it whole
as before, and `tests/sorted-file.test.ts` holds both ways to the same rows. The engine also narrows `productId_store`, and a downloaded
snapshot is unpacked off the main thread, with 3 s at most (20 before) for GitHub to name the newest one.
First pop-up on a fresh local server: 1.17 s before, 0.26 s after. So keep reads in pages and routes keyed by product; a new read over every offer brings the wait back.

## 2026-12-25: m1, the quick view's "Compare with another product" button, cut early (owner's 20 Dec cut rule)

Read from the stored A/B counts on 25 Dec (Dex + MTG pooled): buy clicks per quick view 43.3% without the button vs 38.9% with it
(-10%, p 0.049), paid clicks -15%, and on MTG alone buy -21% (p 0.001) with visitors split evenly (195 vs 196). The button pulled
people away from the prices. m1 ends 25 Dec 05:00 UTC in `lib/xp.ts`, so everyone gets "off" from the next release.

## 2026-12-25: One lost script file blanked the page for Google

Google's live test of a DexCompare product page (Search Console, 25 Dec) came out as an empty `<body>`: 2 of 48 files did not load, React threw
error 423 and wiped the page the server had sent. A second test was fine, so it comes and goes. Repeated on a local build: any one of 28 of the page's
33 script files, failing after the loader has started, left a blank page (25) or "Something went wrong" (3). `lib/keep-page.ts` is an inline script, first in
`<head>`: when a `/_next/` script fails it keeps the page as sent and puts it back if it is wiped (`app/error.tsx` draws the kept page too). After it, all 33 can fail and the page stays.
It treats every browser alike and costs nothing while nothing fails. Whether this is why Google dropped DexCompare pages is not proven: MTG Compare had the
same weakness and kept its pages. Read again: the 120 most-visited pages, 23 Dec (Dex 16 of 45) and 25 Dec (9 of 45).

## 2026-12-25: A bold Boxing Day deals block, with its own TCGplayer row

Bill, 25 Dec: "boxing day deals need to be more fancy and more ads for the websites to maximise our earning potential - we dont want to
miss it". From Christmas Eve in the first time zone to New Year's Eve (`lib/boxing-push.ts`, read from the offer calendar), the home page
carries `BoxingDayDeals` under the hero: one solid red band with today's real numbers (deals 10%+ under the store median, the biggest gap,
the cheapest of the four shown), the four best deals, and a TCGplayer tile row under its own placements (`boxing-tcg`, `boxing-ebay`),
shown at every width even though the other inline banners stay off. The Boxing Day page leads with the same band and row. No pop-up,
overlay, countdown or "was" price (his 20-22 Dec removals stand). The CSS is one block, `boxing-deals:start … end`; delete it and the two
mounts to undo. Read the boxing-* placements on 27 Dec and 2 Jan.

## 2026-12-25: The home page opens on one full screen again, with scroll motion and one light for every page

Bill, 25 Dec: "I like the old hero was better, where it's just one massive screen, and it filled up the entire screen. And I want more scroll
animations"; the home page, "all the other pages as well, and the theme"; Premium, the giveaway and ads must be there. This reverses the short,
words-only hero of 2026-11-13 ("get rid of the products on the hero") and the no-glow part of the 22 Dec clean look.

- `Hero.tsx`: `min-height` is the screen less the header. The words and the search, the five most popular products as a hand of lit cards
  (`HeroHand.tsx`, each a link with its cheapest price; `SoftHeroHand.tsx` moves the landing page's to the visitor's region on the grid's own
  request), the six ways in on a glass bar, four chase cards in the air at the sides from 1200px (decoration, lazy, never loaded on a phone).
- All of the look is ONE block at the end of `globals.css`, `show:start … show:end`. The motion is CSS only and transform only: the hand opens as the
  page scrolls, sections rise, cards tilt under the pointer. Nothing starts invisible, and `prefers-reduced-motion` turns all of it off.
- Set pages carry three of the set's own products beside the heading (`PageFan.tsx`), wide windows only.
- The giveaway: while it is open its banner always shows. It was one of four rotating sign-in slides, so most visits never saw it (Bill: "even the
  giveaways aren't showing on the homepage").
- The page's one ad block shows at every width again, below the first products (`InlineAds` `home`), except while the Boxing Day block carries its own.
- Premium is on the home page: `HomePeek` (the plans' own component, below) sits after the first products, two rows readable and the rest blurred.
- Unchanged on purpose: every URL, title, h1, h2 and JSON-LD; the search; the paid rows. Still off: pop-ups, the top banner, side rails.

## 2026-12-25: Bronze, Silver, Gold and Diamond

Bill, 25 Dec: people should want Premium and pay for it; four plans ("bronze is free tier ... diamond is the LGS functionality, and it
should be quite a lot more expensive"), the plan page laid out like MTGStocks', a Premium drop-down with every feature in the header and on
phones, our own names for the tools, and no solid red block. The full entry is RiftCompare's (TCGEmpire DECISIONS.md, same date).

- **Plans and prices** (US$): Bronze free; Silver is the Premium people already pay for, 4.99 a month or 39.99 a year (5.99 / 49.99 for new
  members from 1 January); Gold 9.99 / 79.99; Diamond 79.99 / 799.99. RiftCompare's shared account and Stripe do the billing. `lib/plans.ts`
  and everything in `components/plans/` except `plan-adapter.ts`, `MemberPlans.tsx` and `member.css` is the same file on every site; what this site
  says is `lib/plan-config.ts`. Nobody already paying is re-priced and nothing they had moved up a level.
- **Eleven new tools** at `/<region>/premium/<tool>` (noindex): nine Gold, two Diamond. Everyone sees the top five rows; a member's browser
  loads the rest from `/api/gold/<market>`. The cheapest price, the price table and its order are free and untouched.
- **Only independent stores' own prices go in.** `lib/store-history.ts` (new file, rebuilt from 15 Oct out of git) and `lib/gold-file.ts` leave TCGplayer, eBay,
  Amazon and Cardmarket out: their terms do not allow a paid tool built on their data. `scripts/export-public-data.ts` writes both with every import.
- A weekly rise a real market does not make (over 75%, or over 35% with 8 stores or more) shows as no figure: it is one changed listing.
- The styles are imported by the root layout, because the header needs them everywhere.

## 2026-12-25: One flat sitemap, and one page per guide (owner: "completely redesign the way we get SEO")

**One flat sitemap.** `/sitemap.xml` was an index of numbered files (`/sitemap/0.xml` …). Search Console, 25 Dec: Google fetched the index
within a second of each submission, but every file it named was still "pending", never read, and no inspected page showed a sitemap. 
Our sites whose sitemap Google reads daily (One Piece, TCG Prices, Yu-Gi-Oh!, Gundam) put the pages in the file itself, so DexCompare now does too:
the same pages, most important first, only `<loc>` and an honest `<lastmod>`. The numbered files still answer, but nothing names them, and
they are taken out of Search Console. We do not know why Google left them: they answered 200 with valid XML, to Googlebot as well.

**One page per guide.** A guide was up to seven copies with the same words, one per country, and Google showed one or two of them at random.
`guideHome` names one copy; the others stay live for visitors and give it as their canonical (no noindex beside it, no hreflang). The home is the US
copy. Ranked guides, and `cheapest-pokemon-booster-box`, whose answer is the country's own price (`GUIDE_PER_COUNTRY`), keep every copy.

Not changed: product, set and type pages in each country (they list that country's shops and earn there), every URL, and the titles.
Read: sitemap status and pages indexed after a week, guide clicks per copy in mid January. `tests/sitemap.test.ts`.

## The sign-in page: a pale, drawn panel and a Google button that is there from the start (2026-12-25)

Owner: "I hate the block on the left where it's just one solid color … it should be a lighter color … even in like dark mode". The panel beside the sign-in form is pale in both themes, with drawings (`JoinArt.tsx`: sealed boxes, cards, an alert envelope) on layered washes of colour; its palette is the `--join-*` list in the `join:start … join:end` block at the end of globals.css. Never one flat colour, never red. On a phone the form comes first and the panel after it.

Owner: "continue with Google always takes a couple milliseconds longer to load … it needs to be the same size". Google's script draws its button inside an iframe, late and at most 400px wide. So our own "Continue with Google" link, the same size as Discord's, is in the page from the start and works by itself (the redirect sign-in); once Google's in-page button has loaded it is laid over the link at the same size (`GoogleLayer.tsx`), and nothing moves. `tests/signin-page.test.ts`.

## The product lists: the photo is the tile (2026-12-25)

Owner: "the other pages can be designed so it's much nicer … probably a better one for SEO as well … we got to redesign all the other pages". On
the browse, type, deals, set and sets-index pages: a product is its photo on a lit plate, with no box around the plate, and the plate's floor takes
the colour of the product's shape (`shapeOf`, `components/list/TypeArt.tsx`). Product types are pills with a small drawing of the shape (ours, never
a maker's box). One slim bar holds the search and the filters. `WallView` switches between pictures and a price list (CSS from `html[data-wall]`,
remembered in the browser). "View deals" stays on every tile: it won its A/B test. The sets index is a wall of tiles with a photo per set (`setPhotos`, from
the committed files, no query). All of the styling is one block in `globals.css`, `wall:start … wall:end`.

Unchanged: every URL, title, h1, h2 and JSON-LD, the ads and their places, the filters and what they do.

The Japanese page draws tiles for its 12 newest sets and lists the older sets as rows, each product still linked: 874 KB of HTML became 487 KB.
The older-sets page keeps photos for its first 8 sets and lists the rest as rows, every product still linked: 665 KB of HTML became 436 KB.

## 2026-12-25: US visitors read "After-Christmas deals", not "Boxing Day"

Owner: "I'm really focused on the US." Americans do not shop "Boxing Day"; the days after Christmas are after-Christmas sales. The deals
band and the offer bar keep their dates, deals, links and placements, and only the name changes for the US (`pushForMarket` by the
market on the page, `usTimeZone` in the offer bar, which knows no market). Canada and every other market keep Boxing Day and Boxing
Week. The page stays `/boxing-day`. `tests/boxing-push.test.ts`.

## 2026-12-25: /premium is a member's dashboard (owner)

Owner: "for users who are already premium ... Can we design the premium dashboard a bit better? And like when they click premium, they
immediately enter the dashboard, and then within the dashboard, they have the option to like change the plan as well."

- **A member's /premium is their home** (`components/plans/MemberHome.tsx`, the same file on every site): their plan and its next date, four
  counts and a board from today's Gold file, their own watches, and every tool their plan opens. A visitor and a free member still see the plans.
- **Premium goes straight there.** In the header the word is a link for a member (hovering still opens the list of tools); the phone menu
  opens with "Premium dashboard".
- **"Change plan" opens the plans in place.** Up to Gold, over to yearly, down from Gold to Silver, and keeping a plan that is set to end all
  happen on the subscription the member already has, behind a second press that says what happens to the money. Never a second checkout.
  RiftCompare's `/api/sister-premium/plan` does the step and says which steps are open; a step it does not offer is not shown.
- A Silver member sees the free top rows of the Gold tools, labelled so. Only shops' own prices and shop counts, as in the tools.

## 2026-12-25: Product, set and guide pages: the photo leads

Bill, 25 Dec: "Now we've got to focus on our other pages ... So yeah, we got to redesign all the other pages of our websites now
that we got the homepage right."

- **Product page.** The photo stands on a lit plate with a soft shadow, and is larger beside the name on phones. The price card is unchanged.
- **Set page.** Rebuilt with the lists earlier today (the set's products fanned beside its title).
- **Guide page.** The heading runs the width of the page with the guide's own products (`GUIDE_PHOTOS`) fanned beside it on wide screens.
- **Unchanged:** addresses, titles, headings, structured data, price tables, paid rows and their order, ads.
- Styles are one block, `stage:start ... stage:end`, near the end of `globals.css`.

## 2026-12-25: One set's stores no longer load every store price

The pre-order pages ask how many stores list a set (`setStoreReach`: offers `where product.setCode`). The files reader narrowed a read
only when the WHERE named an indexed field itself, so this one loaded the whole offers file: about 2 s on /preorders/<set> on a fresh server, the slowest
page a visitor could click to. `candidateRows` (`src/lib/public-data/engine.ts`) now resolves the related products first and reads those
products' offers alone (200 at most, or the whole file as before). Every row is still tested against the whole WHERE, so the answer is
the same: `tests/sorted-file.test.ts` compares the two on the committed data.

## 2026-12-25: A click answers at once

Links are never fetched ahead (cost), so between a click and the new page nothing on the screen moved. Measured on the live site from
a US runner: 0.2 to 0.5 s on a desktop, 0.6 to 1 s on a mid-range phone, longer from Asia. `src/lib/click-bar.ts` is an inline script
in `<head>` that draws a thin bar in the brand colour from the click until the address changes. It waits 120 ms first, so a quick page
never flashes it; it is fixed, so nothing moves; it stays still for visitors who ask for less motion; and it draws nothing for the
quick view, a button inside a tile, a new tab or another site. No library, no request, no prefetching. Rift Compare and OP Compare
already had one. `tests/click-bar.test.ts`.

## 2026-12-25: Boxing Day guides that answer "is it cheaper than Black Friday?"

Owner: "We need some boxing day guides to capture SEO for our websites that should be indexed ASAP". Two guides from one module
(`src/content/guides/boxing-day-sales.tsx`): `pokemon-boxing-day-sales-2026` (Australia, UK, Canada, New Zealand) and `pokemon-after-christmas-sales-2026` (US), because nobody in
the US searches "Boxing Day". `/<region>/boxing-day` already lists the deals; the guide answers the buying question from our own daily
price history (`lib/black-friday-check.ts`): today's cheapest in-stock price against the lowest from 27 to 30 November, only for products
three or more stores had then and have now, a gap of 40% or more left out as a changed listing. The shops' sale terms were read on their
own pages on 25 December and carry that date. The Boxing Day page and the guide link to each other.

## 2026-12-26: A pre-order page shows how its booster box has moved

Owner: "All", to the day's three ideas. `/us/preorders/<set>` now has one dated sentence under its answer line (the booster box on TCGplayer at our
first reading and today) and the product page's own two-line chart under the price list, from the history files we already keep. The
chart sits below the prices, not above them, so a phone still reaches the shops first. US only: TCGplayer's price stays in US$. It appears by itself for
any upcoming set with a booster box and seven days of prices, and goes on release day. No forecast. `lib/preorder-price.ts`, `tests/preorder-price.test.ts`.

## 2026-12-26: the Premium button on a phone

Owner: "the premium button on mobile is still a bit glitchy". Tapped on every site in an iPhone browser. Rules that came out of it:

- **An open menu survives a small scroll.** It used to shut after 3px, which is a thumb resting on the screen. It shuts after 80px of page scroll, a tap outside, Escape or a second tap on the button.
- **On a phone the menu is a sheet from the header to the foot of the screen.** Its own list scrolls, never the page under it, and "See Premium plans" stays in reach above any bottom bar.
- **A star button opens the same menu;** it does not jump to the plan page. The button never sits on another control or disappears on a common phone size.
- Check it by tapping and scrolling at 360, 393 and 430px, not from a photo. `tests/premium-menu-phone.test.ts` pins the parts a test can read.

## 2026-12-26 — One Boxing Day page for every region, with its own link picture (owner)

Owner, 26 Dec: posts must link to "a Boxing Day like landing page … very nice, very cool … very understandable, and very artistic and graphic", and
"the link thumbnail should also mention Boxing Day". `/boxing-day` (no region) is that page; `/<region>/boxing-day` keeps its own list and address.

- `components/boxing/` draws it (the same files on every card site; styles in `boxing.css`, imported by the page, never by the component).
  `content/boxing-day.json` holds each product's cheapest in-stock shop, read on the shop's own page on 26 December, beside our lowest price of
  Black Friday weekend. From 27 December 06:00 UTC the site's own lowest price stands in (`withLivePrices`); one far from what we read is left out.
- Never a "was" price, a countdown or a converted price: a higher price says so ("Cheaper on Black Friday").
- `/bd26/link.jpg` is one fixed picture (the open box, "Boxing Day", the site's name) and names no price. The cut-out product photos in
  `public/bd26/` are drawn once for this page, like the other share pictures; product pages still hotlink theirs.

## 2026-12-26: Names and titles that say what the price is for

- **Ten pages named as a pair sell one of the two.** "Mega Gengar & Mega Diancie ex Battle Deck" at one deck's price read as both; the shops'
  own titles say "OR", "choose one" or "random". `ONE_OF_TWO` in `lib/product-lines.ts` gives each a fixed name with "or" (`canonicalName`, so
  the next full import renames them). The slugs stay. A name must read back as its own key or the importer would call the product misfiled
  (`tests/sealed-title.test.ts`). The Pokemon GO "Mewtwo vs Melmetal Bundle" is both decks and keeps its name.
- **A title never gives TCGplayer's price as the stores'.** When "at 19 US stores and on TCGplayer" did not fit, the title dropped TCGplayer
  and kept its price: "from $54.99 at 19 US stores". When TCGplayer is the cheapest that step is skipped ("US from $54.99").

Same day (owner: "make each thumbnail a different graphic rather than a standard one"): this site's link picture is its own drawing (`public/bd26/link.jpg`), under a new file name so no app keeps the first one. Never reuse another site's.

## 2026-12-26: Ready for the next launches

Owner: "be ready for big card launches for dexcompare - lets start now". Checked against every product due from 15 January to 6 March.

- **A product can have its own release day** (`lib/product-releases.ts`). Pre-order was read from the set alone, so the Pokémon Day 2027
  Collection said "In stock at 7 of 12 stores" a month before anyone had it. `isPreorderProduct` is now the one rule for any label with a
  product in hand; `isPreorderSet` stays for pages about a set. A date needs a named source. `tests/product-releases.test.ts`.
- **The release calendar lists those products too**, with the cheapest open price and, in the US, the list price beside it.
- **`/alert-feed.json` follows the live prices.** It was a file built once a day, so a launch-morning restock reached inboxes a day late.
  It is now rendered from the live snapshot, held by the CDN and purged by every import. Its `generatedAt` is the prices' own time.
- **Launch days run extra prices-only imports** (`dexcompare-launch-day.yml`): the day of a set and the next, and a product's own day.
  No build, no eBay call, nothing on other days.
- **Flowing Fists' Build & Battle Box lists at $21.99** (its distributor), not the series' $29.99: four shops at $29.99 were passing as
  "at MSRP". The guide's series table still shows the tier. Wonderful Waters is dated 6 March (distributor and shops), not 29 January.
- How it all runs: `docs/LAUNCH-RUNBOOK.md`.
- **"Notify me" browser alerts stay on until 31 March 2027** (`PUSH_TRIAL_END`, was 18 January). The two-week trial of 21 December would
  have ended days before the first of these launches, which is what the button is for. Agreed inside the project, not by the owner in person.

## 2026-12-26 · The phone header is one row, and Premium is one steady button

Owner: "Premium is still super glitchy on mobile phones and also I don't want two rows for the header. Fix pls".

- The header was already one row on a phone; only the button changes here.
- What glitched: the button was a `<button>` until the account answered, then a wider link in its place, so it moved under the finger
  and a tap in between was lost; and its panel was fixed inside a blurred header, which is the box such a child is placed in.
- `PremiumMenu` is now ONE link for everyone, the same width before and after the account answers (this browser remembers the last
  plan). For a visitor a tap opens the list; a member goes to the dashboard. A tap before the scripts arrive still leads there. The
  list hangs from `<body>` and on a phone is a sheet under the header with its own scroll. `tests/premium-menu-phone.test.ts`.

## 2026-12-26: a guide opens with its answer, right under its title

ChatGPT's own index keeps a page's address, its title and about 200 characters counted from the h1. On 23 December that was, for 101 of
the 105 guides here and on MTG Compare, "By Bill and George · Updated … · prices checked 5 hours ago · On this page 6 sections": the
byline and the contents, not a word of the answer. It reads the guides of this site about 400 times a day.

- **The opening comes first.** The guide page draws `outline.intro` between the h1 and the byline (`guides/[slug]` in both `[region]` and
  `(site)`). A guide with its own answer line (the ranked ones) keeps that there and its opening in the body. Nothing else moved: titles,
  descriptions, headings and the order of the sections are as they were.
- **Its first sentence is the answer**: a price, the country and the day (`OnDay`, "on 23 Dec 2026", never "today": the text is kept for
  weeks). On today's data 57 of the 65 US guides have a price and its day inside those 200 characters (27 of 64 on 23 December).
  `tests/guides.test.ts` holds every guide in every region to it, except the ones whose answer is words (`ANSWER_IN_WORDS`). The Boxing
  Day guides' own line gives its day too, and names their most stocked product in few enough words that its price is inside.
- **The card guides give card prices.** "Delta Reign chase cards", its card list and eight more said that the site has no prices for single
  cards. It has had them since 30 November (`data/cards/chase.json`, the set page's own block): TCGplayer's market price of a set's eight
  dearest cards. The guides show those eight as a plain table, with the day they were read, for a set that is out; never an ask, never a
  pull rate. The link under the table goes to the set's page with every card and its price (`cardList`, `/card-prices/<set>`), and the
  card value guide opens with the card search: both still sent a reader away for a price that has its own page here since 25 December.
- **Found on the way.** Gift guides counted pre-orders of a set that isn't out as "in stock" (`onShelf`). The Black Friday guide still told
  readers to get ready for it (`over`: it now leads to the sale in season). "2026 in sets" said that we keep no price history. The case
  guide's "biggest saving" could be one shop's lone price; it takes two sellers now.
- **A job that installs nothing.** `indexnow-submit.yml` runs its script with no `npm ci`, so one import that reaches a package stops it
  while every check stays green; on MTG Compare that cost three days of telling Bing about new prices. `tests/no-install-jobs.test.ts`
  loads such a script without `node_modules`.
- **Read about 9 January:** how often ChatGPT's index reads the guides and ChatGPT opens them, against 395 and 41 on 22 December. Undo: draw
  `outline.intro` at the head of `GuideBody` again instead of in the two pages.

## 2026-12-27 · Where to buy the Pokémon Valentine's Box, and TCGplayer's row for it

The January 2027 Valentine's Box (US$14.99, out 15 January) was sold out at all nine US shops we read, and resold for several times that.
`/guides/pokemon-valentines-box-where-to-buy` (owner's pick from the daily ideas) says who has it today, what the sold-out shops asked, what is
inside, and offers the near-retail email alert (US). No card list: only a leak is out. Contents are the product listing as quoted by
PocketMonsters.net.

- **TCGplayer calls it "Valentine's Day Box".** That read as another product (`day-valentine`), whose page the focus rules culled, so the box's
  own page showed "sold out" with no TCGplayer row. "Valentine's Day", "Valentine's" and "Valentines" now read as one word
  (`sealed-title.ts`, `tests/sealed-title.test.ts`), so the row lands on the page from the next import. The culled addresses still redirect.

## 2026-12-27 · Google sees a small site, and a price report anybody can quote

Owner: "we need to completely redesign it using Opus, as our current strat is not working" (SEO and AI answers).

**What the numbers say.** Google does not drop our pages one by one. It takes the whole site out, and puts it back, within a day or two:
604 impressions on 12 December, 34 on the 15th, 691 on the 18th, 24 on the 25th. No manual action, no technical fault found. 1,205 of the
1,730 addresses in the sitemap were never shown in 90 days; of 59 Google clicks in the last week, 52 were on the home page and none came
from a search without our name in it.

- **A small site for Google (`lib/google-core.ts`).** Google is shown 168 addresses today: the US pages of the headline products of sets
  released in the last 24 months, those sets, the guides, the main lists and tools, four country homes, and Australia's guides about
  Australia. One rule answers for the robots tag, the hreflang set and `/sitemap.xml`, so they cannot disagree.
- **For Google alone.** Every other page stays live, linked and open to everyone else through `noindex: "google"`. A noindex for every
  engine halved TCG Prices' ChatGPT visits on 14 December. `/all-pages.xml` is the full list (1,732): IndexNow and the import's live check
  read it, and `robots.txt` does not name it, because Google would read it there.
- **`/price-report`, with a CSV.** What US shops asked for every current box, ETB, bundle and UPC, now against 30 and 60 days before, from our own
  daily history. The assistants quote dated reports with a method; product pages they rarely cite. The figure is the middle of seven days'
  cheapest in-stock price, two sellers or more; a pre-order is in no average; a figure we don't have is empty. Free to reuse with a link.
- **It is a bet.** Shorter lists have not brought back any of our other sites so far, most of them tried for under two months. It
  costs little while Google sends 7 visits a week beyond the home page, and it is one switch.
- **Undo:** `GOOGLE_CORE_ONLY = false`, then send `/sitemap.xml` to Google again. **Read** 10 January, 24 January and after the next core update:
  impressions a day, clicks without our name, and visits from Bing, ChatGPT and Brave (which must not fall).

## 2026-12-27 · Is a Pokémon box worth opening, and which cards are rising

The owner asked for a look at what competitors do and for the good parts on our sites. Two things that several Pokémon sites offer and we did not:

- **`/<region>/box-value` and `/<region>/box-value/<set>`.** What an average box or bundle holds in cards against its cheapest US price, pulls per
  box, 2,000 simulated boxes, and a field for the price a reader was offered. The model is MTG Compare's (`lib/box-ev`). Magic prints its odds
  and Pokémon does not, so `content/box-odds.ts` holds COUNTS of opened packs, each with who counted, how many and where we read it. A rarity
  nobody has counted enough of adds nothing and is named on the page. Fifteen sets have such a count; a set without one gets no page. Never a
  guessed rate. On the first day no box paid for itself, and the page opens by saying so.
- **Delta Reign rests on 252 packs**, so it is marked a small count and never carries the ranking's one-line answer. Its Special Illustration
  Rares alone move the box by a third: their rate is from a second count of 2,152 packs. Replace both when a bigger count is out.
- **Google sees the US ranking only.** The US set pages are held back from Google alone (it judges the whole site, so it gets few pages) and
  stay open to every other engine. Every sum is in US dollars, so the other regions' pages differ by one line; they are noindex.
- **`/card-prices/movers`.** The biggest TCGplayer market price moves over seven days and one, among sets of the last two years, US$5 and up, each
  printing against itself (`lib/card-movers.ts`). Older cards were tried and left out: they sell so rarely that one sale doubles the price. The
  daily card import keeps eight small snapshots in `data/card-history/`; the first seven were taken from TCG Singles DB's daily files (the same
  TCGplayer prices). Held back from Google with the other card pages (`CARD_PAGES_IN_GOOGLE`); other engines may list it.

## 2026-12-27 · "Suggested for you": the pop-up comes back friendly, with no timer, and minimises to the side (test sg1)

Owner, 27 Dec: pop-ups may be good after all, without a timer, "more friendly, like, you know, suggested products for you", and "something
that like people can minimize off to the side" on phone and PC. No earlier pop-up was ever compared with its absence on total earnings, so
this one is.

- `lib/suggest-panel.ts` (rules, storage, the test's dates) and `components/SuggestPanel.tsx` are the same files on RiftCompare, DexCompare,
  MTG Compare and TCG Prices; `components/SuggestedForYou.tsx` is each site's own tiles: the sets this browser opened first, then what is
  popular. The list of what was opened stays in the browser. US visitors get TCGplayer, everyone else their own eBay.
- It opens itself once a visit, never on the visit's first page, never on top of one of the page's own buy buttons (it waits as a tab until
  the button has scrolled away), never while typing or beside another prompt, never for Premium members. No timer, no backdrop, no scroll lock. Minimised or
  scrolled past, it is a tab on the right edge; closed, it is gone for the visit; "Don't show again" is for good.
- Test sg1 (`sg1p` phones, `sg1d` desktops), 29 Dec to 11 Jan, half the visitors get nothing. Both arms are counted from the visit's second page.
  It is judged on buy clicks and estimated earnings of the whole visit, never on the panel's own clicks: earlier pop-ups mostly moved sales
  from the price rows. After 11 Jan nobody sees it unless the test is won. `?sfy=1` shows it at any time, uncounted.

## 2026-12-27 · Boxing Day look off, and the in-page ad where people decide

The owner, 27 Dec: "boxing day is now over so the sites should now go back to default theme with smarter ad placements".

- **Look:** the Boxing Day and Boxing Week dressing ends on 26 Dec (it was set to run on to 31 Dec, then a January sales bar). The deal band and its ad row on the home page are gone; the usual hero leads again, with the home page's ordinary ad row.
  The `/boxing-day` and January sales pages keep their addresses and plain text links: Reddit posts point at them.
- **Ads, what was wrong:** the side rails and the phone top strip went off on 21 Dec, but the in-page TCGplayer block still hid itself on
  phones (for the top strip) and on wide windows (for the rails). Neither was there, so those visitors had no in-page ad at all.
- **Ads, now:** the block hides only while another TCGplayer block really shows (`PHONE_TCG_HIDE`). On a product or set page it leads with
  that set's own products and names the set when three or more are from it, else "Popular sealed". One block a page, moved from the very end to
  right after the prices and their chart (product; the chart keeps it apart from the gw1 test's "Goes with this" row) or the products (set). Never above prices or content, never beside a buy button, never floating.
- **Kept off:** the top banner, the side rails and the eBay strips. Tags are unchanged (`phone-tcg`), so clicks compare by date: before 27 Dec
  against after. No A/B test.

## 2026-12-28 · Missed the drawing: the drawings since 11 Dec, and the next one before it opens

The owner picked this from the daily ideas ("All"). The page stopped at Target's 11 Dec round, so visitors who lost a later one found
old products.

- Added Target's rounds of 16, 17, 22 and 23 Dec and Walmart's of 16 and 21 Dec, from the two trackers that named their products
  (TrackaLacker, Cardwire). A product we do not track, or cannot tell apart, is left out as before.
- **A drawing known ahead has a `window`.** Until entries close it is named under "When is the next drawing?" with the drawing price beside
  today's cheapest store; after that it joins the missed list by itself. First use: Walmart, 29 Dec, 5-6 PM ET.
- `DRAWINGS_SHOWN` 4 -> 7: the chains ran six rounds in eight days, so four covered under a week. About 20 product reads a render.
- Address, title, description and headings are unchanged.

## 2026-12-28: Filters are all in view on a phone

A RiftCompare visitor on a phone could not get at the card filters ("il est plutôt difficile d'accéder aux différents filtres des cartes en
haut"). Checked on every site at 360 and 390px: the rows of pills over the lists scrolled sideways with a hidden scrollbar, so only two or three of them showed and nothing said there were more (on a mouse, some could not be reached at all). Bill asked for the fix on every site at once.

A row that does not fit now ends in a "More" button that opens all of it, wrapped (`src/components/MoreRow.tsx`); a row that fits has none.
Nothing moves on load, every link stays in the HTML, headings and addresses are unchanged. Not chosen: wrapping every row from the start,
which pushed the products down up to 400px. A new row of pills goes inside `MoreRow` (`tests/filters-in-view.test.ts`).

## 2026-12-28 · Links to our other sites stop counting for Google

The owner's card, 28 Dec: "Yes, one site per game" (YGO, SWU, Fab, Gundam cards and release-date product pages hidden from Google only;
links between our sites stop counting; all stay open, and it can be undone). Why: a dozen of our sites carry the same prices of the same
products and mostly link to each other, and Google has taken most of them out whole. That this is the cause is our best reading, not proven.

- **Links between our own sites are `nofollow`** (the sister row under the home hero, the footer cluster and `/our-sites`, "Compare other TCGs" and the store listing form). They look and work the same for people. Rift Compare's change waits for
  February (its release push). Undo: take `nofollow` off again; the tests that pin it say where.
- This site is the one that shows Google Pokémon prices; its own short list (`lib/google-core.ts`) is unchanged.

## 2026-12-28 · "Suggested for you" gives way to buy buttons at every width

Asked by the ExCo before test sg1 starts: the panel must not cover the best-price button. Measured on built sites by scrolling product pages:
the card only looked for buy buttons at the moment it opened, so a short scroll brought them under it up to 1440px wide and on phones (from
1840px it stands beside the page and covered none), and the small tab lay on price rows' buttons at 1280px and on phones.

- A card that opened itself becomes the tab as soon as a buy button is under it, and it opens only with none just below the screen either
  (`CLEAR_BELOW`). The tab hides while it would lie on one. A card the visitor opened stays until they minimise it or, on a phone, scroll on.
- After: no buy button covered at 390, 1280, 1440 or 1920px on RiftCompare, DexCompare, MTG Compare and TCG Prices. The price is that the
  card shows less on pages full of prices, on phones above all; sg1 counts both arms alike, so its result stays fair.

## 2026-12-28 · Search: two versions at once, and the whole of a failed search

From the weekly data loop. The search that found nothing most often in the week to 26 December was "30th celebration ultra premium
collectio", 22 times: the report kept 40 characters, so the word that made it fail was cut off. We sell that product as two, Day and
Night, and a search for both ("day and night", "day & night", "pair") found neither, only "the closest". Two words typed around an
"and" are now read as two versions when each names a product with the rest of the words, and "pair" and "both" name no product
(`lib/search-index.ts`, `lib/search-words.ts`). A version no product has still finds nothing. The report keeps 80 characters
(`missWords`), so next week's list shows what was typed. That the 22 were asking for the pair is a likely reading, not a known one.

## 2026-12-28 · A box for people who want our prices

The owner's card, 28 Dec: "Yes, add the box". The paid data offer on TCG Prices had been seen by a few dozen people, while the real interest
came from people who wrote to us first. So the four main card sites (RiftCompare, DexCompare, MTG Compare, OP Compare) now ask.

- **Where:** one form at `/advertise#use-our-prices`, with a link from the footer and the contact page. No new page, no sitemap entry, no pop-up.
- **What it offers:** a free sample for a visible credit link, or a price the person names (owner: "whatever price they want to pay"). The
  owner approves any price before we answer; the form says nothing is agreed until then.
- **What we may hand over:** only shop prices we collected ourselves. Never eBay, TCGplayer or Amazon figures, never visitor data.
- **How:** it posts to RiftCompare's `/api/sister-ads/enquiry` with `kind: "data"` (same origins, limit and honeypot). Nothing is stored; the
  company inbox gets it. `tests/use-our-prices.test.ts`.
- The contact page's line that we keep no price history was out of date and is gone.
- **Not linked from the box:** `/prices.json`. Its US price can be TCGplayer's (`lib/alert-feed.ts`), so it is not a shop-only sample.

## 2026-12-28 · Premium, quieter (owner)

"i feel like premium has too much now and looks way too flashy. I want it more subtle and the same vibe as mtgstocks". Newer than, and in
place of, the gradients, medals and graphics of 25 Dec. The same change on every site.

- **Header:** plain "Premium" text with a small arrow. The menu is one column of about ten names, a line, then "See Premium plans". The other
  tools are one press away, on the plan page, the dashboard and along the top of every tool.
- **Plan page:** a headline, two lines, the billing switch and four flat cards. Only Gold has a solid button. The full comparison is folded under
  the cards, and the questions are down to four. The art, the photo fan, the ribbon, the medals and "What's inside" are gone.
- **Home page:** one tool, two real rows and two faded ones, one button. No tabs.
- **Dashboard:** a plain heading, and the tools as a list of names.
- **The header's own Premium link** below the menu's width is plain text; its gold pill and star, and the bordered box around "Premium", are gone.
- Plans, prices, what each plan includes, checkout, and every address are unchanged. `tests/premium-quiet.test.ts` keeps the look.

## 2026-12-28 · The middle search box suggests as you type (owner)

"the middle search bar should also have that suggestions effect as the top search bar". The front page's big box was a plain form that only
opened the results page. It is now the header's own box (`SoftHeroSearchBox`, the same component a region home has used all along): photos,
prices and stock as you type, in the visitor's region. Without script it is still a plain form to `/<region>/sealed?q=…`.

## 2026-12-28 · Quick view: the ad listings first (owner)

"why did they add listings at the very bottom of the quick view now? They should be at the very, very top ... we should do like the ad
listings, then we should have the price history, and then we have the price rows ... for TCG Player it can be on the left side, under the
image of the product, and then the eBay live ad listing should be on the actual right side."

- **Computer:** left, the photo, name, cheapest price, then TCGplayer's listings (this product first, then its set). Right, up to eight eBay
  live listings, four in view, then a shorter price history, then every store's price.
- **Phone:** the same in one column: photo beside name and cheapest price, eBay, TCGplayer, history, rows.
- The cheapest price is one line beside the name, the same winner the table crowns; TCGplayer's US$ is never compared with another currency.
- A block with no listing is not drawn. No new eBay calls, no Amazon in the ad blocks. The same order on every site.
- Reverses, for the quick view only: 22 December (eBay under the photo, the rows first) and 17 November (history below the rows). Paid
  clicks on Dex, MTG and Rift fell from 55% of buy clicks (11-17 Dec) to 19-23% (26-27 Dec).

## 2026-12-28 · Ads right under the hero, falling cards, a small giveaway sign, and "Suggested for you" for everyone (owner)

"let's also move the ad positions to the very, very top ... browse on eBay, browse on TCG Player ... like right under the hero", "maybe we can
have some ads in the hero somewhere that actually look really really cool". Of the hero: "I like more of like the falling cards and like the
gradients ... blur and unblurred kind of effect. And it should cover more of the side of the hero." Of the giveaway: "just like a very small
section on the top right of the hero". Of the pop-up: "let's bring back the pop-up ads for non-premium users". Newer than, and in place of, the
rule that nothing paid sits above a home page's own content (19 Nov, 21 Dec).

- **`HomeAds.tsx` (drawn by `HomeAdsKit.tsx` and `home-ads.css`, the same two files on DexCompare and MTG Compare).** `BrowseAds` right under every
  home page's hero: "Browse Pokémon on TCGplayer" and "Live Pokémon listings on eBay", four to six real products each. `HeroAd` inside the hero:
  one product of each shop in a display case at either side from 1200px, one slim strip under that; never over the words, the search or a button.
  TCGplayer stays in US$. eBay shows the listings the import already holds, with the seller's price; with none, tagged searches with no price.
  No new eBay call, no Amazon, browser only, heights held. Placements `home-browse-*`, `home-hero-*` (DEPLOY.md). The banners lower down stay.
- **The hero.** The hand of today's most popular products falls in blurred and sharpens as it settles, and spreads across the page; up to eight chase
  cards fall slowly behind it at different depths (three on a phone) and two soft lights breathe. Scrolling lets it all drift apart and out of
  focus. Transform, opacity and filter only, no script, a still picture under reduced motion.
- **The giveaway** is a small sign at the hero's top right (`GiveawaySign`): the prize while a round is open, "see who won" after it, nothing
  between rounds. The wide band is gone from the home pages, and with it the sign-in slides that filled in for it.
- **"Suggested for you"** ends its half-and-half test (sg1, before it had a result to read) and shows to every visitor who isn't Premium, TCGplayer
  and eBay taking turns in every market. Its rules stand: no timer, no backdrop, never on the page a visit starts on, never while typing, never
  over a buy button, one prompt a visit, no Amazon, nothing in the server's HTML.
- Titles, descriptions, headings, addresses and structured data are unchanged. `tests/home-ads.test.ts`, `tests/suggest-panel.test.ts`.

## 2026-12-28 · "See what's moving before you buy": one moving section in place of three (owner)

"more scroll animations where it's shifting between the movers, vanishing stock, price gaps", "have all of that inside the see what's moving
before you buy", and of the boxes that led the page: it "doesn't draw people in".

- **`HomeMoving` on every home page, right under the ads.** Up to six boards of four real products side by side: Movers, Vanishing stock and Price
  gaps (the prepared Gold files), Biggest savings (/deals), Price drops (/price-moves) and Back in stock (/back-in-stock). As the page scrolls the next
  board slides into focus. Tabs, arrow keys and swipes work, and the visitor's first choice stops the shifting. Nothing is pinned, nothing runs on
  a timer, and under reduced motion they are plain tabs. A board with fewer than two real products is not drawn.
- **What it replaced:** the Premium block and "What changed this week", whose rows are now boards here. Free visitors read two rows of each Gold
  tool as before, then "Full lists with Premium". There is no board of rising single cards: this site's home reads sealed products only.
- **The in-stock products moved down, not out.** The region home's "In stock today" sits under the guides and the landing page's grid near the foot,
  with every link they had. Every row of the new section is a real link in the server's HTML too.
- No new query or price: only what the page already read, and on the landing page each region's own deals (read before only in the sale season). `tests/home-moving.test.ts`.

## 2026-12-28 · Reasons to come back: your account (owner)

"I want to focus a lot on retention on dex compare and mtg compare now ... make our accounts like better ... have more incentive for people to
come back and keep using our website." On phones about 22% of this site's visitors have been here before, about as many as on RiftCompare (22%).
The gap is in accounts: few members here have anything set up, and members who watch or own something come back far more often (58% and 56% after
a week, against 20% with neither).

- **The collection follows the member.** It was in one browser only. It is now kept with the account by RiftCompare's service, as on TCG Prices
  (`lib/vault-sync.ts`; site key `dex` in TCGEmpire's `STASH_SITES`, which must be live first: until then the page says it is saved on this device).
  The service does not keep the UAE market, so those items stay in the browser and are never dropped (`SYNC_MARKETS`).
- **"Since you last looked"** (`lib/since-visit.ts`, `account/SinceLastVisit.tsx`): what fell, came back in stock or rose on the products a member
  opened, watches or owns. The browser remembers the price it last showed and compares it with the region's cached price list. Nothing is sent.
  At least 3% and 50 cents; a fall past 70% is left out as a likely wrong listing.
- **A small number on the header's account button** for members, because returning visitors land on the home and product pages, almost never on
  /account. It counts good news only, reads the list when the browser is idle, at most every six hours, and only if an earlier visit left a price.
  Never a pop-up, never for a signed-out visitor.
- **"You were looking at these"** on the account page (`account/JustLooked.tsx`): one tap to watch a price or say "I own this" on what they just
  opened. With nothing opened, a member with no alert gets today's popular picks.
- **"I own this" tapped signed out** is finished after they sign in and come back, within two hours.
- **No new email.** The weekly value email is the shared service's own, off until the member switches it on.
- **Read:** `since_visit` {k: shown, click, watch, own, error}. No split test: too few members for one to tell us anything.

## 2026-12-28 · A shop's own page tells its owner about the Store spotlight

The owner asked for more partners. Cold pitches to shops have brought no paying customer; the shops that were interested wrote to us first. A shop
owner reading their own store page was offered a badge to paste and never told the Spotlight exists. The badge section now ends with two sentences
and a link to `/advertise#store-spotlight`, the same on RiftCompare, DexCompare, MTG Compare, OP Compare and TCG Prices. Existing pages only: no pop-up,
no email, and the order of stores never changes. Read it by visits to `/advertise` and applications in the inbox.

## 2026-12-28 · "We found this cheaper": a region's real finds, picked in the browser

Owner: "if we can tailor ads for them, that slide into the page, or have like something like, we found this product on eBay for you for much cheaper".
`lib/cheaper-find.ts` holds the rules and `/api/cheaper/<region>` the list, for the "Suggested for you" panel. It gets no pop-up of its own.

- **What counts.** A real listing at least 10% and 2.00 under the cheapest of two or more shops with it in stock, in the shops' own currency, never a
  pre-order, never under 75% of the shops' median. eBay must state its postage, which is counted, and must beat TCGplayer too. TCGplayer: US only.
- **One shop alone is no yardstick.** Without that rule the largest "savings" were all against a single very dear shop, and some were another product.
- **Nothing about the visitor is sent.** /privacy says the products a browser opened never leave it. So everybody in a region gets the same list from
  the CDN (six hours), and the browser puts what it opened first, then the same sets.
- **How many (28 Dec):** US 48, AU 26, UK 11, EU 8, CA 4, none in NZ, SG and AE (shops and eBay there use different currencies). Where there is no real find the panel shows its usual suggestions: never an estimate in its place.

## 2026-12-28 · "Suggested for you" opens with the finds under the shops' prices (owner)

The owner's "we found this product on eBay for you for much cheaper", in the panel that already exists: no second pop-up, no new prompt.

- **Up to three finds go first** (`withFinds`, `lib/cheaper-find.ts`): what this browser opened, then the same sets, then the largest savings. The
  panel's usual suggestions follow, no product twice. With no find in the region the panel is unchanged.
- **Each find says what it rests on:** its price, "on eBay, shipped" (postage counted) or "on TCGplayer, + shipping", and "15% under shops", which is
  measured against the cheapest of two or more shops. The line under the title says "What you viewed, for less" only when the first find is that
  product. No "clearance" or "steal": a gap between two sellers is not a sale.
- The choice is made in the browser, as /privacy promises. Clicks read as `suggest` {k: click, v: …:<place>-find}.

## 2026-12-28 · A booster box that its shop titles as a "Booster" is priced as the box

Shops such as heavenscollectibles, ateliertcg, hobbishack and mymintcards call their booster boxes "POKEMON ME06 DELTA REIGN BOOSTER". That reads as
one pack, so an in-stock box was thrown away as a pack at 20 to 30 times the price, and a sold-out one stood on the pack's page at $170 to $4,700.
`boxesTitledAsPacks` (`lib/importer.ts`), MTG Compare's rule of 22 December, files them on the box.

- **The price decides, never the title alone:** at least five of the set's packs, and 65% to 160% of what its box costs across all markets (three or
  more listings of each). MTG's lower share is 50%; here a half box of 18 sits at about 47%, so it is higher.
- **Kept as they were:** a title that says pack, package, half, topper, enhanced (unless "not enhanced"), bundle, lot, case, loose, live or opened, one
  with a count other than 36 ("x24", "(18)"), and any set without a booster box. Such titles are no yardstick for the pack's price either.
- **Checked on the data of 28 December:** 31 listings move, 7 of them in stock, each read by eye. No box gets a lower cheapest price; Canada gains
  its only Guardians Rising box in stock. The import prints each listing it moves.
- "Booster: Box" (meeplesandbeyond) now reads as a booster box; of 64,733 stored titles no other changes.

## 2026-12-29 · The home page says what we are, and stops lagging on phones (owner)

"I want people to know we are a price comparison website not a store"; "the dynamic home page is quite laggy on phone so make it better".

- **A line above the headline at every width:** "Price comparison site · N stores" (`components/home/CompareTag.tsx`). Above the h1, not after it: assistants
  keep about 200 characters from the h1, and those stay today's price.
- **Every product in the hero says how many stores its price was picked from** ("lowest of 38 stores"; a phone's side cards say "16 stores"), in the visitor's market.
- The landing page's h1 is "Compare Pokémon sealed prices, cheapest first." (was "Pokémon sealed, in stock, cheapest first."). Title and URL unchanged.
- **Phones and tablets (under 1024px) draw the same picture for less work.** The cards never stop falling, and a photo enlarged six times under a blur
  filter, masks over the stage and floor, the glass bar's backdrop blur and two breathing lights were all drawn again for every frame. Plain
  gradients stand in for them there; the falling cards, their blur-in and the scroll motion stay. A computer is unchanged.
- Measured on a phone screen with a processor slowed four times: Gundam 13 to 60 frames a second at rest and 26 to 42 while scrolling the hero, Rift 10 to 60
  and 22 to 44. Never put a filter, mask or backdrop blur back on the stage under 1024px: `tests/hero-phone.test.ts`.

## 2026-12-29 · The free price file holds independent stores' prices only (owner)

Bill's yes to making the free price files shop prices only. `/prices.json` said "store prices only", but its US price was TCGplayer's
whenever TCGplayer was the cheapest. People reuse this file on their own sites, and TCGplayer's prices are not ours to hand on.

- Where TCGplayer sells a product, the file now takes the cheapest independent store from the store-only history (`lib/store-history.ts`).
  A product only TCGplayer has in the US has no US price there. Other markets are unchanged.
- The made-up alert items (launch boxes and the like) are out of the file: it lists products only.
- `/collection` and the profile read a new static `/collection-prices.json` with the prices our product pages show, so a member's total
  does not change. It is for our own pages: not open to other origins and not advertised.
- The alert feed is unchanged. `tests/price-api.test.ts` checks every price in the file against a store's own listing.

## 2026-12-29 · 2027 release dates, with moving blocks (owner)

Bill asked for "2026 in review, what to look for in 2027" guides with scroll animations on every site.

- `/us/guides/pokemon-tcg-2027-release-dates`: every dated 2027 release read from `lib/product-releases.ts` (each with its source), today's Flowing Fists
  preorder prices, and what waiting did to Delta Reign's price. US only, so Google is shown one copy; it is in the short list through `pathInGoogleCore`.
- Frozen prices are the cheapest independent US shop in `data/public/store-history.json`. Three short spells when one shop asked half of every other shop's
  price for Delta Reign's box are left out, and the file says which days.
- The moving blocks are `src/lib/story.ts` + `src/styles/story.css`: plain HTML and CSS scroll timelines, no script, readable with motion off.

## 2026-12-29 · "See what's moving" changes calmly, in place (owner)

"the scoll animation that swaps the tabs from deals to movers etc is way too crazy and shifts way too fast and doesnt look modern." The boards
slid sideways, tilted and blurred, one every 480 ms, and a fast scroll played every one of them.

- The boards now lie on one stage that stands still while the page scrolls a stretch below it (38% of a screen a board). One fades into the
  next where it is, over about a second, with a short upward drift; the pictures follow a beat apart. Only opacity and transform move.
- `components/home/use-moving-stage.ts` (the same file on every site that has the section) decides: at least 0.9 s between two changes, none
  while the page is only passing through, straight to the board the scroll rests on. The line under the chosen tab fills with the scroll.
- A tap, an arrow key or a sideways swipe goes straight to a board. Nothing is pinned under reduced motion or where the stage does not fit the
  window (short phones): plain tabs then. Without scripts every board shows. All rows stay real links in the server's HTML.
- On a phone the four products are a list, so a whole board is in sight at once. `tests/home-moving.test.ts`.

## 2026-12-29 · Amazon's API is shared out by buy clicks (owner)

Bill: "We should give the API based on the ratio of buy clicks a site gets." Every site shares one Amazon allowance per country, and
since about 8 December Amazon sizes it by what the API's links sell. The 28 days to 28 December set each site's share of about 3,300
US calls and 1,000 calls in each other country (searches in one import plus price calls in one build). Here: US 1,420 searches and 100 price calls, 410 and 50 elsewhere (was 1,500/100 and 300/50). DexCompare has the most buy clicks of any site, so it keeps the largest share.
The numbers are ceilings: an environment variable can only lower them, and prices, matching and links work as before. This replaces the
splits of 2026-11-19 and later. To change it, take fresh buy-click totals for all sites and change every site together.

## 2026-12-29 · The leaderboard ad, tested against none (lb1, owner)

"Let's have a leaderboard ad to either eBay or TCGPlayer that's nicely designed and do some testing to see if it actually earns money on
tcgprices and dexcompare"

- One wide bar under the header, above the title of the shopping pages (`lib/leaderboard.ts` holds the list). Not on the home page, which has its
  own ads, nor on a guide, a tool, Premium or an account page. A computer shows three products and a button; a phone shows one, and the whole
  bar is its link.
- Test `lb1`, 31 Dec 2026 to 13 Jan 2027: a third of visitors see none, a third eBay's, a third TCGplayer's. What decides is the paid clicks and
  estimated earnings of the WHOLE visit, not the bar's own clicks, because an ad can take a click the price table would have had. A bar that does
  not raise the visit's earnings is removed.
- The bar's height is held before the first paint, only for visitors who get one, so nothing moves. It scrolls away with the page: not sticky, no
  timer, nothing to close.
- Products come from the page's own set first, then the most popular; never the product the page is about, and boxes before cases. TCGplayer's
  prices stay in US$. eBay's are the sealed listings the daily import already holds, with no new eBay call; with none, searches with no price.
- `titleSlug` also drops a set code ("ME06") at the start of an eBay title, so the set's own listings are recognised.
- This replaces "no ad above the content" (2026-12-21) for this test only: on 28 December the owner asked for ads "at the very, very top".
- `tests/leaderboard.test.ts`.

## 2026-12-30 · Price charts: 1 and 7 days free, the full history is Premium (owner)

Bill: "for non-premium accounts, they can only see like a 1-day change and a 7-day change. Whereas for premium users, they get the full
price history data. So the site should default to a 7-day change", and a press on 30 days, 3 months or All should "show like, get premium now".

- Every chart opens on 7 days, for members too. 30D, 3M and All are shown with a small padlock; a press opens one quiet line in place with a
  link to `/premium?from=price_history`. It never opens by itself. A range the record cannot fill yet is not offered (3M needs more than 91
  recorded days), and a product with a week or less has nothing locked. Rules: `src/lib/history-access.ts`, `components/premium/HistoryGate.tsx`.
- Pages and the quick view's data are one CDN copy for everyone, so they carry only the last week and the number of recorded days. A member's
  browser asks for the rest from its own CDN-cached route. The lock is on the page, like the Gold tools: the record itself is no secret.
- **The paid ranges draw the shops' own prices only.** TCGplayer's line stays in the free 1 and 7 days: its terms do not let us sell its data.
  A product with no shop price recorded therefore has no locked range.
- Market index charts, a member's own collection chart and guide texts are not changed.

## 2026-12-30 · The product page follows the quick view (owner)

Bill: "I really like that change for the quick view open. I think we need to have that change for the card or the item pages as well, for all of
our websites ... Right now we have the best price on the item page. I don't like that. We don't need to have that there. Yeah, have the same format."

- Left column: the photo, the name and the first lines, TCGplayer's listings (`QuickTcgListings`), then the price alert. Right column: eBay's live
  listings (`MiniSealedAds`), the price history, then the price rows. A block with nothing in it is not drawn.
- A phone draws the same blocks in one column: product, eBay, TCGplayer, price history, alert, price rows.
- The best-price box, the phone's price-and-button block and the row of jump links are gone. The price is in the first sentence, the price rows and
  the buy bar, which now appears once the photo and name have scrolled away. "See every store's price" jumps to the rows.
- Unchanged: every price row and its order, the h1, title, description, structured data, tests still running and every tracking tag. The eBay and
  TCGplayer blocks use the retired product page tags `listings-product-mini` and `tcgplayer-strip-mini`, so their clicks read from today.
- `BestPriceCard`, `TcgAlso` and (Dex) `PriceHistoryStats` are kept in the repo and drawn nowhere. `tests/item-page-order.test.ts`.

## 2026-12-30 · Premium opens at once, a dashboard anyone can see, and a 7-day trial (owner)

"if I hover over it, it should have the drop down, yes, but if I click on it, it should take me to the page"; "Let's give people a 7-day trial ...
we can just say like $0 today"; "a premium dashboard that even non-premium users can see ... a really cool scroll animation"; "it just says my
watches. It doesn't have any details there."

- The header's Premium is a plain link to `/premium` for everyone. A mouse over it still shows the list; a visitor's Silver lines there open that
  feature on the dashboard, which says what it does and how to get it.
- `/premium` opens with the trial button, then every feature with its icon, then the scroll show (`components/plans/PremiumShow.tsx`): one feature
  at a time on a still stage, moved by opacity and transform (soft focus on a computer only), drawn plainly under reduced motion. Its figures are the shops' own prices.
- The trial is 7 days, card required, one per person, on Silver and Gold, given by RiftCompare's shared checkout, which also tells us when an
  account has had it. This replaces "no trials" (11 December).
- Locked controls lead straight to `/premium`. The signed-out alerts page says what alerts do, what is free and both ways in. One line about
  Premium follows a set alert (and the deals list, where there is one). No new pop-up.
- The collection is free, so it is no longer sold as a Premium feature. `tests/premium-open.test.ts`.

## 2026-12-30 · A card gallery for the next set: Flowing Fists (owner)

"we got to have like a card gallery that has pretty much all the leaks that is formatted in a much nicer way ... and those have to be indexed as
well ... and same with the other card games."

- `/us/guides/flowing-fists-card-gallery`: one guide, the full-width gallery (`components/launch-gallery/`, the same file as Rift's and MTG's)
  under its heading, every tile a real 716 x 1000 picture, filters by type and rarity, a full-screen viewer with the card's text.
- The cards are read daily from TCGCSV by `scripts/launch-cards.ts` (in the chase cards job) into `data/launch/`. The set is `lib/launches.ts`.
- The English list is not out, so Japan's Aura Seeker stands in, every card marked "Japanese print" and the page's first line saying so. A
  Japanese card gives way to the English one of the same name and rarity once TCGplayer lists it. Nothing here is a stolen file: both are on sale or shown.
- One page in Google, the US copy (`guideHome`). No page per card (2026-11-30 stands): a card's link is TCGplayer, tagged `launch-gallery-tcgplayer`.
- Next set: a line in `LAUNCHES`, a guide with `gallery`, and its code in `SET_GALLERIES` for the pre-order page's button. `tests/launch-cards.test.ts`.
## 2026-12-30: Premium in the phone menu opens the page

The live check after the Premium release found that on sites whose phone header has no Premium link, pressing "Premium" in the phone menu
still only opened a list. The owner asked for the page ("if I click on it, it should take me to the page"), so the word is now a link to
`/premium` and only the arrow beside it opens the list (`PremiumMenuList`, `tests/premium-menu-phone.test.ts`).

## 2026-12-30: A free day of Premium for coming back (owner)

Bill: "we need a better loyalty system [...] there should be like a progress bar towards like 1 day of premium, and they can claim it".

- One slim row (`components/plans/DayBar.tsx`) shows the points toward a day of Premium, today's check-in and the claim: on the home page under the
  ads, on the account page and on the Premium pages. 28 points is a day (seven check-ins in a row), one a week at most. The rules live with
  the shared account service (TCGEmpire `lib/loyalty.ts`, DECISIONS.md same date); this site only draws them and keeps no balance.
- `DayBar.tsx` and `day-bar.css` are the same file on every site with accounts; only `day-bar-adapter.ts` differs. Change all of them.
- Nothing opens by itself and nothing is checked in without a press. The page is served with the signed-out row, and every state is as tall.
  The answer is kept in the browser for an hour, so it costs at most one request an hour and only for someone signed in. A dot on the
  account link says today's check-in is waiting.
- Points are never given for pressing an eBay, Amazon or TCGplayer link: Amazon's programme bans it and eBay has not approved it.
- `tests/day-bar.test.ts`.

## 2026-12-30 · No page spotlights the best price or the store that has it (owner)

"we should not have like an area saying like just specifically spotlighting the best price, like buy from, like cheapest at this site [...] It should be like
a non-biased price row where you have all the price rows, and we still just have eBay and TCG Play at the very top [...] I think it should be like global
standard."

- Gone everywhere: a box, sticky bar, button, tile line, answer sentence, FAQ answer, share text or link picture that names one store as the cheapest.
- In their place: "From $X · N stores" and a link to the price rows. On a phone the bar at the bottom says "See all prices" and goes to the rows.
- Kept: the rows themselves with the small Best price tag, paid rows on top, lists of deals on several products, carts and basket plans, price alerts.
- Expect fewer one-tap clicks to stores from the release date: the short cuts to one store are gone. It is not a fault.
- `tests/no-price-spotlight.test.ts`.

## 2026-12-30 · TCGplayer's listings lead every page: down the sides on computers, under the title elsewhere (owner)

"Why are the TCGPlayer ads listings at the bottom of every page. They should be higher up or on the sides." And: "for pages like the homepage where we
already have the ads we should probably put it on the sides."

- **Why they were at the bottom:** on 21 December the side rails and the top banner went off ("too much of us, repels people"), which left only the block
  under each page's content. This entry reverses the rails half of that day; the banner above the title stays gone, and its code with it.
- **Computers with room beside the page: both side rails** are on again, on every page. They stand still (never follow the scroll). On a home page
  they start under the hero and its two shop ads, which already carry the listings there (`lib/use-rail-top.ts`).
- **Narrower (phones, tablets, small laptops): one compact strip right under the page's title** (`TitleAds.tsx`), and no second block below that page's
  content. A set page's strip leads with the set's own products.
- **Item pages on computers:** a smaller photo, so TCGplayer's own listings under it are in the first screen.
- Watch: people leaving after one page, and TCGplayer clicks per 100 visits, against 21-30 December. Undo: `GUTTER_ADS_ON` and `TITLE_ADS_ON`.
- `tests/phone-tcg-ads.test.ts`.

## 2026-12-30 · The Premium page has one order (owner: "the scroll organisation is messy")

Every feature was told twice before the plans, and the plans started more than six screens down on a computer. The page is now, on every site:

- The offer with the price note; "What Premium does"; the four plans; "Not ready for a plan?" (the ways in without one); "Every feature, by plan" with the
  folded comparison under it; the questions. One heading each, one gap between them.
- The scroll show keeps the list of its features in view and changes only what is inside one still card. One feature leaves before the next arrives, and each
  takes about half a screen of scroll. A screen under 620px high, no scripts or reduced motion: plain cards one under the other.
- `PremiumShow.tsx` and `show.css` are the same files on every site (OP Compare's import differs). `tests/premium-open.test.ts` pins the order.

## 2026-12-30 · eBay's ads get the attention TCGplayer's had (owner)

"Why are we sending triple the buy clicks to TCGPlayer than eBay can we fix that pls - get more eBay ads more attention"

- eBay's row was already first in every price list, and most boxes have an eBay listing, so neither was the cause. What was: TCGplayer's listings came first
  in the home page's ads and the "Suggested for you" panel, and eBay's tiles in the quick view and on product pages had no button.
- Each eBay tile there now shows its name, price and a solid "View on eBay" button (`EbayStrip.tsx`).
- eBay comes first in the home page's ads and in "Suggested for you" (`mixStores`, the same file on every card site); the two still take turns.
- The tg1 test ended on 30 December, three days early: half of all visitors saw TCGplayer's row lit up in blue, and eBay's never was.
- No row moved, no price changed, no eBay call was added, and nothing names a cheapest shop. TCGplayer keeps every spot it has: the aim is more eBay
  clicks, not fewer TCGplayer ones. Read both together two weeks after release.
- **The new side rails and the strip under the title carry both shops:** eBay on the left with a solid button, TCGplayer on the right; in the strip they take
  turns, eBay first, and each tile names its shop. eBay's tiles are the listings the daily import holds, with their own prices; with too few, or on a set's own page, the same products as eBay
  searches with no price (`components/ebay-tiles.ts`). No eBay call added, and the strip keeps its height, so nothing moves.
- `tests/ebay-attention.test.ts`.

## 2026-12-30: the quick view says "From $X" too

The no-best-price rule of this day covered the item pages, but the quick view still said "Cheapest price $X <store>" beside the photo. It now
says "From $X" and the price rows name the stores, as on every sister site. `tests/quickview-no-hero-button.test.ts`.

## 2026-12-30 · The price report uses shops' prices only

`/price-report` and its CSV read the US history that includes TCGplayer's price, so the free file gave that price away, against the owner's
29 December answer that free price files hold shops' own prices only. Both now read `store-history.json`. A product is named as the
biggest rise or fall only with five shops behind it, and `CopyCredit` copies the page's name, date and address in one tap.

## 2026-12-30 · Our widgets' credit line is our name, nofollow

Google counts a keyword-rich, followed link handed out inside a widget as link spam, and every snippet we gave away had one ("X price on
DexCompare"). The line under each widget now names only DexCompare, with `rel="nofollow"`, and so does the store badge. It still brings readers; it no
longer asks search engines for anything. Links worth having come from pages people quote, not from widgets.

## 2026-12-30: pages follow what people are searching for (owner: "take a look at google trends and lets target some important keywords")

Google Trends, US, read this day. Searches for the Valentine's Box went from 5 to 100 in two days, ten times those for Flowing Fists, the day its cards and
heart holofoil were first shown. Unova Heavy Hitters was the steadiest riser of the month, and 54 US stores had it.

- The Valentine's Box guide now holds the card list (from PokéBeach, off opened boxes, said so on the page) and what the big US retailers asked, with the day and
  the source. We still read none of those retailers.
- The Flowing Fists gallery is titled as the card list and chase cards people type. Its address is unchanged.
- `CORE_PRODUCTS` (`lib/google-core.ts`): a handful of named products Google may see although the short list's rule leaves them out (no set, or a kind of box it
  skips). Two today. Each still needs three shops with it in stock, and comes out when its search dies down. `tests/google-core.test.ts` caps it at six.

## 2026-12-31 · Three Flowing Fists blisters had two pages each

Found by the weekly catalogue check. "3-pack Checklane Blister Wimpod" is the 3-pack blister: a checklane holds one pack, so the count decides.
"Armarouge & Charcadet" and "Silvally & Type: Null" are the blisters other shops call by the last of the line (`FAMILIES`). Run over every title in
`data/public/offers.json`: those three changed and nothing else. The old addresses redirect to the joined page (`lib/focus.ts`).

## 2026-12-31 · Cases first, and a push for items at US$600 and up (owner)

"More booster boxes and cases need buy click links pls. We need to advertise those. Cases first as well. Big ticket items. One case purchase can reach
out entire day target." Then: "we need a big push for big ticket items worth $600+ like cases and try to get the buy_clicks there and users to purchase
those items."

- **One rule for every shop ad** (`lib/case-first.ts`, the same file on every card site): sealed items at US$600 and up lead, then cheaper cases, a box or
  another product between each; anything past US$4,000 waits at the end. The home page's ads show a case in one shop and a box in the other. "Suggested for
  you" and the browse row follow the same order. It replaces "nobody is met by a US$1,000 case first".
- **"Get the sealed case"** (`components/CaseBuy.tsx`): on a box's page and in its quick view, one slim band between the price history and the price rows, with
  a buy button at eBay and one at TCGplayer. Everyone sees it. The same set's case only; each price is that shop's own, in its own currency, or "See price".
  A price per box appears only when the case's own title says how many boxes it holds. Tagged Ad; never a store row, "the cheapest", an alert or the feed.
- Every case's ad tile says "Case" on the photo, because the name under it is cut off and a US$700 case read as a dear box.
- "Booster Display Case" was read as a storage case, so those cases ranked as boxes (`lib/sealed-rank.ts`). Fixed. So is
  the count: "Vol.2 - Booster Box Case" read as two boxes, and the box price came out wrong.
- eBay's general sealed feed held no case at all, while the cases' own listings were already stored: `lib/ebay-cases.ts` joins them.
- The one-line test cm1, due to start on 2 January for half of visitors, is replaced by the band and never ran.
- No eBay call was added and no price changed. Read it by `buy_click` / placement `case-buy` and tier `case`, mid-January.
- `tests/case-first.test.ts`, `tests/case-buy.test.ts`.
- **Round two, the same day (owner: "the big push for this shouldn't just be for TCG prices, but for all of our TCG websites"):** "Cases" is a way in under
  the home search and, where three real cases can be bought, the first board of "See what's moving"; the cases list and a set's page open with sealed cases, each
  with its own eBay and TCGplayer button and tag. US$600 and up first, then what most stores have; none past US$4,000; with none to buy, nothing is drawn.

## 2026-12-31 · The leaderboard bar follows "cases first" too (test lb1, day one)

The "one rule for every shop ad" above left one ad behind: the leaderboard bar still put cases last. It now leads with the page's own set, its case
first and a box between each, then the most popular in the same order; past US$4,000 waits, and a case's tile says "Case". Both of lb1's shops change
in the same release, a day into a fourteen-day test, and TCG Prices' bar already did the same: the arms stay comparable.
TCGplayer's ad pool (the 36 most looked-at products) held no case at all, so the bar and "Suggested for you" could only show eBay's:
`/api/ad-tiles` now also answers `cases`, the popular sets' own. `tests/leaderboard.test.ts`.

## 2026-12-31 · Edit values, and a pack that opens like a pack (owner)

"There should be like a little button where it says like edit values, like where you can edit like the odds and stuff, and adjust the calculators based on
people's own odds. Even though we have the defaults"; "make it feel like a real pack opening experience."

- `components/rip/` is ONE kit, the same files on every site with a pack opener (first copy: `compare-empire/ripthebox`; change it there first). This site's part is
  `lib/box-ev/rip.ts` (rates, cards, prices) and the colours on `.rip` in `globals.css`.
- `/box-value/<set>`: "Open virtual packs" under the answer. A box of packs, a foil pack you tear by swiping, cards turned one by one, a hit kept face down until pressed.
  Sound, Fast and Motion are switches; reduced motion turns the 3D off. The wrapper is our own drawing, never The Pokémon Company's art. A game: nothing to pay, nothing to win.
  Its cards load only when it comes near the screen (`/api/opener/<set>`, held by the CDN).
- **Edit values** on the same page: the rate of each rarity, packs, price paid, smallest card worth counting, what cards sell for. The counted rates stay the defaults, sit
  beside every changed value and come back with one press. Kept in the visitor's browser per set, one set of odds for the box and the bundle. The defaults did not change.
- A rarity nobody has counted still adds nothing and is still named as left out; it is not offered as a value to edit, because we have no rate to start from.
- `tests/pack-opener.test.ts` (the opener's average is the page's own, for every box and bundle), `tests/rip-kit.test.ts` (the same file on every site).

## 2026-12-31 · The collection opens as a binder (owner)

Bill: "for the collection as well, I kind of want it to like, feel like a binder ... You can kind of like click on a button and it opens it as a
binder and like makes it look nice." `/collection` has an "Open my binder" button: a cover that opens, pages that turn by drag, arrow or key, nine card
pockets or four box pockets a page, set tabs, and a card that comes out of its pocket with its links. The list below is unchanged.

- `components/binder/Binder.tsx`, `binder.css` and `lib/binder.ts` are the same files on all 11 card sites with a collection: change every copy. `binderItem` in `components/vault/VaultView.tsx` hands it the list the page already drew;
  the binder fetches and prices nothing of its own.
- It never opens by itself. Motion is transforms only, no blur or mask (they lag phones), and off for reduced motion. The phone's Back button closes it.
- A sheet's `z-index` is React's: a drag must put its own value back, never "", or a sheet let go half way drops under the pile.
- Event `binder_open` (items). `tests/binder.test.ts`.

## 2027-01-01 · The product you last looked at, in place of "Suggested for you" (owner)

Owner, on the "Suggested for you" panel's read: "Find a better way to show these ads then that you think will actually get clicks". The panel
opened itself about 1,349 times on DexCompare, MTG Compare and RiftCompare from 29 to 31 December and got 8 clicks, while half of all paid
clicks on Dex and MTG came from listings of the very product a visitor had open. So the panel is gone from these three sites, and one slim bar
at the foot of the screen shows the product they just opened (quick view closed, or product page left) with its own eBay and TCGplayer price.

- Rules: `lib/last-looked.ts`; bar: `components/LastLooked.tsx` (both the same file on the three sites); each site's product:
  `components/LastLookedBar.tsx`. Nothing opened, nothing shown. It goes once they click through to any shop, after three hours, or for the
  visit after two presses of ✕.
- Never on a product page, over a dialog or another prompt, while typing, on one of the page's own buy buttons, or for Premium. No timer, no
  lock, no Amazon, no server HTML.
- An eBay price is a held listing's own; without one the button is a search and says so. No price from either shop, no bar.
- It is a judgement, not a tested result. Event `looked` {k: shown|click|open|close, v: "<site>:l1-<shop or bar>:<phone|desk>"}; buy clicks
  carry placements `looked-ebay` and `looked-tcg` (a held eBay listing keeps the import's own customid, so count that button by its placement). Read about a week after release; if it earns no more than the panel did, take it off.
- "We found this cheaper" (2026-12-28) lives on in it: a product opened on an earlier visit that a listing now sells clearly under the shops is
  shown with "N% under shops".

## 2027-01-01: the side ads are off; the listings lead from under the title (owner)

Owner: "are the ads on the sides doing anything? if not we can get rid of them".
- They were not. From their return on 30 December to 1 January (under two days, over New Year) the side rails took 4 of about 720 computer buy
  clicks on DexCompare, MTG Compare, RiftCompare, OP Compare and TCG Prices together. In two weeks of December they made A$128 on five orders, A$117
  of it one order.
- `GUTTER_ADS_ON` is false on every card site (`components/GutterAds.tsx`). The strip under a page's title (`TitleAds`), eBay and TCGplayer taking
  turns, now shows at every width, where wide windows used to hide it. Home pages keep their hero and browse ads.
- The rail's code stays, unused, so the switch can go back. `tests/phone-tcg-ads.test.ts` pins it off.

## 2027-01-01: The region row is on the phone home page (owner)

Owner: "On mobile phone we should include the region switcher on the home page to pick a region".

- It replaces the phone rule that hid the row (26 November and 21 December, to cut clutter above the products): one line under the
  search, flag and code, every region in view, no second row and no sideways scroll.
- `globals.css` `region-strip` is the same block on every site; the header keeps its own region menu. Nothing changes at 640px and up.
  `tests/phone-region-row.test.ts`.
- The UAE's tiles had no flag: drawn now (`Flag.tsx`).

## 2027-01-01: Shops and TCGplayer are read eight times a day, not four

Owner: "can we update our price that are not ebay prices twice as frequently as currently pls? expecially tcgplayer".

- `dexcompare-sealed-import.yml` gains four runs (05:47, 11:47, 17:47, 23:47 UTC) between the four it had. TCGplayer's own search is read live each time.
- The added runs put prices live and never release: one build a day stays (20:47 UTC). They skip Amazon's search and the Discord feed, whose
  limits are counted by the day. No eBay call is added: this job holds no eBay key.
- eBay's import shares the concurrency group and only one run can wait, so a waiting eBay run can now and then be replaced; the next one catches up.
- The pages' own words about how often prices are read stay as they are (they promise less than this) until a week of runs shows what GitHub's
  late scheduler really delivers.
- Undo: delete the one cron line. Watch Vercel's cost: each price change makes the CDN draw the pages again.

## 2027-01-01: The launch alert stands where launch readers land (owner: "yep lets do all of these then")

The offer he answered: a bigger "alert me" sign-up before the 29 January launches, so visitors come back.

- It stood only on the pre-order pages: three sign-ups from 18 December to 1 January. The row follows the Elite Trainer Box; the pre-order page
  still offers the booster box too.
- It is now also one slim row, with one email box, on the home page under "See what's moving" (from 45 days before the street date), at the top of a
  guide about a coming set, and on that set's page just above its product list (under it, a phone had 5,900 px to scroll). Never above the prices, never floating, never a pop-up.
- Same alert, same promise: one email once a store has the box in stock after release, never for a pre-order. From release day the rows go and the
  pre-order page keeps the form.
- `place` on `launch_alert_submit` and `alert_created` says which spot earned the sign-up. Read 15 and 29 January; a spot with none goes.
  `tests/launch.test.ts`.

## 2027-01-01: Silver's next price rise is 1 March 2027, and product pages say what Premium does (owner)

Owner: "lets get more people to pay for premium. Also the prices should have increased by now. Can we schedule the next price increase for
March 2027 please?" He set the month; the figures and the day are ours, and the 1 January rise (to US$5.99 / 49.99) did happen on time.

- From 1 March 2027, 00:00 Sydney, a NEW Silver member pays US$6.99 a month or US$59.99 a year, and a Month Pass is US$7.99 (it must cost more
  than a month of the plan). Gold, Diamond and the other passes stay. Nobody already paying is re-priced.
- It happens by the clock, with no release that day: `lib/plans.ts` (the same file on every site). RiftCompare's checkout charges for this site by the same clock.
- The note about it shows from 1 to 28 February only. Two months of "going up soon" is noise, and January already has the New Year offer.
- Why so few paid: the plan page sells, but hardly anyone saw it (RiftCompare 42, MTG Compare 33, DexCompare 28 visitors in two weeks). Most
  visitors only see a product page, so one quiet line sits under its price rows (`PremiumLine at="item"`). Never above a price, no pop-up, gone
  for a member.
- `premium_press` in Vercel counts a press on any Premium link, with where it was. Google's count misses visitors who refuse its cookies.
- Read two weeks after it goes live: presses, visits to /premium, checkouts. No presses on the line, and it goes. `tests/premium-item-line.test.ts`.

## 2027-01-01: Hidden from Google no longer means hidden from Brave and Claude

Owner, 1 Jan: "we need to capture all of these AEO opportunities". A page held back from Google alone carried
`<meta name="googlebot" content="noindex, follow">`. Brave, one of the indexes Claude answers from, has no sitemap or IndexNow: it meets
pages through its own browser, and that code (`brave/web-discovery-project`) throws away a page when the letters "noindex" stand anywhere
in its `<head>`, without asking which engine they name. Read live the same day: 7 of 9 pages sampled from the full list carried it, every product page among them.
The tag now says `none`, Google's documented short form of `noindex, nofollow`. Google's answer is the same, the page stays out; the only
difference is that it no longer follows that page's links, and the pages we want in Google are linked from the home page and the
sitemap. Not a header (`X-Robots-Tag: googlebot: noindex`): we could not confirm that Bing reads the name in it. Brave still has to meet
each page, so this opens the door and promises nothing. Undo: write `{ index: false, follow: true }` back.

## 2027-01-01: The March rise is 30%, and it is said now with what waiting costs (owner)

Owner: "we should make this price rise quite significant as well. We should make it like a 30% price rise. ... it's called cost of delay. So people are
more incentivized to pay for something now if there is a cost for the delay", and "maybe we should say like, we'll be increasing the price every 3 months,
every quarter". This replaces the figures and the February start in the entry above.

- From 1 March 2027, 00:00 Sydney, a NEW Silver member pays US$7.79 a month or US$64.99 a year (30% more on both), and a Month Pass is US$8.99 (it must
  cost more than a month of the plan). Gold, Diamond and the other passes stay. Nobody already paying is re-priced.
- The note on the plan page shows from now until that day: today's price, the March price and day, and what waiting costs over a year (US$21.60 on the
  monthly plan). One quiet line, no countdown, no pop-up. Its figures are worked out from the prices (`RISE_HEADLINE`, `RISE_LINE`).
- It says the price for new members goes up every three months. That must stay true: the next rises are due 1 June, 1 September and 1 December 2027, and each
  is set before the one ahead of it happens. If a rise is ever skipped, take the sentence out the same day.

## 2027-01-01: Members: one tap after sign-up, what changed on the home page, a member mark on buy clicks (owner)

Owner: "we need a better strategy for our users now that we have 1300 accounts", then "Go with all of this" to the plan. Of 1,302 shared accounts 58% were only
ever active on one day and 21% have anything saved; of those with something saved 58% were back a week or more after joining, against 26%
of the rest (a link, not proof). DexCompare's part:

- **After sign-up:** an account with nothing saved opens `/account` on the products it was just looking at, each with "Watch price" and "I own this"
  (`JustLooked first`). Those sent back to the giveaway or to an empty `/watches` get the same: their own two newest products lead the three
  picks (`ownFirst`). Inline, never a pop-up.
- **Home:** "Better since you last looked" (`account/SinceHome.tsx`), up to three products that fell in price or came back, for signed-in members only. It was on
  `/account` alone, and returning members land on the home page. Drawn only while its place is below the screen, so nothing moves; seen only once on
  screen. Rises stay on `/account`.
- **Buy clicks:** `buy_member` {k: member | visitor, placement} beside each `buy_click`. Yes or no, never who. Until now nobody could say whether members buy more.
- **Regulars:** after today's check-in, someone on a 5-day streak or with 50 points sees "What should we build next?" in the row's small line, until they
  open it. Their notes arrive as `/feedback/regular`.
- Not done on purpose: no email to the quiet accounts, no reward for pressing a shop link.
- Read at the end of January and February: half of new accounts with something saved, and 250 active a week (162 on 1 January). `tests/member-plan.test.ts`.

## 2027-01-01 · Two collector tools: what is my card worth, and set checklists with the cost to complete (owner)

Owner: "Like we need to be offering more valuable resources for Pokemon".

- `/<region>/tools/card-value`: the number printed on the card finds it (`byPrintedNumber`, `lib/set-cost.ts`). BOTH halves must match: the card
  search ignores the total, so "4/102" gave every card numbered 4. The photo confirms it, each printing has its own price, and a list adds up.
- `/<region>/tools/set-checklist`: tick, print or copy a set's cards, with what the rest costs, and a table of what every numbered set costs.
  Three totals: the main set, secret rares too (one of each, the cheapest printing), and a master set. A card with no recent sale is counted
  beside the total, never given a price. Promo lists, trainer kits and the Classic box (several decks numbered from 1) are not in the table.
- Prices are TCGplayer's market price in US dollars, never converted. Lists stay in the visitor's browser. The set is picked by a hash, so the CDN
  keeps one page. The set files and answers are `/api/cards/set/<slug>` and `/api/cards/find`, kept a day by the CDN. `tests/card-tools.test.ts`.

## 2027-01-01: Card price pages open to ChatGPT, Bing and the rest; still closed to Google

Owner: "I think we aren't doing much in terms of Pokemon" and "Keep growing it still". The 28,848 card price pages (25 Dec) were `noindex` for every engine and
no AI assistant sent them a visitor from 26 Dec to 1 Jan, while TCG Prices' equal pages, open to other engines since 22 Dec, got 9 to 20 a day.

- **Who sees what** (`cardHidden`, `lib/card-prices.ts`): the hub, the set lists and a card worth US$20 or more (about 6,000) are hidden from Google by name
  only. A cheaper card stays `noindex` for everyone, and a list's link to it is nofollow. `CARD_PAGES_IN_GOOGLE` stays false and `/sitemap.xml` lists none.
- **Who is told:** `/all-pages.xml` (IndexNow: Bing, which Copilot reads) lists the hub, every set list and cards of US$100 or more (about 1,800), last in line.
- **What they read first:** one sentence under the title with the card, set, number, TCGplayer's market price and the day (`cardAnswer`); an assistant's
  index keeps about 200 characters after the title.
- **Ways in:** a sealed set's page and the chase-card tables link to "Every card's price", matched by the set's exact name or not at all.
- **Cost:** ExaSearchBot and Meta's crawlers keep off the single cards (`app/robots.ts`), as on TCG Prices.
- **Read 11 to 15 January:** AI visits to `/card-prices` (0 a week before). If Vercel's cost rises and no one comes, raise `CARD_OPEN_MIN_CENTS`.
  `tests/card-prices.test.ts`, `tests/robots-ai.test.ts`.

## 2027-01-02: TikTok's tracking code, for visitors from our TikTok ad only (owner)

The first TikTok ad (1 January, A$39.84 spent) aimed at page loads and got them: of 120 sampled phone visits 9 scrolled or tapped, against about three in four
normally, and no buy click carried a TikTok referrer. Owner picked "Pause and aim at buyers": TikTok can only look for buyers if it hears which of its visitors pressed a buy button.

- `lib/tiktok-pixel.ts` loads TikTok's script only in a tab that landed from a paid TikTok link. Everyone else's page is the same as before: no request, no
  cookie. Off under Global Privacy Control and in European time zones. The privacy page says so while it is on.
- TikTok optimises for its standard events only, so a buy button is sent as `InitiateCheckout` and an opened product as `ViewContent`. No price, name or search words.
- Undo: empty `TIKTOK_PIXEL_ID`. Take it out if we stop advertising on TikTok. `tests/tiktok-pixel.test.ts`.

## 2027-01-02: The free day leads to a plan, and a padlock is one press from the free trial

Bill, 2 Jan 2027: "I like the retention idea ... check in to get like a day of premium. But we also want to try to get more people to pay for
premium because that's our stable source of income ... do everything in our power to, you know, get people to pay for premium."

- **A free day that ends somewhere.** While an earned day or a pass is on, the check-in row names its end and, once today's check-in is done,
  offers "Keep it" with the price after the free days, straight to checkout. When it is over one quiet link stays until the next one opens. The
  member's own Premium page has the same button at its top. Checkout already took these members, with the trial; no page had told them.
- **One press from a padlock.** The offer under a locked chart range starts the free trial itself (`plans/trial-start.tsx`), with "See plans"
  beside it. It used to open /premium, where the same button waited. An account that has had its free days is no longer told "7 days free" there.
- **Nothing more is given away.** The day still takes 28 points, one a week, never for a member on a plan. No pop-up, no email. Presses are
  counted as `nudge:free-day` and `gate:price-history`. `tests/keep-the-day.test.ts`.

## 2027-01-02: TCGplayer first, eBay second, Amazon third (owner)

Owner: "If there was a priority, it would be number 1 TCG Player, number 2 would be eBay, and then number 3 would be Amazon ... make all the
changes you need." This replaces every older "eBay first" and "cheaper of the two on top" rule (27 October, 6 and 17 November, 30 December).

- One order wherever the three sit together: the pinned rows above the shops, the strip under a page's title, the home page's ads, the sealed
  case offer, the "last viewed" bar, the quick view and the item page. The strip and the home ads still take turns; TCGplayer has the first.
- On a phone TCGplayer's listings now come before eBay's in the quick view and on item pages. A computer keeps the two columns (TCGplayer
  left, eBay right).
- Unchanged: shop rows stay sorted by price, the Best price tag stays on the real cheapest, paid rows keep their small Ad tag, and no Amazon
  in strips or pop-ups.

## 2027-01-02: Local events near you (/events)

Owner: "we should probably have events on our individual compare websites ... happening like locally within the region".

- One page, `/events`: what local shops run, by region, state and day, with the price, the ticket link and a calendar file, then the big events where the
  organiser has published dates. No page per city or event: those would be thin.
- The list is the shops' own tickets, read once a day for every site by `Specifxx/tcgcompare` (`events.yml`, its `events` branch); this site copies its game's file
  (`scripts/events-sync.ts` to `data/events.json`) and visits no shop. The publisher's event finder is linked, never copied.
- Big events are typed by hand in `src/content/major-events.ts` with the page that says each date. A list over seven days old is hidden.
- `lib/events/kit.ts` and `components/events/` are RiftCompare's, the same on every site but `adapter.tsx` and `look.ts`. The ops checks are on tcgcompare and TCGEmpire.
- One address for every region (`/events`, not `/us/events`): the reader picks the region on the page, so there are not seven near-copies.

## 2027-01-02: Single cards are half the site (owner, pokeprice.gg)

Bill, sending pokeprice.gg: "we should definitely expand dex compare so that it's copying like the strategy that these websites use. So dex
compares shouldn't just be like a sealed product website ... and also get those positions indexed."

- **How that site works:** about 20,800 English cards in 177 sets, a page a card, a set and a Pokémon, prices that are mostly TCGplayer's
  market price read in bulk once a day, and live eBay listings that can be days old. We already hold the same bulk file daily
  (`scripts/card-prices-import.ts`), so nothing here spends an eBay or TCGplayer call. Design and words are ours.
- **New pages:** `/card-prices/pokemon` (A to Z) and `/card-prices/pokemon/<name>` (every English card of that Pokémon, dearest first).
  `lib/card-pokemon.ts` reads the Pokémon from the card's name; names and families are `content/pokemon-species.ts` (PokeAPI). A list with
  under five cards, or none worth US$20, is hidden from every engine.
- **Card pages** show the week's move (`data/card-prices/week.json`, written by the next import) and the Pokémon's other cards.
- **Home pages:** a "Single cards" board in "See what's moving", one row of Pokémon, and a way in. The phone menu has a "Single cards" group.
- **Google (`lib/card-google.ts`):** about 40 lists join the short sitemap: the card hub, 24 Pokémon and the sets of the last 24 months plus
  four evergreen ones. By name, size and release date, never by price. Off switch `CARD_LISTS_IN_GOOGLE`. The ~20,000 single-card pages stay
  hidden from Google (`CARD_PAGES_IN_GOOGLE`): opening them in bulk while Google leaves Dex out is the scaled-content pattern. Decide after
  the 24 January read, in small batches, dearest first.
- **Overlap to settle then:** TCG Prices' `/singles` also shows Google Pokémon cards. Under "one site per game" one of the two should stop.
- The card search box and `/card-prices/search` are a separate change (another branch).

## 2027-01-02: Retailer guides, a release timeline and a market page

Owner, about cardwatch.com.au and cardwatch.net: "it has the product releases, like a timeline that's really really cool ... market intelligence ... Like we don't
have the retailer guides ... mainly for the UK, and mainly for the the US ... copy whatever they're doing well and integrate it into our websites, and improve our SEO as well."

- **Nine retailer guides** (`src/content/guides/retailers.ts`, `retailer-kit.tsx`), first on /guides: how each chain sells Pokémon cards, step by step, then what
  other shops have in stock today. Every rule carries the page it came from. A rule without a checkable source is left out, and so is any rumour of a drop day.
- Each guide exists only in the countries the chain sells in, and Google is asked to read one address of each (the UK ones on /uk).
- **/releases is a timeline:** sets and boxes together by month, with photos, a countdown to the next set and jump links.
- **/market is new:** what got cheaper or dearer in a week, set by set. It counts shops' own prices only, never TCGplayer's, eBay's or Amazon's, and only the free
  seven days. It says what prices did, never where they go. Hidden from search in a country with fewer than three sets to show (`MARKET_THIN`).
- The text and design are ours: nothing was copied from CardWatch, and no chain's logo is used. `tests/market-timeline.test.ts`, `tests/guides.test.ts`.

## 2027-01-02: The search box finds sets and card numbers

Owner, on mydextcg.com's search bar: "if you like search a set or a card number, like the search bar should also still work as well."

- The box lists the sets the words name ("obsidian flames", "blb"), then sealed products, then single cards, then "See all N cards". A printed number ("199/165", "fdn 101") finds
  the card; a mistyped name is put right and the page says what it read. Enter goes to the card results when only cards match.
- `lib/card-find.ts` (set names, codes, mistyped words) is the same file on DexCompare, MTG Compare and the sealed card sites; change all of them.
- The words typed go to this site's own card search only (one CDN copy per query), never anywhere else.
- `tests/card-find.test.ts`, `tests/card-suggest.test.ts`.
- A Pokémon's name offers the list of its cards (`/card-prices/pokemon/<name>`) when that list is one search engines may read.

## 2027-01-02: TCGplayer, eBay and Amazon always lead, one "View deal" button

Owner: "even if there isnt any ebay price there should be a link - check on ebay"; "ALL OTHER VIEW DEALS SHOULD BE GREY - BUT THE EBAY AND TCG PLAYER AND AMAZON ONES
ARE GREEN"; "even if the price is under the ebay barrier, we should still have some ebay ads and the ebay price row - just not using the API". MTG Compare was his model for the quick view.

- Every price table and quick view opens with TCGplayer, eBay, Amazon. With no price the row is a tagged search, "Check on TCGplayer / eBay / Amazon", and shows no number.
- With no eBay listing stored, the eBay block shows tagged searches for this product and its set's others (`searchTiles`, `components/EbayStrip.tsx`). No API call was added.
- One wording and two colours: "View deal", green (`.btn-buy`) for the three, grey (`.btn-store`) for every other store, the cheapest included. This ends the filled button on the
  cheapest store, the "Buy now" and "Go to checkout" wordings and the rule that left Amazon's row out of some product types.
- Card pages have the three rows too, and Pika Compare (`apps/pikacompare`) follows the same order and colours.
- Amazon's row shows a number only when Amazon's API gives one. Singapore has no Amazon programme, so no row there.
- `tests/ebay-offer-row.test.ts`, `tests/amazon-button.test.ts`.

## 2027-01-02: My collection works like RiftCompare's, and is one tap away (owner)

"WE NEED TO IMPROVE THE COLLECTION TO BE SIMILAR TO HOW RIFTCOMPARE DOES IT ... WE NEED TO BE ABLE TO QUICKLY NAVIGATE TO IT AS WELL".

- The page: value today with this week's change, "Since you bought" (an item's paid price can be typed in), "What moved this week", a search that
  adds without leaving the page, then a picture of everything owned, dearest first.
- The way in: a Collection link in the header (icon from 768px, the word from 1440px, where the row has room), the phone's bottom bar, the menu.
- `w` in `/collection-prices.json` is the price a week ago on the SAME basis as today's, or absent. A price with no such record (often
  TCGplayer's own low) says nothing rather than comparing two different kinds of price; a change over 3x is a wrong listing and is left out. The
  week's total is said only when the items it covers are at least half of the value.
- `lib/vault-board.ts`, `components/vault/VaultBoard.tsx`, `board.css` and `CollectionHeaderLink.tsx` are the same files on nine card sites
  (Dex, MTG, TCG Prices, Gundam, Lorcana, YGO, Cyberpunk, Fab, SWU): change all nine. `tests/vault-board.test.ts`.
- Single cards can be owned too: "I own this" on `/card-prices/<set>/<card>`, valued by `/api/cards/prices/<set>` (TCGplayer's market price, CDN cached).

## 2027-01-02: No page draws its TCGplayer and eBay strip at the bottom any more

Owner: "why is the tcgplayer ad still at the bottom for some pages".

Cause: on 30 December the strip went under the title page by page, on lists, sets, guides and tools. A page not given it still fell back to the layouts' block under the
content: the collection, the shortlist, alerts, the giveaway, the forum, charts, the price report, guides, card pages and the sale pages.

- Each has `TitleAds` under its title, and both layouts' blocks are deleted, so nothing can fall back to the bottom.
- No strip, because their words come first: legal and trust pages, sign-in, forms and the plans. The list is in `tests/phone-tcg-ads.test.ts`, which fails on any new page
  that has neither the strip nor a place on it.
- Home and product pages are unchanged: they lead with TCGplayer's and eBay's own listings.

## 2027-01-02: Three collector guides and the first monthly price record

The rival Pokémon sites win collector questions (rarity symbols, fakes, condition) and dated posts from their own prices. Added `pokemon-card-rarity-symbols`,
`how-to-spot-fake-pokemon-cards`, `pokemon-card-condition-guide` and `pokemon-sealed-prices-december-2026` (US in search, a record: never refresh its figures).

- Prices inside the three guides are live, from `data/card-prices` (`src/content/guides/card-market.ts`). The December post compares the two ends only; the chart
  between them stays Premium.
- Guides may link a grading or condition help page without `sponsored`; `tests/guides.test.ts` lists the two allowed.
- No card pages were added to Google. That waits for the 24 January read.

## 2027-01-02: 88 more UK and EU shops

Owner: "can we get some more eu and UK stores on our websitre please?"

DexCompare gains 40 UK and 48 EU shops (`src/data/stores.json`), from one sweep of about 1,500 shops for all the card sites. Each was asked through this site's own
reader and had at least three products of ours in stock, in pounds or euros.

- Left out: shops under three months old, under a year old with no second sign of life, with no contact details, that take crypto only, that only hand
  over at a counter, or that are a second address of a shop we list. A shop that refused us was not asked again.
- English product only, as before. A euro-priced shop whose unmarked titles mostly mean German, French, Spanish or Italian boxes was left out of this
  site: our readers can't tell those from English ones. No matching rule was changed.

## 2027-01-02: Korea, a four-week test region made of US stores that post there

Bill asked for China, Japan and Korea regions, then picked "Trim Singapore and test Korea". Korea had 134 buy clicks from 25 people in the four weeks to 1 January, all
on the US pages; Japan 18, China 35. Korean shops sell Korean-language boxes, which are other products, so `/kr` is not a list of Korean shops.

- **Which stores:** each US store's own checkout was asked what it costs to post up to six items to Seoul (2 January). 53 of 281 quoted every one of them and are in
  `src/data/ships-abroad.json`; stores that quoted only some are left out. Typical postage is US$20 to 55, shown on each row.
- **How:** `src/lib/ships-abroad.ts`. Each store has a mirror (`<store>-kr`) that is not in `STORES` or `SOURCES`: nothing is read twice and no count holds a store
  twice. The export copies the US rows. Comparisons between markets use `OWN_PRICE_REGIONS`, which leaves Korea out because its prices are the US ones.
- Prices stay in US$. A product no such store lists keeps its page, with TCGplayer's and eBay's rows. No Amazon.
- Like Singapore and the UAE, `/kr` is in no hreflang set and Google is not asked to read it. Visitors on Seoul time move from a US page to the same page under `/kr`
  (`unlisted` in `lib/region-boot.ts`); crawlers never do.
- **Read about 30 January 2027:** keep it only if at least 50 people in Korea click to buy in four weeks. To end it, 301 `/kr/*` to `/us/*`.

## 2027-01-02: The home page shows the rest of the site in moving tiles

Owner: "can we also copy some of the homepage animations that https://dextcg.com/#features and put it on our card engine for all our tcg websites?"
Only the idea is taken (feature tiles whose pictures move as you scroll): no code, picture or wording of theirs.

- `components/home/MovingTiles.tsx` (the same file on the eleven card sites) sits under the price story, low on the page: two drifting rows of real products, an
  alert on a real box, a collection filling up, the same box in each country at its own price, and a card under the scanner. Every picture and price is today's data.
- The pictures follow the scroll (CSS view timelines, transform and opacity only), so a fast scroll plays them faster and skips none. Without support for that, or
  under reduced motion, every tile simply stands finished. No words are ever hidden. `tests/moving-tiles.test.ts`.

## 2027-01-02: A card scanner page (/card-scanner)

Owner: "can we have a page for our card scanners on each website and make it cool and scroll animations just like how https://dextcg.com/#pricing does it".
It is on the three sites that have a scanner app: RiftCompare, DexCompare and MTG Compare.

- `components/scanner/*` is the same on the three; the words, cards and links of each are in `scanner-site.ts`. The screens are our own app's.
- It says "Coming to iPhone" until the app's number is in `lib/app-store.ts`; then the App Store badge takes its place. It never claims an accuracy figure.
- The pinned phone uses the home page's stage (`use-moving-stage.ts`): a fast scroll plays the steps quicker and leaves none out. `tests/scanner-page.test.ts`.
- The cards in the drifting rows are real ones with no price on them. When the app changes, take new screens (`public/img/scanner`).

## 2027-01-02: small region switches where prices are read

Bill: "there should be some more small areas that helps the users switch regions in our websites". The header and the home page had the switch; someone who
landed on a list, an item or a quick view had to scroll back up for it. `src/components/RegionLine.tsx` is one line, a flag and the region's name with the browser's own
menu behind it, and it now stands on lists, by the price rows, in the quick view and in the footer wherever one was missing. It is 32 files here.

- The choices are the site's own `REGION_LIST`: a region added or closed changes every switch with no edit.
- It uses the header's own way of switching, so the pick is remembered and the page reprices or moves to the same page in that region.
- Never a pop-up, a banner or a heading, and no price is converted. 32px to the eye, 44px to a finger.

## 2027-01-02: the ads nobody pressed show the visitor's own product

Owner: "Find a better way to show these ads then that you think will actually get clicks"; then "big issue - we need to fix this", on falling buy clicks. Over two
weeks the listings of the product on screen (quick view, product page) got about one click in 25 showings. Ads of other products got about one in 200 or none: the
home hero, the two cards under it and the two bare buttons in the search results. So those three now show live listings of the product the visitor is looking for.

- `components/own-listings.ts`: TCGplayer's price and eBay's held listings of one product, from `/api/quick` and its own eBay feed, picked as its price table picks
  them. No eBay call, no estimate, never Amazon, never a stale row. The "last looked at" bar reads through it too.
- Home hero: the newest product this browser opened, TCGplayer's price on one side and eBay's on the other. The two cards open with its other listings and the other
  products opened. Nothing opened: the case and the box as before (cases first, 2026-12-31). The boxes keep their height while the prices are read.
- Search results: the first two results' own listings in place of the two search buttons, which stay for a search whose products neither shop sells.
- "Goes with this" (gw1) ends by itself on 4 January with no click and is not replaced: the product's own listings already lead its page.
- Same placement ids, so before and after compare. Read 16 January: under one click in 100 showings on a surface and it goes. `tests/own-listings.test.ts`.

## 2027-01-02: Visitor counting starts when a person does something

Bill: "whats going on today? This is a huge issue can we fix please? I cant sustain this amount of cost"; "make sure you fix the other sites too". On 1 January a fleet of
robots running real Chrome opened some 200,000 TCG Prices card pages; each fired paid Vercel Web Analytics events, US$25 in a day. Of its sampled visits 73,000
loaded a page and 177 ever moved a mouse, scrolled, tapped or typed.

- `components/HumanAnalytics.tsx` and `lib/human-visit.ts` (the same files on every site) load Vercel's script only at the first real tap, key, scroll or mouse
  move. What came before (the page view, its source, test exposures) is held and sent then. A tab sends at most 300 events.
- Nobody is blocked and no link, tag, price or page waits for it. A person who leaves without touching anything is no longer counted, so visitor numbers step down
  on the day this goes live; buy clicks do not. Compare rates across that day with care.
- `tests/human-analytics.test.ts` fails a bare `<Analytics>`.

## 2027-01-02: the visitor counting fix went out at once

Owner, 2027-01-02: "make urgent releases just in case our other sites get flooded tomorrow". So the change that makes visitor counting
wait for a real person was released out of turn, with `[owner-now] [urgent] [deploy]`, instead of riding the next price release. That yes
covered this one release only.

## 2027-01-02: Vercel counts buy clicks only

Owner: "I only care about the buy-click events really. So can we remove all of the useless analytics across all of our websites so that it's only the
buy-click events that are showing through Versal analytics?" Vercel bills every page view and event, and buy clicks were under 2% of them.

- `lib/human-visit.ts` `KEEP_EVENTS` (`buy_click`, and `buy_product`, the same click with its product named) is the whole list. `guardCalls` stands in front
  of Vercel's `window.va`, so every other `track()` call is dropped in the browser and costs nothing; the calls themselves were left in the code.
  `COUNT_PAGE_VIEWS` is false: page views and visitors are no longer counted. Turning it on counts people who did something again.
- A server-side `track()` would skip that gate, so there is none (`tests/human-analytics.test.ts`).
- What stops: visitor and page view numbers, A/B test results (they need the "seen" event), visit steps, page speed, AI referrals, search words, ad views.

## 2027-01-02: Premium leads with the price lock

Owner: "Please make it clear that the prices are locked in for premium and it wont go up if you pay today when the prices go up"; "this is a big
selling point". The promise was the last clause of a small grey note.

- Under the plan page's main button there is now one plain box (`components/plans/PriceLock.tsx`): the lock first, then the March rise and what
  waiting costs. Each paid plan says its own price is locked in, and so do the padlock offers.
- It always names the normal price, never the New Year one: that 20% lasts a year, then the joined-at price applies.
- What is true in the billing: a running plan stays on the price it was bought at, monthly or yearly. Changing plan or billing, or cancelling and
  joining again, takes that day's price, and a pass is paid once and locks nothing. The page says so under "Will my price go up?".
- So never move a member's running plan to a dearer price: the page promises it. The dated box goes by the clock on 1 March 2027; the lock stays.
- `tests/price-lock.test.ts`.
