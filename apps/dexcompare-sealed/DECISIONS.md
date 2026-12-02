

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

## 2026-12-02: A budget shopper with a Deal Score whose formula is on the page

From the pokeprice.gg copy brief (Bill, 2 Dec): pick a budget, a risk level and a type, get a short hand of products with a score and a
reason. DexCompare is sealed-only, so "risk" is defined as the evidence behind a price (Safe: in stock at 3+ stores, Balanced: 2+,
Moonshot: anywhere), never a forecast. The Deal Score (lib/budget.ts) is out of 100: 70 points for how far the cheapest price is under
the median of the stores in stock (30% under or more = all 70; no median = none), 30 points for stores in stock (5+ = all 30). The formula
is printed on the page. Discovery only: no outbound link, no ad, nothing stored; at most 300 compact rows go to the browser. Indexed
only where the tools index is (US, AU). Not done from that brief, on purpose: card-page items (no singles here), graded prices (none).
