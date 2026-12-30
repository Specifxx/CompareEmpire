// The Pokémon merch, games and LEGO hub's catalogue (owner, 2026-12-17: "a price comparison website for everything that's to do
// with Pokémon ... games, merchandise, items ... and some Pokémon cards ... that TCGplayer has"; built on DexCompare, not a new
// site). Hand-picked on purpose: about 100 things people buy most, hottest first (memory "hype-first": launches and gifts
// before the back catalogue), never an auto-generated long tail (the December core update; lib/merch.ts MERCH_INDEX rules).
//
// Every entry is matched, never guessed (a wrong merge is worse than a missing price, as with the sealed classifier):
//   • `q`    the words searched on Amazon (Creators API searchItems) and on eBay (Browse API).
//   • `must` words a listing title has to contain, each one a phrase or "a|b" alternatives (lib/merch.ts merchTitleMatches,
//            accents and punctuation folded). LEGO is matched by its set number, a game by its title and platform.
//   • `not`  words that make a listing another thing (another edition, a bundle, a keychain).
//   • `floorUsd` an eBay listing under this (US$, US only) is not the thing (a case, a code, a sticker); never shown anywhere.
// The blurbs say only what the product is: no price, MSRP, release date or stock claim is written here (prices come from the
// APIs at build, with their time). Facts we could check (platform, set number, piece count) are stated; nothing else is.
export type MerchCat = "video-games" | "lego" | "plush" | "figures-toys" | "card-accessories" | "gaming-accessories" | "books-board-games";

export interface MerchItem {
  slug: string;
  cat: MerchCat;
  name: string;
  q: string;
  must: string[];
  not?: string[];
  floorUsd: number;
  blurb: string;
  /** Hype, 0-100: how hard people are looking for it this season (order on the hub; buy clicks reorder it, lib/merch.ts). */
  hot: number;
  /** Optional line under the rows: what to check before buying (a size, an edition). */
  check?: string;
}

export interface MerchCategory {
  slug: MerchCat;
  name: string;
  /** The H1's object: "Pokémon video game prices". */
  title: string;
  short: string;
  intro: string[];
  faq: { q: string; a: string }[];
}

