// The weekly Reddit post from /us/in-stock-at-msrp (owner, 2026-12-19; DECISIONS.md "In stock at MSRP"): reads the same loader as
// the page (lib/near-retail-data.ts, from the committed public data) and prints a ready post (title, link, body) as Markdown, each
// part in its own copy box, for the Monday Reddit batch. Posts only, never says who runs the site, every link tagged.
//
//   npx tsx scripts/reddit-msrp-post.ts [sub] [campaign-date]     e.g.  npx tsx scripts/reddit-msrp-post.ts pkmntcgcollections dec22
//
// Prints nothing it cannot back with today's data: a product with no buy row (no fresh offer) is left out of the table.
import { nearRetailData } from "../src/lib/near-retail-data";
import { msrpGapText, NEAR_RETAIL_PATH, NEAR_RETAIL_PCT } from "../src/lib/near-retail";
import { SITE_URL } from "../src/lib/site";

const sub = (process.argv[2] ?? "pkmntcgcollections").replace(/^r\//, "");
const tag = process.argv[3] ?? new Date().toISOString().slice(5, 10).replace("-", "");
const campaign = `${sub.toLowerCase()}-in-stock-at-msrp-${tag}`;
const utm = (path: string) => `${SITE_URL}${path}?utm_source=reddit&utm_medium=social&utm_campaign=${campaign}`;
const usd = (c: number) => `$${(c / 100).toFixed(2)}`;
const fence = (s: string) => "```\n" + s + "\n```";

async function main() {
  const { groups, watch } = await nearRetailData();
  const rows = groups.flatMap((g) => g.rows).filter((r) => r.best);
  if (!rows.length) {
    console.log("Nothing is in stock at or near MSRP today: no post this week.");
    return;
  }
  const under = rows.filter((r) => r.best!.cents <= r.msrpCents);
  const lead = [...rows].sort((a, b) => b.msrpCents - a.msrpCents)[0];
  const title = `Pokémon sealed you can buy at or under MSRP right now (US): ${rows.length} products in stock, ${under.length} at MSRP or below (${lead.card.name} ${usd(lead.best!.cents)})`;
  const table = [
    "| Product | MSRP | Cheapest in stock | vs MSRP | Shops in stock | |",
    "|:--|--:|--:|:--|--:|:--|",
    ...rows.map((r) => {
      const shops = r.card.inStockStores > 0 ? String(r.card.inStockStores) : "TCGplayer";
      return `| ${r.card.name}${r.preorder ? " (pre-order)" : ""} | ${usd(r.msrpCents)} | **${usd(r.best!.cents)}** (${r.best!.storeName}) | ${msrpGapText(r.best!.cents, r.msrpCents)} | ${shops} | [link](${utm(`/us/p/${r.card.slug}`)}) |`;
    }),
  ].join("\n");
  const marked = watch
    .filter((w) => w.card.lowestPriceCents != null && (w.card.inStockStores > 0 || w.card.marketplaceOpen))
    .slice(0, 5)
    .map((w) => `${w.card.name} ${usd(w.card.lowestPriceCents!)} (${msrpGapText(w.card.lowestPriceCents!, w.msrpCents)})`);
  const body = [
    `Everything Pokémon sealed that a US shop has in stock today for MSRP or no more than ${NEAR_RETAIL_PCT}% over it, cheapest shop for each. MSRP is TPCi's US list price ($4.49 pack, $26.94 bundle, $49.99 ETB, $161.64 booster box). Item price before shipping and tax, read ${new Date().toUTCString().slice(5, 16)}.`,
    "",
    table,
    "",
    marked.length ? `Not near MSRP anywhere right now: ${marked.join(", ")}.` : "",
    "",
    `Full list, updated after every price check, with an email alert for the ones that aren't near MSRP yet: ${utm(NEAR_RETAIL_PATH)}`,
    "",
    "The TCGplayer and eBay buttons on the site are affiliate links; the shop links aren't.",
  ]
    .filter((l, i, a) => !(l === "" && a[i - 1] === ""))
    .join("\n");
  console.log(`## r/${sub}: Pokémon in stock at MSRP (DexCompare)\n\n**Title**\n\n${fence(title)}\n\n**Link** (goes in the URL box)\n\n${fence(utm(NEAR_RETAIL_PATH))}\n\n**Body**\n\n${fence(body)}\n`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
