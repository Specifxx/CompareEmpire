// Pull rates by set (lib/box-ev/types.ts, THE RULE): published counts of opened packs, each with its source. Adding a set: every rate
// comes from a page you have read, a rarity it leaves out goes in `uncounted`, and tests/box-ev.test.ts must stay green.
import type { BoxKind, Outcome, Pick, SetOdds, Slot } from "@/lib/box-ev/types";

const NORMAL = ["Normal", "Holofoil"];
const HOLO = ["Holofoil", "Normal"];
const REVERSE = ["Reverse Holofoil"];
const READ = "2026-12-27";
const TCGP = "TCGplayer's authentication center";

/** A rarity's rate: percent of packs, or [1, n] for "1 in n packs". */
type Rate = number | [1, number];
const pct = (r: Rate): number => (Array.isArray(r) ? 100 / r[1] : r);
const hit = (label: string, r: Rate): Outcome => ({ label, pct: pct(r), pick: { r: [label], f: HOLO } });
const pattern = (label: string, r: Rate, tag: string): Outcome => ({ label, pct: pct(r), pick: { r: ["Common", "Uncommon", "Rare"], f: HOLO, tag } });
const uncounted = (label: string): Outcome => ({ label, pct: 0, pick: null });
/** The slot's hits, then the ordinary card that fills the rest of it. */
const slot = (label: string, hits: Outcome[], rest: string, pick: Pick): Slot => ({
  label,
  count: 1,
  outcomes: [...hits, { label: rest, pct: 100 - hits.reduce((t, o) => t + o.pct, 0), pick, rest: true }],
});

/**
 * A Scarlet & Violet or Mega Evolution pack: 4 commons, 3 uncommons, two reverse holos (the second is where an Illustration Rare, a
 * Special Illustration Rare or a gold card sits) and a rare or better.
 */
function pack(o: { reverse: Outcome[]; rare: Outcome[]; first?: Outcome[]; anyPattern?: true }): Slot[] {
  const rev: Pick = { r: ["Common", "Uncommon", "Rare"], f: REVERSE, ...(o.anyPattern ? { any: true as const } : {}) };
  return [
    { label: "Commons", count: 4, outcomes: [{ label: "Common", pct: 100, pick: { r: ["Common"], f: NORMAL }, rest: true }] },
    { label: "Uncommons", count: 3, outcomes: [{ label: "Uncommon", pct: 100, pick: { r: ["Uncommon"], f: NORMAL }, rest: true }] },
    slot("First reverse holo", o.first ?? [], "Reverse holo", rev),
    slot("Second reverse holo, or a hit", o.reverse, "Reverse holo", rev),
    slot("Rare or better", o.rare, "Rare", { r: ["Rare"], f: HOLO }),
  ];
}

const BOTH: BoxKind[] = ["box", "bundle"];
const ultraball = (slug: string) => ({ source: `https://ultraball.com/sets/${slug}/pull-rates`, sourceName: "UltraBall", read: READ });
const CARDTRACK = { source: "https://cardtrack.com/pokemon/pull-rates", sourceName: "CardTrack", read: READ };

/** A Mega Evolution expansion: its five counted rarities, in percent of packs. */
const mega = (dr: Rate, ir: Rate, ur: Rate, sir: Rate, mhr: Rate): Slot[] =>
  pack({
    reverse: [hit("Illustration Rare", ir), hit("Special Illustration Rare", sir), hit("Mega Hyper Rare", mhr)],
    rare: [hit("Double Rare", dr), hit("Ultra Rare", ur)],
  });