export const MERCH_CATEGORIES: readonly MerchCategory[] = [
  {
    slug: "video-games",
    name: "Video games",
    title: "Pokémon game prices",
    short: "Switch and Switch 2 games, from Legends: Z-A to Pokopia",
    intro: [
      "Every boxed Pokémon game on Nintendo Switch and Switch 2, with Amazon's price as of today and the cheapest new Buy It Now copy on eBay.",
      "Check the edition before you buy: a Nintendo Switch 2 Edition only plays on a Switch 2, while an original Switch game also plays on a Switch 2.",
    ],
    faq: [
      { q: "Does a Switch game work on Switch 2?", a: "Nintendo says most original Switch games play on Switch 2. A game sold as a Nintendo Switch 2 Edition, or marked Switch 2 only, does not play on the original Switch." },
      { q: "Why is the eBay price sometimes lower than Amazon's?", a: "eBay rows are the cheapest new, Buy It Now listing from a seller in your country with postage stated, so a seller clearing stock can undercut a store. Check the postage and the seller's feedback before you buy." },
      { q: "Do you list digital codes?", a: "No. Only boxed games: a code bought from a reseller can be region-locked or already used." },
    ],
  },
  {
    slug: "lego",
    name: "LEGO Pokémon",
    title: "LEGO Pokémon set prices",
    short: "Every LEGO Pokémon set by set number, from Eevee to the Kanto trio",
    intro: [
      "Every LEGO Pokémon set, matched by its five-digit set number so a listing is always the set it says, with Amazon's price today and the cheapest new eBay listing.",
      "LEGO's Smart Play sets work with LEGO's Smart Brick; the sets marked \"Smart Bricks included\" come with one, the others need one from another set to light up and make sounds.",
    ],
    faq: [
      { q: "How do I know a LEGO listing is the real set?", a: "We only count a listing whose title carries the set's number (for example 72151 for Eevee). Buy new and sealed: a used set can be missing pieces or minifigures." },
      { q: "Which LEGO Pokémon sets need a Smart Brick?", a: "The Smart Play sets light up and react with LEGO's Smart Brick. Training House with Pikachu (72164) and Charizard vs Jolteon (72167) include Smart Bricks; check the box of the others." },
    ],
  },
  {
    slug: "plush",
    name: "Plush",
    title: "Pokémon plush prices",
    short: "Squishmallows Pokémon, big Snorlax and Pikachu plush",
    intro: [
      "The Pokémon plush people buy most: Squishmallows' Pokémon line and the classic Pikachu and Snorlax plush, with Amazon's price today and the cheapest new eBay listing.",
      "Plush comes in several sizes and the price follows the size, so check the inches in the listing. Counterfeit plush is common on marketplaces: an official one carries a Pokémon licence tag.",
    ],
    faq: [
      { q: "How do I spot a fake Pokémon plush?", a: "An official plush has a sewn-in tag naming The Pokémon Company or its licensee (Jazwares makes Squishmallows' Pokémon line) and usually a hang tag. Very low prices from overseas sellers are the usual warning sign." },
      { q: "Why do plush prices vary so much?", a: "Size. The same Pokémon can come in 5, 10, 14 and 20 inch versions, so compare the size, not just the name." },
    ],
  },
  {
    slug: "figures-toys",
    name: "Figures & toys",
    title: "Pokémon figure and toy prices",
    short: "Funko Pop Pokémon, MEGA building sets and battle figures",
    intro: [
      "Funko Pop Pokémon, MEGA's buildable Pokémon and the figure packs kids ask for, with Amazon's price today and the cheapest new eBay listing.",
      "A Funko Pop comes in a numbered window box; collectors pay more for a mint box, so look at the photos before you buy.",
    ],
    faq: [
      { q: "Are MEGA Pokémon sets LEGO?", a: "No. MEGA (made by Mattel) has held a Pokémon building licence for years; LEGO's own Pokémon sets started in 2026 and are on our LEGO Pokémon page." },
      { q: "Do you count Funko Pop special editions?", a: "No. Flocked, glow-in-the-dark, jumbo and store-exclusive versions are other products and are left out of the standard Pop's row." },
    ],
  },
  {
    slug: "card-accessories",
    name: "Card accessories",
    title: "Pokémon card sleeve, binder and toploader prices",
    short: "Sleeves, toploaders, binders and deck boxes for your pulls",
    intro: [
      "What every collector needs after opening a pack: penny sleeves, toploaders, magnetic holders, binders, deck boxes and storage, with Amazon's price today, the cheapest new eBay listing and TCGplayer.",
      "Pokémon cards are standard size (63 × 88 mm). Standard sleeves fit them; small or \"Japanese size\" sleeves are made for smaller cards such as Yu-Gi-Oh! and will not.",
    ],
    faq: [
      { q: "What size sleeves do Pokémon cards need?", a: "Standard size. Pokémon cards measure about 63 × 88 mm, the same as Magic: The Gathering; small (Japanese size) sleeves are too small." },
      { q: "Penny sleeve, toploader or magnetic holder?", a: "A penny sleeve is the first layer for every good card. A toploader is a rigid holder for a sleeved card you want to keep flat. A magnetic one-touch holder is for your best cards and display." },
    ],
  },
  {
    slug: "gaming-accessories",
    name: "Gaming accessories",
    title: "Pokémon gaming accessory prices",
    short: "Poké Ball Plus, Pokémon GO Plus + and Switch gear",
    intro: [
      "Pokémon-themed gaming gear: Nintendo's Poké Ball Plus and Pokémon GO Plus +, plus the controllers and cases fans pick, with Amazon's price today and the cheapest new eBay listing.",
      "Check what a device works with in its listing: the Poké Ball Plus works with Nintendo Switch and Pokémon GO, and the Pokémon GO Plus + works with Pokémon GO and Pokémon Sleep on your phone.",
    ],
    faq: [
      { q: "What is the Pokémon GO Plus +?", a: "Nintendo and The Pokémon Company's Poké Ball-shaped device that catches Pokémon and spins PokéStops in Pokémon GO and tracks sleep in Pokémon Sleep, over Bluetooth with your phone." },
      { q: "Does the Poké Ball Plus work with Switch 2?", a: "It is a Nintendo Switch controller for the Let's Go games and connects to Pokémon GO. Check Nintendo's compatibility list for a particular Switch 2 game." },
    ],
  },
  {
    slug: "books-board-games",
    name: "Books & board games",
    title: "Pokémon book and board game prices",
    short: "Handbooks, manga box sets, cookbooks, Monopoly and advent calendars",
    intro: [
      "Pokémon books and family games: the Super Extra Deluxe Essential Handbook, manga box sets, the cookbook, Monopoly Pokémon Edition and this year's advent calendar, with Amazon's price today and the cheapest new eBay listing.",
    ],
    faq: [
      { q: "Is the Pokémon advent calendar a trading card product?", a: "The calendar listed here is the toy one, with small figures behind the doors. The Pokémon TCG's own holiday calendar is sealed trading card product and is on DexCompare's sealed pages." },
    ],
  },
];

