// THE TEST KIT (owner, 2026-12-03: "we need to do some more A/B testing on these major areas: revenue (ads / Premium), growth
// (buy clicks, analytics, visitors), retention"; DECISIONS.md "The test kit"; plan: strategy/ab-programme-2026-12-03.html).
// The same file runs on DexCompare, MTG Compare and TCG Prices (only the `send` import differs), so a test is a line in XP_TESTS
// and the goals are counted for it by themselves.
//
// HOW A TEST IS DRAWN. A coin per test, in the visitor's own browser (localStorage `xp-<id>`), tossed by XP_BOOT_SCRIPT in <head>
// BEFORE the first paint, which then hides the arms the visitor is not in. Every arm is in the server HTML (<XpShow>, components/Xp.tsx):
// the control as it is, the others with the `hidden` attribute, so the page is the same for every visitor, a crawler and the CDN, and
// nothing moves when the script runs (it runs before anything is drawn). No script, no storage, or outside a test's dates: the
// control, and nothing is counted. The script also marks <html data-xp-<id>="<arm>"> (since f1, 2026-12-17), so a test can change a
// part of a page with CSS alone, without drawing it twice (f1's store fold, globals.css).
//
// WHAT IS COUNTED. ONE Vercel event, `xp`, ONE property `k` = "<test>:<arm>:<stage>", so a read is one query per site
// (by eventData/k). Every stage is sent at most once a visit (sessionStorage), so a count is a number of visits:
//   seen    the page that carries the test was drawn for this visit (the exposure; <XpSeen>)
//   first   the visitor's first exposure ever (once per browser): the denominator for `back`
//   buy     any buy click (a store, eBay, TCGplayer, Amazon) later in a visit that saw the test
//   paid    a click that can earn (eBay, TCGplayer, Amazon)    tcg / ebay  that network's own click
//   signup  a price alert, a back-in-stock alert or the weekly drops email
//   back    the visitor came back on a later day, within XP_BACK_DAYS of `first` (once per browser): retention
// The read (RiftCompare, lib/earnings/experiments.ts) divides each goal by `seen` (back by `first`) per arm: a two-proportion test.
// The rules were fixed before any number: no verdict before the end date; then p < 0.05 two-sided on the test's FIRST goal ships the
// winner to everyone, otherwise the control stays (ops/ab-daily/RULES.md). Nothing about the visitor is sent.
import { track as send } from "@vercel/analytics";
import { visitStep } from "./visit-signals";

export type XpStage = "seen" | "first" | "buy" | "paid" | "tcg" | "ebay" | "signup" | "back" | "deep" | "switch";
export interface XpTest {
  id: string;
  /** arms[0] is the control. Two arms (a coin), or three (A/B/C since k1: the control and two variants, a fair three-way draw). */
  arms: readonly string[];
  /** First moment (UTC) the coin is tossed and the arms are drawn. */
  start: string;
  /** From this moment everyone gets the control again; the winner ships as an ordinary change. */
  end: string;
}

