// Box worth: the pull rates of one Pokémon set, written as data (src/content/box-odds.ts). The engine is MTG Compare's (lib/box-ev).
//
// THE RULE: The Pokémon Company publishes no odds, so every rate here is a COUNT of opened packs that someone published, with who
// counted, how many packs and where we read it, and the page says so. Nothing is guessed:
//   - a rarity the count gives no rate for is kept with `pick: null`, counted at ZERO and named on the page, so the total is a floor;
//   - a rate resting on one or two pulls is left out the same way;
//   - what fills the rest of a slot (`rest`) is the ordinary card it would otherwise hold.
// Within an outcome every card is equally likely.

/** The two products valued by the pack alone: a booster box (36) and a booster bundle (6) hold nothing else. */
export type BoxKind = "box" | "bundle";

export interface Pick {
  /** TCGplayer's rarity words ("Common", "Double Rare"). */
  r: string[];
  /** The printing it is priced by, first one the card has. */
  f: string[];
  /** Only the cards whose name carries this tag ("Poke Ball Pattern"). Absent: only the cards that carry no pattern tag, unless `any`. */
  tag?: string;
  /** Pattern copies and plain ones alike (a slot whose patterns nobody has counted). */
  any?: true;
  /** Another card set file (30th Celebration's Classic Collection is a list of its own). */
  g?: string;
}

export interface Outcome {
  label: string;
  /** Percent of packs. */
  pct: number;
  pick: Pick | null;
  /** It fills what the counted rates leave of the slot. */
  rest?: true;
}

export interface Slot {
  label: string;
  /** Cards of a pack this slot fills. */
  count: number;
  outcomes: Outcome[];
}

export interface SetOdds {
  /** lib/sets.ts code. */
  code: string;
  /** data/card-prices/sets/<group>.json. */
  group: string;
  kinds: BoxKind[];
  slots: Slot[];
  /** Who opened and counted the packs. */
  by: string;
  /** How many, as published ("5,000+"). */
  packs: string;
  /** Where we read the count. */
  source: string;
  sourceName: string;
  /** The day we read it (YYYY-MM-DD). */
  read: string;
  /** A rate taken from a second count, when the first is too small to give it. */
  also?: { what: string; by: string; packs: string; source: string; sourceName: string };
  /** A small count: said beside the number, not only in the fine print. */
  small?: true;
}