export const MERCH_CATEGORY_BY_SLUG: ReadonlyMap<string, MerchCategory> = new Map(MERCH_CATEGORIES.map((c) => [c.slug, c]));

const SW1_NOT = ["switch 2", "bundle", "code", "digital", "guide", "steelbook", "amiibo", "case only", "japanese", "korean", "chinese"];
const SW2_NOT = ["bundle", "code", "digital", "guide", "amiibo", "case only", "japanese", "korean", "chinese"];
const GAME = (slug: string, name: string, q: string, must: string[], hot: number, blurb: string, opts: Partial<MerchItem> = {}): MerchItem => ({
  slug,
  cat: "video-games",
  name,
  q,
  must,
  not: SW1_NOT,
  floorUsd: 18,
  hot,
  blurb,
  ...opts,
});
const LEGO = (no: string, title: string, hot: number, blurb: string): MerchItem => ({
  slug: `lego-${no}-${title.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
  cat: "lego",
  name: `LEGO Pokémon ${title} (${no})`,
  q: `LEGO Pokemon ${title.replace(/^Smart Play: /, "")} ${no}`,
  must: ["lego", no],
  not: ["minifigure only", "minifig only", "instructions only", "no box", "custom", "moc", "compatible", "light kit", "led kit", "display case", "used"],
  floorUsd: 8,
  hot,
  blurb,
});
const SQUISH = (who: string, hot: number): MerchItem => ({
  slug: `squishmallows-pokemon-${who.toLowerCase()}`,
  cat: "plush",
  name: `Squishmallows Pokémon ${who}`,
  q: `Squishmallows Pokemon ${who} plush`,
  must: ["squishmallow", who.toLowerCase()],
  not: ["clip", "keychain", "key chain", "flip a mallow", "hugmees", "stackables", "lot", "set of", "bundle", "pillow case", "costume"],
  floorUsd: 8,
  hot,
  blurb: `Squishmallows' soft, round take on ${who}, from Jazwares' official Pokémon line.`,
  check: "Squishmallows come in several sizes: check the inches in the listing.",
});
const FUNKO = (who: string, hot: number): MerchItem => ({
  slug: `funko-pop-pokemon-${who.toLowerCase()}`,
  cat: "figures-toys",
  name: `Funko Pop! Pokémon ${who}`,
  q: `Funko Pop Pokemon ${who}`,
  must: ["funko", "pop", who.toLowerCase()],
  not: ["keychain", "pocket", "plush", "flocked", "glow", "jumbo", "10 inch", "10in", "super sized", "diamond", "metallic", "exclusive", "lot", "set of", "bundle", "protector", "case only", "custom"],
  floorUsd: 7,
  hot,
  blurb: `The standard Funko Pop! vinyl figure of ${who} in its window box.`,
  check: "Special editions (flocked, glow, jumbo, store exclusives) are other products and are left out.",
});

export const MERCH_ITEMS: readonly MerchItem[] = [
  // ─── Video games ───
  GAME("pokemon-pokopia-switch-2", "Pokémon Pokopia (Nintendo Switch 2)", "Pokemon Pokopia Nintendo Switch 2", ["pokopia"], 96, "The Pokémon life-sim on Nintendo Switch 2, sold as a game-key card.", { not: SW2_NOT }),
  GAME("pokemon-legends-z-a-switch-2-edition", "Pokémon Legends: Z-A Nintendo Switch 2 Edition", "Pokemon Legends Z-A Nintendo Switch 2 Edition", ["legends", "z a", "switch 2"], 94, "The Switch 2 Edition of the 2025 Legends game set in Lumiose City, where Mega Evolution returns. Plays on Switch 2 only.", { not: SW2_NOT }),
  GAME("pokemon-legends-z-a-switch", "Pokémon Legends: Z-A (Nintendo Switch)", "Pokemon Legends Z-A Nintendo Switch", ["legends", "z a", "switch"], 90, "The original Switch version of Pokémon Legends: Z-A, set in Lumiose City; it also plays on Switch 2."),
  GAME("nintendo-switch-2-pokemon-legends-z-a-bundle", "Nintendo Switch 2 + Pokémon Legends: Z-A bundle", "Nintendo Switch 2 Pokemon Legends Z-A Bundle", ["switch 2", "legends", "z a", "bundle|console"], 92, "Nintendo's Switch 2 console bundled with Pokémon Legends: Z-A.", { not: ["code only", "game only", "case only", "japanese", "used", "refurbished", "renewed"], floorUsd: 300 }),
  GAME("pokemon-scarlet", "Pokémon Scarlet (Nintendo Switch)", "Pokemon Scarlet Nintendo Switch", ["scarlet"], 70, "The 2022 open-world game set in the Paldea region; Koraidon is its legendary.", { not: [...SW1_NOT, "violet", "area zero", "hidden treasure", "double pack", "dlc"] }),
  GAME("pokemon-violet", "Pokémon Violet (Nintendo Switch)", "Pokemon Violet Nintendo Switch", ["violet"], 70, "The 2022 open-world game set in the Paldea region; Miraidon is its legendary.", { not: [...SW1_NOT, "scarlet", "area zero", "hidden treasure", "double pack", "dlc"] }),
  GAME("pokemon-scarlet-hidden-treasure-area-zero", "Pokémon Scarlet + The Hidden Treasure of Area Zero", "Pokemon Scarlet Hidden Treasure of Area Zero", ["scarlet", "area zero"], 58, "Pokémon Scarlet in one box with both parts of its DLC, The Teal Mask and The Indigo Disk.", { not: [...SW1_NOT, "violet"] }),
  GAME("pokemon-violet-hidden-treasure-area-zero", "Pokémon Violet + The Hidden Treasure of Area Zero", "Pokemon Violet Hidden Treasure of Area Zero", ["violet", "area zero"], 58, "Pokémon Violet in one box with both parts of its DLC, The Teal Mask and The Indigo Disk.", { not: [...SW1_NOT, "scarlet"] }),
  GAME("pokemon-legends-arceus", "Pokémon Legends: Arceus (Nintendo Switch)", "Pokemon Legends Arceus Nintendo Switch", ["legends", "arceus"], 62, "The 2022 action RPG set long ago in the Hisui region, the forerunner of Legends: Z-A."),
  GAME("pokemon-sword", "Pokémon Sword (Nintendo Switch)", "Pokemon Sword Nintendo Switch", ["sword"], 50, "The 2019 main-series game set in the Galar region; Zacian is its legendary.", { not: [...SW1_NOT, "shield", "expansion pass", "double pack"] }),
  GAME("pokemon-shield", "Pokémon Shield (Nintendo Switch)", "Pokemon Shield Nintendo Switch", ["shield"], 50, "The 2019 main-series game set in the Galar region; Zamazenta is its legendary.", { not: [...SW1_NOT, "sword", "expansion pass", "double pack", "screen protector", "protector"] }),
  GAME("pokemon-brilliant-diamond", "Pokémon Brilliant Diamond (Nintendo Switch)", "Pokemon Brilliant Diamond Nintendo Switch", ["brilliant diamond"], 44, "The 2021 remake of Pokémon Diamond, in the Sinnoh region.", { not: [...SW1_NOT, "shining pearl", "double pack"] }),
  GAME("pokemon-shining-pearl", "Pokémon Shining Pearl (Nintendo Switch)", "Pokemon Shining Pearl Nintendo Switch", ["shining pearl"], 44, "The 2021 remake of Pokémon Pearl, in the Sinnoh region.", { not: [...SW1_NOT, "brilliant diamond", "double pack"] }),
  GAME("pokemon-lets-go-pikachu", "Pokémon: Let's Go, Pikachu! (Nintendo Switch)", "Pokemon Let's Go Pikachu Nintendo Switch", ["lets go|let s go", "pikachu"], 46, "The 2018 Kanto adventure with Pikachu as your partner, built around Pokémon GO-style catching.", { not: [...SW1_NOT, "eevee", "poke ball plus"] }),
  GAME("pokemon-lets-go-eevee", "Pokémon: Let's Go, Eevee! (Nintendo Switch)", "Pokemon Let's Go Eevee Nintendo Switch", ["lets go|let s go", "eevee"], 46, "The 2018 Kanto adventure with Eevee as your partner, built around Pokémon GO-style catching.", { not: [...SW1_NOT, "pikachu", "poke ball plus"] }),
  GAME("pokemon-mystery-dungeon-rescue-team-dx", "Pokémon Mystery Dungeon: Rescue Team DX", "Pokemon Mystery Dungeon Rescue Team DX Nintendo Switch", ["mystery dungeon", "rescue team"], 40, "The 2020 remake of the dungeon-crawler where you play as a Pokémon."),
  GAME("new-pokemon-snap", "New Pokémon Snap (Nintendo Switch)", "New Pokemon Snap Nintendo Switch", ["new pokemon snap"], 40, "The 2021 photo game: ride through the Lental region and photograph wild Pokémon."),
  GAME("detective-pikachu-returns", "Detective Pikachu Returns (Nintendo Switch)", "Detective Pikachu Returns Nintendo Switch", ["detective pikachu", "returns"], 36, "The 2023 mystery adventure with the talking, coffee-loving Pikachu."),
  GAME("pokken-tournament-dx", "Pokkén Tournament DX (Nintendo Switch)", "Pokken Tournament DX Nintendo Switch", ["pokken", "tournament"], 28, "The Pokémon fighting game, in its 2017 Switch edition."),

  // ─── LEGO Pokémon (set numbers and piece counts as LEGO lists them) ───
  LEGO("72152", "Pikachu & Poké Ball", 93, "LEGO's display model of Pikachu with a Poké Ball, one of the first LEGO Pokémon sets of February 2026."),
  LEGO("72153", "Venusaur, Charizard & Blastoise", 95, "The large display set of the three Kanto starter evolutions, LEGO's flagship Pokémon build."),
  LEGO("72151", "Eevee", 88, "A 587-piece buildable Eevee, the entry set of LEGO's first Pokémon wave."),
  LEGO("72154", "Iconic Trainer Moments", 90, "A 2,386-piece set of famous trainer scenes, the largest LEGO Pokémon build after the Kanto trio."),
  LEGO("72167", "Smart Play: Charizard vs Jolteon", 87, "A 751-piece Smart Play battle set; Smart Bricks included."),
  LEGO("72164", "Smart Play: Training House with Pikachu", 84, "A 400-piece Smart Play set with Pikachu; Smart Bricks included."),
  LEGO("72168", "Rayquaza", 82, "A 1,083-piece buildable Rayquaza."),
  LEGO("72160", "Arcanine", 76, "A 1,190-piece buildable Arcanine."),
  LEGO("72150", "Munchlax", 70, "A 757-piece buildable Munchlax."),
  LEGO("72165", "Smart Play: Umbreon vs Garchomp Championship Battle", 78, "An 831-piece Smart Play battle arena with Umbreon and Garchomp."),
  LEGO("72166", "Smart Play: Cubone & Gengar's Spooky Showdown", 72, "A 782-piece Smart Play set with Cubone and Gengar."),
  LEGO("72163", "Smart Play: Mewtwo's Lab Break", 74, "A 605-piece Smart Play set with Mewtwo."),
  LEGO("72162", "Smart Play: Eevee Treasure Hunt", 68, "A 623-piece Smart Play set with Eevee."),
  LEGO("72161", "Smart Play: Drone Mew", 64, "A 429-piece Smart Play set with Mew."),
  LEGO("72158", "Smart Play: Starter Battle", 66, "A 313-piece Smart Play set of a starter Pokémon battle."),
  LEGO("72156", "Smart Play: Trainer's Buggy Adventure", 58, "A 320-piece Smart Play set with a trainer's buggy."),
  LEGO("72155", "Smart Play: Berry Bash", 54, "A 240-piece Smart Play starter set."),
  LEGO("72157", "Smart Play: Cavern Clash", 54, "A 198-piece Smart Play starter set."),
  LEGO("72159", "Smart Play: Jigglypuff Concert", 56, "An 88-piece Smart Play set with Jigglypuff, the smallest LEGO Pokémon set."),
  LEGO("40868", "Up-Scaled Red Minifigure", 66, "A 930-piece up-scaled minifigure of Red, the original Pokémon trainer."),

  // ─── Plush ───
  SQUISH("Pikachu", 86),
  SQUISH("Snorlax", 80),
  SQUISH("Gengar", 78),
  SQUISH("Eevee", 76),
  SQUISH("Charmander", 72),
  SQUISH("Bulbasaur", 70),
  SQUISH("Squirtle", 70),
  SQUISH("Psyduck", 66),
  SQUISH("Jigglypuff", 62),
  SQUISH("Mewtwo", 58),
  { slug: "pokemon-snorlax-jumbo-plush", cat: "plush", name: "Pokémon Snorlax 24-inch jumbo plush", q: "Pokemon Snorlax 24 inch plush", must: ["snorlax", "plush", "24"], not: ["squishmallow", "keychain", "clip", "pillow case", "costume", "lot"], floorUsd: 20, hot: 74, blurb: "The big, sleepy Snorlax plush, about 24 inches long.", check: "Check the size: smaller Snorlax plush share the name." },
  { slug: "pokemon-pikachu-12-inch-plush", cat: "plush", name: "Pokémon Pikachu 12-inch plush", q: "Pokemon Pikachu 12 inch plush", must: ["pikachu", "plush", "12"], not: ["squishmallow", "keychain", "clip", "costume", "lot", "set of", "hat"], floorUsd: 10, hot: 72, blurb: "A classic 12-inch Pikachu plush from the official Pokémon toy line.", check: "Check the size and the licence tag: Pikachu plush is the most copied." },
  { slug: "pokemon-eevee-evolutions-plush-set", cat: "plush", name: "Pokémon Eevee evolutions 8-inch plush", q: "Pokemon Eevee 8 inch plush", must: ["eevee", "plush", "8"], not: ["squishmallow", "keychain", "clip", "costume", "lot"], floorUsd: 8, hot: 60, blurb: "An 8-inch Eevee plush from the official Pokémon toy line.", check: "Check the size in the listing." },

  // ─── Figures & toys ───
  FUNKO("Pikachu", 74),
  FUNKO("Charizard", 76),
  FUNKO("Gengar", 66),
  FUNKO("Eevee", 64),
  FUNKO("Snorlax", 62),
  FUNKO("Mewtwo", 62),
  FUNKO("Lucario", 56),
  FUNKO("Bulbasaur", 54),
  FUNKO("Charmander", 58),
  FUNKO("Squirtle", 54),
  { slug: "mega-pokemon-motion-charizard", cat: "figures-toys", name: "MEGA Pokémon Motion Charizard", q: "MEGA Pokemon Motion Charizard", must: ["mega", "motion", "charizard"], not: ["lego", "used", "instructions only", "lot"], floorUsd: 40, hot: 70, blurb: "MEGA's large buildable Charizard with a hand crank that flaps its wings." },
  { slug: "mega-pokemon-jumbo-pikachu", cat: "figures-toys", name: "MEGA Pokémon Jumbo Pikachu", q: "MEGA Pokemon Jumbo Pikachu", must: ["mega", "jumbo", "pikachu"], not: ["lego", "used", "lot", "plush"], floorUsd: 20, hot: 64, blurb: "MEGA's big buildable Pikachu figure." },
  { slug: "mega-pokemon-motion-pikachu", cat: "figures-toys", name: "MEGA Pokémon Motion Pikachu", q: "MEGA Pokemon Motion Pikachu", must: ["mega", "motion", "pikachu"], not: ["lego", "used", "lot", "jumbo"], floorUsd: 40, hot: 60, blurb: "MEGA's moving buildable Pikachu: turn the crank and it runs." },
  { slug: "mega-pokemon-kanto-region-team", cat: "figures-toys", name: "MEGA Pokémon Kanto Region Team", q: "MEGA Pokemon Kanto Region Team", must: ["mega", "kanto", "team"], not: ["lego", "used", "lot"], floorUsd: 15, hot: 52, blurb: "MEGA's set of buildable Kanto Pokémon." },
  { slug: "pokemon-battle-figure-multi-pack", cat: "figures-toys", name: "Pokémon Battle Figure multi-pack", q: "Pokemon Battle Figure Multi Pack", must: ["battle figure", "pack"], not: ["funko", "lot", "used", "loose", "custom"], floorUsd: 10, hot: 56, blurb: "Jazwares' packs of small, posed Pokémon battle figures, a stocking-filler favourite.", check: "Packs differ in how many figures they hold: check the count." },
  { slug: "pokemon-clip-n-go-poke-ball-belt-set", cat: "figures-toys", name: "Pokémon Clip 'N' Go Poké Ball belt set", q: "Pokemon Clip N Go Poke Ball Belt Set", must: ["clip", "go", "belt"], not: ["lot", "used", "loose"], floorUsd: 10, hot: 50, blurb: "A toy trainer's belt with Poké Balls that hold small Pokémon figures." },
  { slug: "pokemon-carry-case-playset", cat: "figures-toys", name: "Pokémon Carry Case playset", q: "Pokemon Carry Case Playset", must: ["carry case", "playset|play set"], not: ["lot", "used", "switch", "card"], floorUsd: 12, hot: 46, blurb: "A Poké Ball-themed playset that opens into a scene for figures and closes to carry." },
  { slug: "pokemon-holiday-advent-calendar", cat: "books-board-games", name: "Pokémon Holiday Advent Calendar (toy)", q: "Pokemon Holiday Advent Calendar figures", must: ["advent calendar"], not: ["trading card", "tcg", "card game", "funko", "lego", "used", "opened", "empty"], floorUsd: 15, hot: 84, blurb: "The toy advent calendar with small Pokémon figures and accessories behind 24 doors.", check: "The Pokémon TCG's card calendar is a different product." },

  // ─── Card accessories ───
  { slug: "ultra-pro-penny-sleeves-100", cat: "card-accessories", name: "Ultra PRO penny sleeves (100)", q: "Ultra PRO Penny Sleeves 100 Count", must: ["ultra pro", "sleeve", "100"], not: ["toploader", "top loader", "lot of", "binder", "japanese size", "small size"], floorUsd: 1, hot: 70, blurb: "Soft, clear sleeves: the first layer of protection for every card worth keeping." },
  { slug: "ultra-pro-toploaders-3x4-25", cat: "card-accessories", name: "Ultra PRO 3×4 toploaders (25)", q: "Ultra PRO Toploaders 3x4 Regular 25 Count", must: ["ultra pro", "toploader|top loader|top loaders", "25"], not: ["magnetic", "one touch", "binder", "graded"], floorUsd: 2, hot: 68, blurb: "Rigid 3×4 inch holders for a sleeved card you want kept flat." },
  { slug: "ultra-pro-one-touch-magnetic-35pt", cat: "card-accessories", name: "Ultra PRO ONE-TOUCH magnetic holder 35pt", q: "Ultra PRO ONE-TOUCH Magnetic Card Holder 35pt", must: ["ultra pro", "one touch", "35"], not: ["stand only", "graded"], floorUsd: 2, hot: 62, blurb: "A UV-protected magnetic case for your best single, sized for standard 35pt cards." },
  { slug: "ultra-pro-pokemon-9-pocket-portfolio", cat: "card-accessories", name: "Ultra PRO Pokémon 9-pocket portfolio", q: "Ultra PRO Pokemon 9-Pocket Portfolio", must: ["ultra pro", "pokemon", "9 pocket", "portfolio|binder"], not: ["pages only", "refill", "lot", "used", "4 pocket"], floorUsd: 8, hot: 66, blurb: "Ultra PRO's officially licensed Pokémon binder with 9-pocket pages." },
  { slug: "vault-x-9-pocket-exo-tec-zip-binder", cat: "card-accessories", name: "Vault X 9-pocket Exo-Tec zip binder", q: "Vault X 9 Pocket Exo-Tec Zip Binder", must: ["vault x", "9 pocket", "zip"], not: ["pages only", "refill", "used", "4 pocket", "12 pocket"], floorUsd: 10, hot: 64, blurb: "A zip-up binder with side-loading 9-pocket pages, a collectors' favourite." },
  { slug: "ultra-pro-pokemon-deck-protector-sleeves", cat: "card-accessories", name: "Ultra PRO Pokémon deck protector sleeves", q: "Ultra PRO Pokemon Deck Protector Sleeves 65", must: ["ultra pro", "pokemon", "sleeve", "65"], not: ["binder", "playmat", "lot", "used", "japanese size", "small size"], floorUsd: 4, hot: 56, blurb: "Ultra PRO's officially licensed Pokémon art sleeves, 65 to a pack, standard size." },
  { slug: "dragon-shield-matte-sleeves-100", cat: "card-accessories", name: "Dragon Shield matte sleeves (100)", q: "Dragon Shield Matte Sleeves Standard Size 100", must: ["dragon shield", "matte", "100"], not: ["japanese", "small", "binder", "deck box", "lot of", "perfect fit", "inner"], floorUsd: 5, hot: 60, blurb: "Durable matte sleeves for playing decks, 100 standard-size sleeves." },
  { slug: "ultimate-guard-boulder-deck-case-100", cat: "card-accessories", name: "Ultimate Guard Boulder deck case 100+", q: "Ultimate Guard Boulder Deck Case 100+ Standard Size", must: ["ultimate guard", "boulder", "100"], not: ["lot", "used", "80"], floorUsd: 2, hot: 50, blurb: "A hard deck box that holds 100 sleeved standard-size cards." },
  { slug: "ultra-pro-pokemon-playmat", cat: "card-accessories", name: "Ultra PRO Pokémon playmat", q: "Ultra PRO Pokemon Playmat", must: ["ultra pro", "pokemon", "playmat|play mat"], not: ["sleeve", "binder", "used", "lot", "tube only"], floorUsd: 10, hot: 48, blurb: "An officially licensed Pokémon play surface with Ultra PRO's rubber backing." },
  { slug: "bcw-800-count-card-storage-box", cat: "card-accessories", name: "BCW 800-count card storage box", q: "BCW 800 Count Storage Box", must: ["bcw", "800"], not: ["lot of", "used", "5000", "3200"], floorUsd: 2, hot: 44, blurb: "A cardboard storage box that holds about 800 unsleeved cards, for bulk." },
  { slug: "ultra-pro-pokemon-full-view-deck-box", cat: "card-accessories", name: "Ultra PRO Pokémon Full-View deck box", q: "Ultra PRO Pokemon Full View Deck Box", must: ["ultra pro", "pokemon", "deck box"], not: ["sleeve", "binder", "used", "lot"], floorUsd: 3, hot: 46, blurb: "Ultra PRO's officially licensed Pokémon deck box with a full-view window." },

  // ─── Gaming accessories ───
  { slug: "poke-ball-plus", cat: "gaming-accessories", name: "Poké Ball Plus", q: "Poke Ball Plus Nintendo Switch", must: ["poke ball plus"], not: ["case only", "strap only", "used", "lot", "replacement", "let s go"], floorUsd: 20, hot: 68, blurb: "Nintendo's Poké Ball-shaped controller for the Let's Go games, which also works as a Pokémon GO Plus." },
  { slug: "pokemon-go-plus-plus", cat: "gaming-accessories", name: "Pokémon GO Plus +", q: "Pokemon GO Plus +", must: ["go plus"], not: ["case only", "strap only", "used", "lot", "replacement", "auto catch", "autocatch", "dual", "brook", "datel", "pocket egg"], floorUsd: 25, hot: 66, blurb: "The Poké Ball-shaped device that plays Pokémon GO and tracks sleep in Pokémon Sleep from your pocket." },
  { slug: "powera-wireless-controller-pikachu", cat: "gaming-accessories", name: "PowerA wireless controller, Pokémon design", q: "PowerA Enhanced Wireless Controller Nintendo Switch Pokemon", must: ["powera", "controller", "pokemon"], not: ["used", "lot", "skin", "decal"], floorUsd: 20, hot: 54, blurb: "PowerA's officially licensed wireless Switch controller in a Pokémon design." },
  { slug: "powera-switch-case-pokemon", cat: "gaming-accessories", name: "PowerA Nintendo Switch case, Pokémon design", q: "PowerA Protection Case Nintendo Switch Pokemon", must: ["powera", "case", "pokemon"], not: ["used", "lot", "controller"], floorUsd: 10, hot: 50, blurb: "PowerA's officially licensed carry case for Switch in a Pokémon design.", check: "Check the case fits your console: Switch, Switch OLED and Switch 2 differ in size." },

  // ─── Books & board games ───
  { slug: "pokemon-super-extra-deluxe-essential-handbook", cat: "books-board-games", name: "Pokémon Super Extra Deluxe Essential Handbook", q: "Pokemon Super Extra Deluxe Essential Handbook", must: ["super extra deluxe", "handbook"], not: ["lot", "used", "kindle"], floorUsd: 6, hot: 64, blurb: "Scholastic's thick guide to every Pokémon it covers, with stats and facts for each." },
  { slug: "monopoly-pokemon-edition", cat: "books-board-games", name: "Monopoly: Pokémon Edition", q: "Monopoly Pokemon Edition board game", must: ["monopoly", "pokemon"], not: ["used", "lot", "replacement", "pieces only", "card only"], floorUsd: 12, hot: 60, blurb: "Hasbro's Monopoly with Pokémon in place of the properties." },
  { slug: "my-pokemon-cookbook", cat: "books-board-games", name: "My Pokémon Cookbook", q: "My Pokemon Cookbook", must: ["pokemon cookbook"], not: ["used", "lot", "kindle"], floorUsd: 6, hot: 42, blurb: "The official cookbook of Pokémon-shaped recipes." },
  { slug: "pokemon-adventures-collectors-edition-box", cat: "books-board-games", name: "Pokémon Adventures Collector's Edition (manga)", q: "Pokemon Adventures Collector's Edition", must: ["pokemon adventures", "collector"], not: ["used", "lot", "kindle"], floorUsd: 6, hot: 40, blurb: "Viz's collector's edition of the long-running Pokémon Adventures manga.", check: "Volumes are sold separately: check the volume number." },
];

export const MERCH_ITEM_BY_SLUG: ReadonlyMap<string, MerchItem> = new Map(MERCH_ITEMS.map((i) => [i.slug, i]));