// The tests on THIS site. A new test takes a new id (never reuse one: its coins are still in browsers).
export const XP_TESTS: readonly XpTest[] = [
  // r1 REVENUE: under the best-price card, when the best price is a store that pays nothing and TCGplayer has it in stock (US$),
  //    "Also on TCGplayer · US$… · View deal" (Ad). Goal: paid clicks per visit. (components/TcgAlso.tsx)
  { id: "r1", arms: ["off", "on"], start: "2026-12-08T00:00:00Z", end: "2026-12-22T00:00:00Z" },
  // g1 GROWTH: the best-price card's store button says "View deal at <store>" (b) instead of today's words (a). The quick view's
  //    TCGplayer button test found "View deal" beat "Buy now" by 13% at p 0.005 (ab1 cta, 20 Nov to 3 Dec). Goal: buy clicks per visit.
  { id: "g1", arms: ["a", "b"], start: "2026-12-08T00:00:00Z", end: "2026-12-11T05:00:00Z" },
  // g1 STOPPED 11 Dec (owner, focus plan): arm b hit the guardrail, buy 9.6% vs 21.5% at p 0.000. Everyone gets "a" (today's words).
  //    Kept in the list so its <XpShow> arms still draw the control,
  // t1 RETENTION: the weekly price drops email box on the product page, under the price table (on), against none (off).
  //    Goals: sign-ups per visit, then coming back on a later day (back / first), read 14 days after the end.
  { id: "t1", arms: ["off", "on"], start: "2026-12-08T00:00:00Z", end: "2026-12-22T00:00:00Z" },
  // WAVE 2 (owner, 2026-12-07: "a series of more A/B testings"):
  // h1 GROWTH: every in-stock product tile carries a "View deals" button (b) under its price, against today's tile (a). Same action
  //    as tapping the tile (the quick view); the question is whether a visible button gets more people to a store. Goal: buy.
  { id: "h1", arms: ["a", "b"], start: "2026-12-08T00:00:00Z", end: "2026-12-11T05:00:00Z" },
  // h1 ENDED 11 Dec (owner, focus plan): arm b won past the guardrail (buy 16.8% vs 10.2%, p 0.000; MTG +166%, Dex level), so the
  //    "View deals" tile button ships to everyone as an ordinary change (components/ProductCard.tsx),
  // s1 REVENUE: the product page's "See recent eBay sales" link (on, shipped 7 Dec) against none (off): does it add paid clicks or only
  //    move people off the price table? Goal: paid clicks per visit, then eBay clicks.
  { id: "s1", arms: ["on", "off"], start: "2026-12-08T00:00:00Z", end: "2026-12-22T00:00:00Z" },
  // d1 RETENTION (owner, 2026-12-14: "be bold and try new things, new formats, new concepts"): the daily Price Duel (/daily, since
  //    3 Nov behind one menu link) gets a card with today's first pair, "Which one costs more?", on the home page (under Popular now)
  //    and the product page (under the price table) (on), against today's pages (off, the holdout). components/DuelTeaser.tsx.
  //    Goals: coming back on a later day (back / first), then buy (the guard). Read SEQUENTIALLY (ops/ab-daily/RULES.md, 14 Dec);
  //    `back` keeps counting 14 days after a visitor's first exposure, so its final read is 12 Jan. `duel_entry` {from} and
  //    `daily_done` count who plays.
  // d1 CUT 22 Dec 2026 (owner's 20 Dec cut rule): new visitors even (1,079 off, 1,037 on), but buy clicks 351 off vs 240 on (-32%,
  //    p < 0.0001) and paid 149 vs 108; coming back no better (87 vs 75). Everyone gets "off" (no Price Duel card).
  { id: "d1", arms: ["off", "on"], start: "2026-12-15T00:00:00Z", end: "2026-12-22T05:00:00Z" },
  // w1 GROWTH (owner, 2026-12-14: untapped-demand research, item 6): /us/missed-the-drawing, the products a Walmart or Target drawing
  //    offered. Control "compare": each row opens the product's comparison (the quick view), today's pattern. "direct": the row carries
  //    a large "Buy at <store> · $X" button straight to the cheapest in-stock offer, the comparison a small link beside it. A visitor
  //    who just lost a drawing wants the product now: does one step less get more of them to a store? Goal: buy clicks per visit.
  //    SEQUENTIAL (TCGEmpire lib/earnings/experiments.ts): daily look from day 3, early call at p < 0.005 with 100+ hits.
  { id: "w1", arms: ["compare", "direct"], start: "2026-12-15T00:00:00Z", end: "2026-12-29T00:00:00Z" },
  // x1 GROWTH / WORD OF MOUTH (owner, 2026-12-16: "draw customers in … recommend our compare sites to a friend"): under the price
  //    table of a product with a fixed pack count of 6+, "Split this with friends" (on): pick a group size, see each person's share of
  //    the cheapest in-stock store price and their packs, send the plan to the group chat (components/BoxSplit.tsx, lib/box-split.ts).
  //    Against none (off). Goal: buy clicks per visit (the guard: the card must not cost buy clicks). The word-of-mouth result is read
  //    from `split` {k: share|arrive} and share_visit {medium: split}, which only the on arm can start. SEQUENTIAL.
  { id: "x1", arms: ["off", "on"], start: "2026-12-17T00:00:00Z", end: "2026-12-31T00:00:00Z" },
  // k1 REVENUE + GROWTH, the first A/B/C test (owner, 2026-12-16: "research and implement more revenue boosting A/B tests ... A/B/C
  //    tests could work as well with C being a control"). The quick view is where over half of all buy clicks start, and its
  //    "Cheapest price" box at the top names a price and a store with NO button: the visitor has to find that store's row below the ad
  //    pair. Three arms, a third of visitors each (components/QuickView.tsx CheapestBox):
  //      off  today's box (the control).
  //      go   the box carries one large button straight to that cheapest offer ("View deal at <store>").
  //      duo  the same button, and under it one line of the two paid alternatives, each marked Ad: TCGplayer with its price (or its
  //           search) and eBay with its listing's price (or its search). Never called cheaper, never above the cheapest.
  //    Why: a top-pick box with its own button raised sales per visitor 35% on an affiliate comparison page (Convertica), a sticky
  //    or hero call to action 8-25% (Conversion Rate Experts), and h1's visible tile button won here. `go` asks whether one obvious
  //    button gets more people to a store (goal buy); `duo` asks whether the paid pair beside it adds paid clicks without costing
  //    buy clicks (goal paid, guard buy). Each variant is read against `off` alone, at half the usual p bounds (two comparisons).
  //    Exposure: a quick view that drew the box (`seen`). Own event `qv_hero` {k: "<arm>:<main|tcg|ebay>"} counts the box's clicks.
  //    SEQUENTIAL (TCGEmpire lib/earnings/experiments.ts k1-go, k1-duo): daily look from day 3; 18-31 Dec.
  // k1 ENDED 22 Dec 2026 (owner: "get rid of the view deal at on all the quickview opens as that takes up too much space and diverts away
  //    from ebay / tcgplayer price rows"): everyone gets "off", and the button and the paid pair under it are gone from the code.
  { id: "k1", arms: ["off", "go", "duo"], start: "2026-12-18T00:00:00Z", end: "2026-12-22T01:00:00Z" },
  // m1 GROWTH (owner via coordinator, 2026-12-16: "compare-two ... as an A/B-able holdout, quick view entry"): the quick view carries
  //    "Compare with another product" (on): keep this product, open another, and see both side by side (photo, lowest in-stock store
  //    price and store, price per pack, stores in stock, a link to each page; components/CompareTwo.tsx). Against none (off, the
  //    holdout). Price rows and their order never change. Exposure: a quick view that loaded its prices. Goal: buy clicks per visit
  //    (the guard), then paid. `cmp` {k: add|open|go} counts use of the feature, which only the on arm can start. SEQUENTIAL.
  //    22 Dec 2026: below 1024px the button follows the price rows; it stood above them and pushed them down for the on arm only.
  // m1 CUT 25 Dec 2026 (owner's 20 Dec cut rule): buy off 43.3% vs on 38.9% (-10%, p 0.049) Dex + MTG, MTG alone -21% (p 0.001)
  //    with visitors even (195 vs 196); paid -15%. Everyone gets "off" (no "Compare with another product" button).
  { id: "m1", arms: ["off", "on"], start: "2026-12-17T00:00:00Z", end: "2026-12-25T05:00:00Z" },
  // wt1 GROWTH, the winter look (owner, 2026-12-17: "light blue and snowflakes ... redesigning some of the UI, some of the graphics
  //    ... we need to be constantly changing until we optimize"). A site-wide look, so the boot script also stamps the arm on <html>
  //    (data-xp-wt1) and globals.css (winter-wt1 block) dresses the page from it: ice-blue surfaces by day, midnight blue at night, a
  //    light snowfall in the top band and Penny in a hat and scarf. Prices, buttons, paid rows and the layout never change. Against
  //    today's look (off). Exposure: every page (layout.tsx). Goals: buy clicks per visit, then a second page in the visit (`deep`,
  //    the opposite of a bounce), sign-ups and coming back. SEQUENTIAL. It ends on 1 January, and the winter look with it.
  // wt1 CUT 21 Dec 2026 under the cut rule (owner, 20 Dec: "if they're significantly underperforming, we need to cut them early"):
  //    buy clicks per visitor 48% lower on the winter look (Dex 64% lower), a second page 37% lower, p < 0.01 (TCGEmpire experiments.ts harmOf). Everyone gets "off", today's site.
  { id: "wt1", arms: ["off", "on"], start: "2026-12-18T00:00:00Z", end: "2026-12-21T02:00:00Z" },
  // f1 REVENUE (owner, 2026-12-17: "we want ... 80% of the buy clicks to be on eBay or TCG Player or Amazon ... we're giving the other
  //    ones too much room"). 3-16 Dec only 42% of Dex buy clicks (without the pop-ups) and 48% of MTG's went to a paying row; the store
  //    rows UNDER the paid rows took the rest (quick view 1,021 Dex / 654 MTG, product table 502 / 412). Arm "fold": every price list
  //    (product page and quick view) shows the paid rows, then ONLY the cheapest store you can buy from (its price, badge and button
  //    untouched: the cheapest price is never hidden), then "Compare N more stores", which opens the rest in place. Arm "off": today.
  //    Nothing is re-ranked or renamed. Exposure: a list with 2+ store rows was drawn. Goal: paid clicks per visit (the money); guard:
  //    buy. Own event `f1` {k: "open"} counts the fold opened. SEQUENTIAL.
  //    ENDED EARLY 20 Dec 06:00 UTC (owner, 20 Dec: "the purpose of the website is a price comparison tool ... we need to actually show the
  //    other store prices as well ... it should all be there"): every list shows every store again; no verdict is read from 2 days.
  { id: "f1", arms: ["off", "fold"], start: "2026-12-18T00:00:00Z", end: "2026-12-20T06:00:00Z" },
  // tt1 REVENUE (owner, 2026-12-18: "how do we boost our tcgplayer revenue … do some A/B tests starting immediately"; the same test runs
  //    on MTG Compare and is read pooled). Product tiles (sets, types, deals, browse, rails) are the most-viewed surface after product
  //    pages, and a tile's only exit is the quick view, where the unpaid store rows take most clicks. Arm "on": a US tile whose product
  //    TCGplayer has in stock carries one small line under its "View deals" button, "or TCGplayer $… ↗ · Ad", straight to TCGplayer's
  //    own listing (components/TileTcg.tsx, lib/tile-tcg.ts). The tile's price, badge, order and button never change; TCGplayer is never
  //    called the cheapest. Arm "off": today's tile (the holdout). Exposure: a US tile with TCGplayer in stock was drawn. Goal: paid
  //    clicks per visit, then tcg; guard: buy. SEQUENTIAL (TCGEmpire experiments.ts tt1). Remove rule: ends 1 Jan; if paid is not up or
  //    buy falls, the line goes; if paid is up with buy flat or up, it ships to every tile.
  // tt1 CUT 21 Dec 2026 under the cut rule (owner, 20 Dec: "if they're significantly underperforming, we need to cut them early"):
  //    buy clicks per visitor 49% lower with the TCGplayer line on tiles (paid 38% lower), p < 0.01 (TCGEmpire experiments.ts harmOf). Everyone gets "off", today's site.
  { id: "tt1", arms: ["off", "on"], start: "2026-12-18T00:00:00Z", end: "2026-12-21T02:00:00Z" },
  // th1 GROWTH, the default theme (owner, 2026-12-18: "the default theme for … our compare sites except for TCG prices should be dark
  //    theme. Actually, we should do some A/B testing on the theme … see which themes are better for users"). The site has opened dark
  //    since 24 Oct; arm "light" opens it light instead, ONLY for a browser that had no saved theme of its own when it first met the
  //    test (lib/theme.ts THEME_BOOT_SCRIPT reads data-xp-th1 and marks such a browser `xp-th1-in`). A saved choice always wins, before
  //    and during the test; a visitor who flips the toggle keeps their pick and is still counted in the arm they were drawn (`switch`,
  //    once a browser, says they disliked the default). Same test on MTG Compare (dark control) and, reversed, on TCG Prices (light
  //    control): read pooled as dark vs light. Exposure: every page for an `in` browser (layout.tsx, deep). Goals: buy clicks per visit
  //    (decides), then deep, back, switch; guard: paid. Nothing but the palette changes: prices, buttons, rows, ads, Premium. SEQUENTIAL.
  // tg1 REVENUE (owner, 2026-12-18: "TCG player is our biggest lever … the price rows should be more focused on TCG player. Maybe
  //    TCG player can have a bit of a glow"). 1-17 Dec tagged earnings per click: TCGplayer A$0.28 vs eBay A$0.16 pooled over Dex, MTG,
  //    Rift, OP and TCG Prices (here: A$0.18 vs A$0.06). "glow": the TCGplayer row (li[data-row="tcgplayer"], product page and quick
  //    view) gets a soft blue wash, a blue bar on its left edge and a ring on its button; "off": today. CSS only from <html data-xp-tg1>
  //    (globals.css tg1 block): nothing moves, no row is called the cheapest, the Ad tag stays. Exposure: a price list with a TCGplayer
  //    row (OfferRowsWithEbay). Goal: TCGplayer clicks per visit (decides), guard paid. Same test on MTG Compare, TCG Prices and
  //    RiftCompare. SEQUENTIAL, first look 22 Dec.
  //    ENDED 30 Dec, three days early (owner, 2026-12-30: "Why are we sending triple the buy clicks to TCGPlayer than eBay can we fix
  //    that pls"): half of all visitors saw only TCGplayer's row lit up. Everyone gets "off": eBay's and TCGplayer's rows look alike.
  { id: "tg1", arms: ["off", "glow"], start: "2026-12-19T00:00:00Z", end: "2026-12-30T07:00:00Z" },
  { id: "th1", arms: ["dark", "light"], start: "2026-12-19T00:00:00Z", end: "2027-01-02T00:00:00Z" },
  // pb1 REVENUE + RETENTION, PHONES ONLY (owner, 2026-12-19: "a little bubble in the bottom left ... it just says like TCG player
  //    deals ... the three dots and then dismiss ... it's either the pop-up ads or that"; lib/deals-bubble.ts, the same file on Rift, MTG
  //    and TCG Prices). Arm "popup": the toned-down takeover as it is (the control). Arm "bubble": no pop-up; from the visit's 2nd page a
  //    "TCGplayer deals" pill floats bottom-left and opens a sheet of TCGplayer's sealed deals (cases, then boxes), ⋮ hides it for the
  //    visit or for good (components/DealsBubble.tsx). Only a phone the takeover's holdout did not take is exposed (components/
  //    TcgTakeover.tsx), on its visit's 2nd page, with `deep` for a 3rd page. Goal: paid clicks per visit; guard buy; deep and back are the
  //    retention answer. Event `bubble` {k} counts how the bubble is used. SEQUENTIAL (TCGEmpire experiments.ts pb1, pooled with MTG
  //    Compare and TCG Prices).
  { id: "pb1", arms: ["popup", "bubble"], start: "2026-12-20T00:00:00Z", end: "2027-01-03T00:00:00Z" },
  // db1p / db1d REVENUE + RETENTION (owner, 2026-12-21, pop-ups off since 20 Dec: "Yes let's do that and we can also have something
  //    similar on the desktops websites"): the deals bubble on its own, against nothing. "hold" (the control) gets no bubble; "bubble"
  //    gets the bottom-left "TCGplayer deals" pill from the visit's 2nd page (phone: a sheet; desktop: a small panel above the pill, no
  //    backdrop). db1p is read on phones (under 768px), db1d on desktops; a browser is exposed only to its own device's test. Never while
  //    a takeover runs, never for Premium. Exposure: the visit's 2nd page on an allowed path (TcgTakeover.tsx). Goal: paid clicks per
  //    visit, guard buy, then tcg, deep and back. SEQUENTIAL (TCGEmpire experiments.ts db1p, db1d, pooled with MTG and TCG Prices).
  //    From 21 Dec ~11:00 UTC (owner's card: "Yes, 50/50 eBay and TCGplayer") half the bubble arm sees eBay deals instead (a second coin,
  //    lib/deals-bubble.ts bubbleStore; event v `<site>:b3-<store>`, placement ebay-bubble): the arms and goals are unchanged.
  { id: "db1p", arms: ["hold", "bubble"], start: "2026-12-21T00:00:00Z", end: "2026-12-22T01:00:00Z" },
  { id: "db1d", arms: ["hold", "bubble"], start: "2026-12-21T00:00:00Z", end: "2026-12-22T01:00:00Z" },
  // sg1p / sg1d CLOSED 28 Dec 2026 by the owner, the day before they started ("bring back the pop-up ads for non-premium users"): the
  //    "Suggested for you" panel (lib/suggest-panel.ts) shows to every visitor who isn't Premium. Its `suggest` events still count it.
  // gw1 REVENUE (owner, 2026-12-21, idea 4 of the 21 Dec growth ideas, "Ok go"): under the product page's price table, "Goes with
  //    this": this set's case, booster box, Elite Trainer Box or bundle in stock on TCGplayer (cases first, 2 to 4 of them), each with
  //    TCGplayer's price as its button, labelled Ad (on), against none (off, the holdout). An extra product offered, not a click moved:
  //    the table, its order and the best price never change. Exposure: a product page whose set has 2+ such products (both arms).
  //    Goal: paid clicks per visit, then tcg; guard: buy. SEQUENTIAL (TCGEmpire experiments.ts gw1, pooled with MTG Compare). Replaces
  //    the OP under-table test planned for 11 Jan. Remove rule: paid not up or buy down, the row goes; else it ships.
  { id: "gw1", arms: ["off", "on"], start: "2026-12-21T00:00:00Z", end: "2027-01-04T00:00:00Z" },
  // cm1 REVENUE (boxes and cases W2, owner 2026-12-18: "yes we need boxes and cases everywhere"; pooled with MTG Compare). A box's price
  //    list (product page and quick view) carries one line under the paid rows, "Case of N: $X at TCGplayer (≈ $Y a box) · Ad", straight
  //    to TCGplayer's listing of the same set's case (lib/case-line.ts, components/CaseLine.tsx), against none (off). The count and the
  //    per-box figure only from the case's own title. Rows and their order never change. Exposure: a box list that could draw the line.
  //    Goals: paid, then buy, then tcg; guard buy. SEQUENTIAL (TCGEmpire experiments.ts cm1). Starts after f1 and k1 end.
  { id: "cm1", arms: ["off", "line"], start: "2027-01-02T00:00:00Z", end: "2027-01-16T00:00:00Z" },
  // lb1 REVENUE, A/B/C (owner, 2026-12-29: "a leaderboard ad to either eBay or TCGPlayer that's nicely designed and do some testing to see
  //    if it actually earns money on tcgprices and dexcompare"): one wide ad bar at the top of the shopping pages (products, sets, types, sealed lists), under the header and
  //    above the title. A third of visitors each: "off" (the holdout), "ebay", "tcg". The coin picks the shop, so the test answers both
  //    "does a leaderboard add money?" and "which shop's?". CSS from <html data-xp-lb1> holds the bar's height before the first paint.
  //    Exposure: a shopping page, counted the same in every arm (components/Leaderboard.tsx). Goal: paid clicks per visit, the WHOLE
  //    visit and not the bar's own clicks; guard: buy; then tcg, ebay. Each bar is read against "off" at half the usual p bounds.
  //    SEQUENTIAL (TCGEmpire experiments.ts lb1-ebay, lb1-tcg, pooled over DexCompare and TCG Prices). Remove rule: a bar that does not
  //    raise the visit's estimated earnings goes.
  { id: "lb1", arms: ["off", "ebay", "tcg"], start: "2026-12-31T00:00:00Z", end: "2027-01-14T00:00:00Z" },
];

