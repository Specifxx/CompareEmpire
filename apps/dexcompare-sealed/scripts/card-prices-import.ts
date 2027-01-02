// Every Pokémon card's reference prices (lib/card-prices.ts, DECISIONS.md 2026-12-25), read once a day by dexcompare-card-prices.yml in
// GitHub Actions, never by a page → data/card-prices/ (sets.json, sets/<set>.json, search.json, movers.json, week.json) and
// data/card-history/ (one snapshot a day, for the movers):
//   • TCGplayer's cards and market prices, as TCGCSV mirrors its public price files (category 3, no key, a quarter of a second apart).
//   • Cardmarket's public price guide (one file, euros), matched by the ids in TCGdex's open card database (TCGDEX_DIR, its checkout).
// A group that fails keeps yesterday's cards; a failed Cardmarket read keeps its last prices, hidden once they are too old.
import fs from "node:fs";
import path from "node:path";
import {
  cardValue, cardsOfGroup, cmRef, idPairs, mergeSet, oneToOne, releaseDates, skipGroup, slugify,
  type CardLite, type CardRow, type CardSet, type CmGuideRow, type SearchRow, type SetsFile, type TcgcsvGroup, type TcgcsvPrice, type TcgcsvProduct,
} from "../src/lib/card-prices";
import { compareDays, HISTORY_KEEP_DAYS, moversFile, recentSets, SNAPSHOT_OLDER_MIN_CENTS, snapshotOf, weekFile, type PriceSnapshot } from "../src/lib/card-movers";

const BASE = "https://tcgcsv.com/tcgplayer/3";
const CARDMARKET_GUIDE = "https://downloads.s3.cardmarket.com/productCatalog/priceGuide/price_guide_6.json"; // 6 = Pokémon
const HEADERS = { "User-Agent": "DexCompare/1.0 (+https://dexcompare.io)", Accept: "application/json" };
const DIR = process.env.CARD_PRICES_DIR || path.join(process.cwd(), "data", "card-prices");
/** One price snapshot a day (lib/card-movers.ts), beside the card files, never inside them. */
const HISTORY = process.env.CARD_HISTORY_DIR || path.join(process.cwd(), "data", "card-history");
/** Slugs a set may never take: pages that live beside the sets. */
const RESERVED = ["search", "movers", "sets", "pokemon"];
const TOP = 20;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function getJson<T>(url: string): Promise<T> {
  let last: unknown;
  for (const wait of [0, 5_000, 20_000]) {
    if (wait) await sleep(wait);
    try {
      const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(60_000) });
      if (res.ok) return (await res.json()) as T;
      last = new Error(`HTTP ${res.status}`);
    } catch (e) {
      last = e;
    }
  }
  throw new Error(`${url}: ${(last as Error)?.message ?? last}`);
}
const readJson = <T>(file: string, fallback: T): T => {
  try {
    return JSON.parse(fs.readFileSync(path.join(DIR, file), "utf8")) as T;
  } catch {
    return fallback;
  }
};

/** Cardmarket's price guide and which TCGplayer card each of its products is, or null when either cannot be read today. */
async function cardmarket(): Promise<{ ids: Map<number, number>; guide: Map<number, CmGuideRow> } | null> {
  try {
    const root = path.join(process.env.TCGDEX_DIR || "", "data");
    const files = fs.readdirSync(root, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".ts"));
    const ids = oneToOne(files.flatMap((f) => idPairs(fs.readFileSync(path.join(root, f), "utf8"))));
    if (ids.size < 10_000) throw new Error(`only ${ids.size} card ids in TCGdex's database`);
    const rows = (await getJson<{ priceGuides?: CmGuideRow[] }>(CARDMARKET_GUIDE)).priceGuides ?? [];
    if (rows.length < 30_000) throw new Error(`only ${rows.length} products in Cardmarket's price guide`);
    return { ids, guide: new Map(rows.map((r) => [r.idProduct, r])) };
  } catch (e) {
    console.error(`::error::[card-prices] Cardmarket: ${(e as Error).message}; its last prices are kept`);
    return null;
  }
}