export const BOX_ODDS: SetOdds[] = [
  {
    code: "me6", group: "me06-delta-reign", kinds: BOTH,
    // The one gold card and the four Special Illustration Rares in 252 packs are too few to rest a rate on: the first is left out, the
    // second comes from a bigger count.
    slots: pack({ reverse: [hit("Illustration Rare", 9.5), hit("Special Illustration Rare", [1, 83]), uncounted("Mega Hyper Rare")], rare: [hit("Double Rare", 22.6), hit("Ultra Rare", 8.7)] }),
    by: "TCGTalk", packs: "252", small: true, source: "https://tcgtalk.com/guides/delta-reign-pull-rates", sourceName: "TCGTalk", read: READ,
    also: { what: "Special Illustration Rares", by: "HoloHunterz", packs: "2,152", source: "https://nerdsnack.com/pokemon-delta-reign-pull-rates/", sourceName: "NerdSnack" },
  },
  {
    code: "cel30", group: "me-30th-celebration", kinds: ["bundle"],
    slots: [
      { label: "Commons", count: 2, outcomes: [{ label: "Common", pct: 100, pick: { r: ["Common"], f: HOLO }, rest: true }] },
      slot("Common or a hit", [hit("Illustration Rare", [1, 5]), { label: "Classic Collection", pct: 10, pick: { r: ["Classic Collection"], f: HOLO, g: "me-30th-celebration-classic-collection" } }], "Common", { r: ["Common"], f: HOLO }),
      // One RGB Rare turned up in the whole count: no rate can rest on that.
      slot("Rare or better", [hit("Double Rare", [1, 4]), hit("Special Illustration Rare", [1, 20]), hit("Futuristic Rare", [1, 100]), uncounted("RGB Rare")], "Rare", { r: ["Rare"], f: HOLO }),
      { label: "Pikachu card", count: 1, outcomes: [{ label: "Pikachu Rare", pct: 100, pick: { r: ["Pikachu Rare"], f: HOLO }, rest: true }] },
    ],
    by: "Tommy13, from packs opened on streams", packs: "4,063", source: "https://www.wargamer.com/pokemon-trading-card-game/30th-celebration-pull-rates", sourceName: "Wargamer", read: READ,
  },
  { code: "me5", group: "me05-pitch-black", kinds: BOTH, slots: mega(21, 11, 8.3, 1.2, 0.09), by: TCGP, packs: "4,000+", ...ultraball("pitch-black") },
  { code: "me4", group: "me04-chaos-rising", kinds: BOTH, slots: mega(20, 11, 8.3, 1.2, 0.1), by: TCGP, packs: "8,500+", ...ultraball("chaos-rising") },
  { code: "me3", group: "me03-perfect-order", kinds: BOTH, slots: mega(21, 11, 8.5, 1.2, 0.06), by: TCGP, packs: "3,500+", ...ultraball("perfect-order") },
  {
    code: "me2pt5", group: "me-ascended-heroes", kinds: ["bundle"],
    slots: pack({
      reverse: [hit("Illustration Rare", 11), hit("Special Illustration Rare", 1.4), hit("Mega Hyper Rare", 0.19)],
      rare: [hit("Double Rare", 20), hit("Ultra Rare", 4.8), hit("Mega Attack Rare", 3.5)],
      anyPattern: true,
    }),
    by: TCGP, packs: "2,000+", ...ultraball("ascended-heroes"),
  },
  { code: "me2", group: "me02-phantasmal-flames", kinds: BOTH, slots: mega(21, 11, 8.1, 1.2, 0.08), by: TCGP, packs: "5,000+", ...ultraball("phantasmal-flames") },
  { code: "me1", group: "me01-mega-evolution", kinds: BOTH, slots: mega(21, 11, 8.2, 0.99, 0.08), by: TCGP, packs: "5,000+", ...ultraball("mega-evolution") },
  ...(["zsv10pt5", "rsv10pt5"] as const).map((code): SetOdds => ({
    // One count for the twin sets. Nobody has counted enough Black White Rares to give a rate.
    code, group: code === "zsv10pt5" ? "sv-black-bolt" : "sv-white-flare", kinds: ["bundle"],
    slots: pack({
      first: [pattern("Poké Ball reverse holo", 30.56, "Poke Ball Pattern")],
      reverse: [pattern("Master Ball reverse holo", 5.14, "Master Ball Pattern"), hit("Illustration Rare", 16.39), hit("Special Illustration Rare", 1.25), uncounted("Black White Rare")],
      rare: [hit("Double Rare", 21.11), hit("Ultra Rare", 5.83)],
    }),
    by: TCGP, packs: "700+", small: true, source: "https://deltiasgaming.com/?p=299238", sourceName: "Deltia's Gaming", read: READ,
  })),
  {
    code: "sv10", group: "sv10-destined-rivals", kinds: BOTH,
    slots: pack({ reverse: [hit("Illustration Rare", [1, 12]), hit("Special Illustration Rare", [1, 94]), hit("Hyper Rare", [1, 149])], rare: [hit("Double Rare", [1, 5]), hit("Ultra Rare", [1, 16])] }),
    by: TCGP, packs: "8,000+", source: "https://deltiasgaming.com/pokemon-tcg-destined-rivals-pull-rates-explained/", sourceName: "Deltia's Gaming", read: READ,
  },
  {
    code: "sv9", group: "sv09-journey-together", kinds: BOTH,
    slots: pack({ reverse: [hit("Illustration Rare", [1, 12]), hit("Special Illustration Rare", [1, 86]), uncounted("Hyper Rare")], rare: [hit("Double Rare", [1, 5]), hit("Ultra Rare", [1, 15])] }),
    by: TCGP, packs: "8,000+", ...CARDTRACK,
  },
  {
    code: "sv8pt5", group: "sv-prismatic-evolutions", kinds: ["bundle"],
    slots: pack({
      first: [pattern("Poké Ball reverse holo", [1, 3], "Poke Ball Pattern")],
      reverse: [pattern("Master Ball reverse holo", [1, 20], "Master Ball Pattern"), hit("ACE SPEC Rare", [1, 21]), hit("Special Illustration Rare", [1, 45]), hit("Hyper Rare", [1, 180])],
      rare: [hit("Double Rare", [1, 6]), hit("Ultra Rare", [1, 13])],
    }),
    by: TCGP, packs: "1,200", source: "https://pokebeach.com/2025/01/prismatic-evolutions-pull-rates-revealed-special-illustration-rares-twice-as-easy-to-pull", sourceName: "PokéBeach", read: READ,
  },
  {
    code: "sv8", group: "sv08-surging-sparks", kinds: BOTH,
    slots: pack({ reverse: [hit("Illustration Rare", [1, 13]), hit("Special Illustration Rare", [1, 87]), uncounted("Hyper Rare"), uncounted("ACE SPEC Rare")], rare: [hit("Double Rare", [1, 6]), hit("Ultra Rare", [1, 15])] }),
    by: TCGP, packs: "8,000+", ...CARDTRACK,
  },
  {
    code: "sv3pt5", group: "sv-scarlet-violet-151", kinds: ["bundle"],
    slots: pack({ reverse: [hit("Illustration Rare", [1, 12]), hit("Special Illustration Rare", [1, 32]), uncounted("Hyper Rare")], rare: [hit("Double Rare", [1, 8]), hit("Ultra Rare", [1, 16])] }),
    by: TCGP, packs: "1,500+", ...CARDTRACK,
  },
];

export const BOX_ODDS_BY_CODE = new Map(BOX_ODDS.map((o) => [o.code, o]));