export const XP_BACK_DAYS = 14;
const COIN = (id: string) => `xp-${id}`;
const EXPOSED = "xp-x"; // localStorage: {id: first exposure day (YYYY-MM-DD) + "|" + 1 once `back` was sent}
const VISIT = "xp-v"; // sessionStorage: the stages already sent this visit, and the tests seen this visit

/** Is the test running at this moment? Pure. */
export function xpLive(t: XpTest, now: number): boolean {
  return now >= Date.parse(t.start) && now < Date.parse(t.end);
}

/** The arm a coin value names, or null. Pure. */
export function armFrom(t: XpTest, v: string | null): string | null {
  return v != null && t.arms.includes(v) ? v : null;
}

/** The CSS that shows the visitor's arm and hides the others ([data-xps="<id>-<arm>"]). Pure, shared with the boot script. */
export function xpCss(assigned: Record<string, string>): string {
  let css = "";
  for (const t of XP_TESTS) {
    const arm = assigned[t.id];
    if (!arm) continue;
    for (const a of t.arms) css += `[data-xps="${t.id}-${a}"]{display:${a === arm ? "contents" : "none"}!important}`;
  }
  return css;
}

/**
 * The <head> script: for each live test, read or toss the coin and write the CSS that draws the visitor's arm, before the first paint.
 * Self-contained (no imports at run time); a failure leaves the control.
 */
