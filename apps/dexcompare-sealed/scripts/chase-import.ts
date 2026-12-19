// Chase cards (lib/chase-cards.ts, DECISIONS.md 2026-11-30): reads TCGplayer's public Pokémon price files as TCGCSV mirrors them
// (category 3: the groups list, then products + prices per set, a quarter of a second apart, no key) for the newest sets of
// lib/sets.ts and writes data/cards/chase.json: each set's dearest cards by market price. Run by dexcompare-chase-cards.yml in
// GitHub Actions, never by a page. A set that fails keeps yesterday's cards; a run that cannot read the groups changes nothing.
import fs from "node:fs";
import path from "node:path";
import { CHASE_FILE, CHASE_MAX_SETS, chaseOfGroup, groupOfSet, readChase, revealsOfGroup, type ChaseFile, type TcgcsvGroup, type TcgcsvPrice, type TcgcsvProduct } from "../src/lib/chase-cards";
import { SETS } from "../src/lib/sets";

const BASE = "https://tcgcsv.com/tcgplayer/3";
const HEADERS = { "User-Agent": "DexCompare/1.0 (+https://dexcompare.io)", Accept: "application/json" };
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

async function main(): Promise<void> {
  const groups = (await getJson<{ results: TcgcsvGroup[] }>(`${BASE}/groups`)).results;
  if (!Array.isArray(groups) || groups.length < 100) throw new Error(`the groups list has ${groups?.length ?? 0} entries`);
  const prev = readChase();
  const today = new Date().toISOString().slice(0, 10);
  // The newest sets that are out or about to be (TCGplayer lists cards weeks ahead); older sets keep no block.
  const horizon = new Date(Date.now() + 45 * 86_400_000).toISOString().slice(0, 10);
  const wanted = SETS.filter((s) => s.releaseDate <= horizon).slice(0, CHASE_MAX_SETS);
  const out: ChaseFile = { generatedAt: new Date().toISOString(), source: "TCGplayer market prices via tcgcsv.com", sets: {}, asOf: {}, reveals: {} };
  // The set-launch reveal hubs (2026-12-19): every set not out yet keeps every card TCGplayer lists for it, read below.
  const upcoming = SETS.filter((s) => s.releaseDate > today);
  const revealLines: string[] = [];
  const keepReveals = (slug: string) => {
    if (prev?.reveals?.[slug]) out.reveals![slug] = prev.reveals[slug];
  };
  const lines: string[] = [];
  const nowIso = out.generatedAt;
  // A set not read today keeps yesterday's cards AND yesterday's read day, so chaseFor ages it out.
  const carry = (slug: string) => {
    if (!prev?.sets[slug]) return;
    out.sets[slug] = prev.sets[slug];
    out.asOf![slug] = prev.asOf?.[slug] ?? prev.generatedAt;
  };
  for (const s of wanted) {
    const g = groupOfSet(groups, s.name);
    if (!g) {
      lines.push(`- ${s.name}: no TCGplayer group of that name`);
      carry(s.slug);
      keepReveals(s.slug);
      continue;
    }
    try {
      const [p, pr] = await Promise.all([getJson<{ results: TcgcsvProduct[] }>(`${BASE}/${g.groupId}/products`), getJson<{ results: TcgcsvPrice[] }>(`${BASE}/${g.groupId}/prices`)]);
      const cards = chaseOfGroup(p.results ?? [], pr.results ?? []);
      if (s.releaseDate > today && (p.results ?? []).length) {
        out.reveals![s.slug] = revealsOfGroup(p.results ?? [], pr.results ?? [], prev?.reveals?.[s.slug], today);
        revealLines.push(`- ${s.name}: ${out.reveals![s.slug].length} revealed`);
      } else if (s.releaseDate > today) keepReveals(s.slug);
      if (cards.length) {
        out.sets[s.slug] = cards;
        out.asOf![s.slug] = nowIso;
      } else carry(s.slug); // read fine but nothing over the floor (or an empty price list): keep what was valid
      lines.push(`- ${s.name}: ${cards.length} cards${cards[0] ? `, dearest ${cards[0].n} US$${(cards[0].v / 100).toFixed(2)}` : ""}`);
    } catch (e) {
      lines.push(`- ${s.name}: FAILED (${(e as Error).message}); kept yesterday's`);
      carry(s.slug);
      keepReveals(s.slug);
    }
    await sleep(250);
  }
  // Upcoming sets past the chase horizon (announced months ahead): their revealed cards only.
  for (const s of upcoming) {
    if (wanted.includes(s)) continue;
    const g = groupOfSet(groups, s.name);
    if (!g) {
      revealLines.push(`- ${s.name}: no TCGplayer group yet`);
      keepReveals(s.slug);
      continue;
    }
    try {
      const [p, pr] = await Promise.all([getJson<{ results: TcgcsvProduct[] }>(`${BASE}/${g.groupId}/products`), getJson<{ results: TcgcsvPrice[] }>(`${BASE}/${g.groupId}/prices`)]);
      if ((p.results ?? []).length) out.reveals![s.slug] = revealsOfGroup(p.results ?? [], pr.results ?? [], prev?.reveals?.[s.slug], today);
      else keepReveals(s.slug);
      revealLines.push(`- ${s.name}: ${out.reveals![s.slug]?.length ?? 0} revealed`);
    } catch (e) {
      revealLines.push(`- ${s.name}: FAILED (${(e as Error).message}); kept yesterday's`);
      keepReveals(s.slug);
    }
    await sleep(250);
  }
  const file = path.join(process.cwd(), CHASE_FILE);
  const n = Object.keys(out.sets).length;
  if (n < wanted.length / 2) throw new Error(`only ${n} of ${wanted.length} sets have chase cards; file left as it was`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(out)}\n`);
  const text = [`### Chase cards (${today}): ${n} sets, ${Object.values(out.sets).reduce((t, c) => t + c.length, 0)} cards`, "", ...lines, "", `### Revealed cards of upcoming sets: ${upcoming.length} sets`, "", ...revealLines, ""].join("\n");
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + "\n");
  console.log(text);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