async function main(): Promise<void> {
  const groups = (await getJson<{ results: TcgcsvGroup[] }>(`${BASE}/groups`)).results;
  if (!Array.isArray(groups) || groups.length < 100) throw new Error(`the groups list has ${groups?.length ?? 0} entries`);
  const cm = await cardmarket();
  const before = readJson<SetsFile>("sets.json", { generatedAt: "", cardmarketAt: "", sets: [], top: [] });
  const now = new Date().toISOString();
  const released = releaseDates(groups, now.slice(0, 10));

  // Set slugs: kept once given; a new set takes its name's (a clash adds the abbreviation, then the id).
  const slugs = new Map(before.sets.map((s) => [s.groupId, s.slug]));
  const used = new Set([...slugs.values(), ...RESERVED]);
  const ordered = groups.filter((g) => !skipGroup(g)).sort((a, b) => a.groupId - b.groupId);
  for (const g of ordered) {
    if (slugs.has(g.groupId)) continue;
    const base = slugify(g.name) || String(g.groupId);
    const slug = [base, `${base}-${slugify(g.abbreviation ?? "") || g.groupId}`, `${base}-${g.groupId}`].find((s) => !used.has(s))!;
    used.add(slug);
    slugs.set(g.groupId, slug);
  }

  const failed: string[] = [];
  const all: { set: CardSet; cards: CardRow[] }[] = [];
  for (const g of ordered) {
    const slug = slugs.get(g.groupId)!;
    const prev = readJson<CardRow[]>(`sets/${slug}.json`, []);
    let cards = prev;
    try {
      const [p, pr] = await Promise.all([getJson<{ results: TcgcsvProduct[] }>(`${BASE}/${g.groupId}/products`), getJson<{ results: TcgcsvPrice[] }>(`${BASE}/${g.groupId}/prices`)]);
      cards = mergeSet(prev, cardsOfGroup(p.results ?? [], pr.results ?? []));
    } catch (e) {
      failed.push(`${g.name} (${(e as Error).message})`);
    }
    const old = new Map(prev.map((c) => [c.id, c.cm]));
    cards = cards.map(({ cm: _cm, ...c }) => {
      const ref = cm ? cmRef(c.n, c.p, cm.guide.get(cm.ids.get(c.id) ?? -1)) : old.get(c.id);
      return ref ? { ...c, cm: ref } : c;
    });
    if (cards.length) all.push({ set: { slug, name: g.name, abbr: g.abbreviation || null, groupId: g.groupId, released: released.get(g.groupId) ?? null, cards: cards.length }, cards });
    await sleep(250);
  }
  if (failed.length > ordered.length / 4) throw new Error(`${failed.length} of ${ordered.length} groups failed: ${failed.slice(0, 5).join(", ")}`);

  const search: SearchRow[] = all.flatMap(({ set, cards }) => cards.map((c): SearchRow => [set.slug, c.s, c.n, c.no, cardValue(c.p) ?? 0, c.id]));
  if (search.length < 10_000) throw new Error(`only ${search.length} cards; the files are left as they were`);
  const top = [...search].sort((a, b) => b[4] - a[4] || a[5] - b[5]).slice(0, TOP).map(([set, s, n, no, v, id]): CardLite => ({ set, s, n, no, id, v }));
  const sets = all.map((x) => x.set).sort((a, b) => (b.released ?? "").localeCompare(a.released ?? "") || a.name.localeCompare(b.name));

  // A fresh directory, so a set that disappeared leaves no stale file.
  const tmp = `${DIR}.tmp`;
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(path.join(tmp, "sets"), { recursive: true });
  for (const { set, cards } of all) fs.writeFileSync(path.join(tmp, "sets", `${set.slug}.json`), JSON.stringify(cards));
  fs.writeFileSync(path.join(tmp, "search.json"), JSON.stringify(search));
  fs.writeFileSync(path.join(tmp, "sets.json"), JSON.stringify({ generatedAt: now, cardmarketAt: cm ? now : before.cardmarketAt, sets, top } satisfies SetsFile));
  // Today's snapshot, then today against yesterday's and last week's. A set whose read failed today is left out: its prices are old.
  const day = now.slice(0, 10);
  const fresh = all.filter((x) => !failed.some((f) => f.startsWith(`${x.set.name} (`))).map((x) => ({ set: x.set.slug, released: x.set.released, cards: x.cards }));
  fs.mkdirSync(HISTORY, { recursive: true });
  const recent = new Set(recentSets(fresh, day).map((x) => x.set));
  const watched = fresh.flatMap((x) => (recent.has(x.set) ? x.cards : x.cards.filter((c) => (cardValue(c.p) ?? 0) >= SNAPSHOT_OLDER_MIN_CENTS)));
  fs.writeFileSync(path.join(HISTORY, `${day}.json`), JSON.stringify(snapshotOf(watched)));
  const days = fs.readdirSync(HISTORY).filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f)).map((f) => f.slice(0, 10)).sort();
  for (const d of days.slice(0, Math.max(0, days.length - HISTORY_KEEP_DAYS))) fs.rmSync(path.join(HISTORY, `${d}.json`));
  const snap = (d: string): PriceSnapshot | null => {
    try {
      return JSON.parse(fs.readFileSync(path.join(HISTORY, `${d}.json`), "utf8")) as PriceSnapshot;
    } catch {
      return null;
    }
  };
  fs.writeFileSync(path.join(tmp, "movers.json"), JSON.stringify(moversFile(fresh, day, days, snap)));
  const { d7 } = compareDays(days, day);
  fs.writeFileSync(path.join(tmp, "week.json"), JSON.stringify(weekFile(watched, day, d7, d7 ? snap(d7) : null)));
  fs.rmSync(DIR, { recursive: true, force: true });
  fs.renameSync(tmp, DIR);

  const rows = all.flatMap((x) => x.cards);
  const text = `### Card prices\n${sets.length} sets, ${rows.length} cards: ${rows.filter((c) => cardValue(c.p)).length} with a TCGplayer price, ${rows.filter((c) => c.cm).length} with a Cardmarket price${cm ? "" : " (kept from the last read)"}. Failed groups: ${failed.join(", ") || "none"}.\n`;
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
  console.log(text);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