export const XP_BOOT_SCRIPT = `(function(){try{window.va=window.va||function(){(window.vaq=window.vaq||[]).push([].slice.call(arguments))};}catch(e){}try{var A={},T=${JSON.stringify(XP_TESTS.map((t) => [t.id, t.arms, Date.parse(t.start), Date.parse(t.end)]))},n=Date.now(),c="";for(var i=0;i<T.length;i++){var t=T[i];if(n<t[2]||n>=t[3])continue;var k="xp-"+t[0],v=localStorage.getItem(k);if(t[1].indexOf(v)<0){v=t[1][Math.floor(Math.random()*t[1].length)];localStorage.setItem(k,v);}A["data-xp-"+t[0]]=v;for(var j=0;j<t[1].length;j++)c+='[data-xps="'+t[0]+"-"+t[1][j]+'"]{display:'+(t[1][j]===v?"contents":"none")+"!important}";}if(c){var s=document.createElement("style");s.setAttribute("data-xp","");s.textContent=c;document.head.appendChild(s);}}catch(e){}try{var H=document.documentElement,put=function(){for(var a in A)if(H.getAttribute(a)!==A[a])H.setAttribute(a,A[a])};put();if(typeof MutationObserver=="function")new MutationObserver(put).observe(H,{attributes:true});}catch(e){}})();`;

/** This visitor's arm in a live test, as the boot script tossed it; null outside its dates, before the toss, or without storage. */
export function xpArm(id: string, now: number = Date.now()): string | null {
  const t = XP_TESTS.find((x) => x.id === id);
  if (!t || typeof window === "undefined" || !xpLive(t, now)) return null;
  try {
    return armFrom(t, window.localStorage.getItem(COIN(id)));
  } catch {
    return null;
  }
}

function visit(): { sent: string[]; seen: string[] } {
  try {
    const v = JSON.parse(window.sessionStorage.getItem(VISIT) ?? "null") as { sent?: unknown; seen?: unknown } | null;
    return { sent: Array.isArray(v?.sent) ? (v!.sent as string[]) : [], seen: Array.isArray(v?.seen) ? (v!.seen as string[]) : [] };
  } catch {
    return { sent: [], seen: [] };
  }
}

function emit(id: string, arm: string, stage: XpStage, v: { sent: string[]; seen: string[] }): void {
  const key = `${id}:${stage}`;
  if (v.sent.includes(key)) return;
  v.sent.push(key);
  try {
    send("xp", { k: `${id}:${arm}:${stage}` });
  } catch {
    /* analytics never gets in the way */
  }
}

function save(v: { sent: string[]; seen: string[] }): void {
  try {
    window.sessionStorage.setItem(VISIT, JSON.stringify(v));
  } catch {
    /* nothing kept: at worst a stage is sent twice in one visit */
  }
}

export const dayOf = (now: number) => new Date(now).toISOString().slice(0, 10);

/** The exposure: this visit drew a page that carries the test. With `deep`, every later page of the visit also counts `deep`. */
export function xpSeen(id: string, now: number = Date.now(), deep = false): void {
  const arm = xpArm(id, now);
  if (!arm) return;
  const v = visit();
  // `deep` (opt-in, a site-wide test): a later page in the same visit, so a visit that never sends it bounced.
  if (deep && v.seen.includes(id)) emit(id, arm, "deep", v);
  emit(id, arm, "seen", v);
  if (!v.seen.includes(id)) v.seen.push(id);
  save(v);
  try {
    const ls = window.localStorage;
    const x = JSON.parse(ls.getItem(EXPOSED) ?? "{}") as Record<string, string>;
    if (!x[id]) {
      x[id] = dayOf(now);
      ls.setItem(EXPOSED, JSON.stringify(x));
      send("xp", { k: `${id}:${arm}:first` });
    }
  } catch {
    /* no storage: no `first`, no `back` */
  }
}

/** One stage for one test (not every test the visit saw): th1's `switch`, sent once a browser (localStorage), not once a visit. */
export function xpOnce(id: string, stage: XpStage, now: number = Date.now()): void {
  const arm = xpArm(id, now);
  if (!arm) return;
  try {
    const key = `xp-${id}-${stage}`;
    if (window.localStorage.getItem(key)) return;
    window.localStorage.setItem(key, "1");
  } catch {
    return;
  }
  try {
    send("xp", { k: `${id}:${arm}:${stage}` });
  } catch {
    /* analytics never gets in the way */
  }
}

/** The goals a buy click reaches: buy always; paid, tcg, ebay by the link's retailer (or its rel="sponsored"). Pure. */
export function buyStages(retailer: string, sponsored = false): XpStage[] {
  const r = retailer.toLowerCase();
  const out: XpStage[] = ["buy"];
  const tcg = r.includes("tcgplayer");
  const ebay = r.includes("ebay");
  if (sponsored || tcg || ebay || r.includes("amazon")) out.push("paid");
  if (tcg) out.push("tcg");
  if (ebay) out.push("ebay");
  return out;
}

/** A goal reached in this visit: counted once a visit for every test the visit has seen. */
export function xpGoal(stages: XpStage | XpStage[], now: number = Date.now()): void {
  if (typeof window === "undefined") return;
  const v = visit();
  if (!v.seen.length) return;
  for (const id of v.seen) {
    const arm = xpArm(id, now);
    if (!arm) continue;
    for (const s of Array.isArray(stages) ? stages : [stages]) emit(id, arm, s, v);
  }
  save(v);
}

/** A buy click (OutboundLink, the track wrapper): its goals for every test seen this visit. */
export function xpBuy(retailer: string, sponsored = false, now: number = Date.now()): void {
  const stages = buyStages(retailer, sponsored);
  visitStep("buy");
  if (stages.includes("paid")) visitStep("paid");
  xpGoal(stages, now);
}

/** Which tests a return on `today` counts as `back` for: first seen on an earlier day, within XP_BACK_DAYS, not yet counted. Pure. */
export function dueBack(x: Record<string, string>, today: string): string[] {
  const out: string[] = [];
  for (const [id, v] of Object.entries(x)) {
    const [day, done] = v.split("|");
    if (done || !/^\d{4}-\d{2}-\d{2}$/.test(day) || day >= today) continue;
    const gap = (Date.parse(today) - Date.parse(day)) / 864e5;
    if (gap <= XP_BACK_DAYS) out.push(id);
  }
  return out;
}

/** Every page load (components/Xp.tsx XpRoot): a visitor who saw a test on an earlier day is back. Counted even after the test ends
 *  (the arm is read from the coin, which stays), so a return is read XP_BACK_DAYS past the end. */
export function xpReturn(now: number = Date.now()): void {
  if (typeof window === "undefined") return;
  try {
    const ls = window.localStorage;
    const x = JSON.parse(ls.getItem(EXPOSED) ?? "{}") as Record<string, string>;
    const due = dueBack(x, dayOf(now));
    if (!due.length) return;
    for (const id of due) {
      const t = XP_TESTS.find((y) => y.id === id);
      const arm = t ? armFrom(t, ls.getItem(COIN(id))) : null;
      x[id] = `${x[id]}|1`;
      if (arm) send("xp", { k: `${id}:${arm}:back` });
    }
    ls.setItem(EXPOSED, JSON.stringify(x));
  } catch {
    /* no storage: nothing */
  }
}
