// Which eBay listings are NOT one new unit of a sealed product: shared by the importer (ebay-normalise.ts, ebay-sweep.ts) and the
// website's read path (ebay-read.ts drops a stored row that today's rules refuse). Pure; imports only the title normaliser, so the
// route's chain stays free of the importer's modules (tests/ebay-api.test.ts).
import { normalizeTitle, wrongCaseQuantity, type TypeKey } from "./sealed-title";
import { SETS } from "./sets";
import { JA_SETS } from "./sets-ja";

const CASE_TYPES = new Set<TypeKey>(["booster-box-case", "etb-case", "booster-bundle-case"]);

// eBay's own condition of a listing, in the words of every site we read. Not new, or a graded card: one card in a slab, whatever its title
// says ("2020 Pokemon Champion's Path Collection", Graded). "Ungraded" ("Nicht bewertet"), "Unspecified" and "New without tags" stay:
// sellers of sealed packs pick them because eBay's card category offers little else.
const NOT_NEW = /\b(?:used|pre-?owned|open(?:ed)?\s*box|new\s*other|like\s*new|very\s*good|good|acceptable|refurb\w*|neuwertig|sonstige|gebraucht|occasion|usato|usado|gebruikt|tweedehands|for\s*parts)\b|^(?:graded|bewertet|gradee?|valutata|gradata|gecategoriseerd)\b/;

/** Does eBay's condition say the listing is not new, or a graded card? (The sweep, the per-product searches and the read path all ask.) */
export function notNewCondition(condition: string | null | undefined): boolean {
  return !!condition && NOT_NEW.test(foldTitle(condition));
}

/**
 * Listings never handed to a product (the catalogue sweep AND the per-product searches), on top of what identify() and SEALED_NOISE refuse (tested on the accent-folded
 * title): Japanese products we have no page for ("Premium Trainer Box"; Japan's other wording: JAPANESE_WORDING), several units
 * ("Mini Tins (10-Pack)", "Full Set", "All 3", "Lot"), part of a product ("Missing Promo", "Coin Only", "No Packs"), a variant
 * left to chance ("One Variation Chosen At Random", "Assorted") and damage notes.
 */
const LISTING_REJECT = new RegExp(
  [
    "\\bconstructed\\s+(?:deck|starter)\\b|\\bpremium\\s+trainer\\s+box\\b",
    "\\btins\\b[^()]{0,40}\\(\\s*\\d+\\s*-?\\s*(?:pack|pk)s?\\s*\\)|\\b(?:full|complete|whole)\\s+set\\b|\\ball\\s+(?:[2-9]|three|four|five|six|eight|nine|ten)\\b|\\b(?:set|bundle|lot)\\s+of\\b|\\blots?\\b",
    // the contents of a product, not the product: "3 Promo Packs From Elite Trainer Box", "Energy Cards from ETB", "pulled from a booster box"
    "\\bfrom\\s+(?:an?\\s+|the\\s+)?(?:[\\w'&-]+\\s+){0,6}?(?:elite\\s+trainer\\s+box(?:es)?|etbs?|box(?:es)?|bundles?|collections?|tins?|upcs?|displays?|blisters?)\\b|\\b\\d{1,3}\\s*/\\s*\\d{2,3}\\b|\\bpromo\\s+packs?\\b|\\benergy\\s+(?:packs?|cards?)\\b|\\bpulled\\s+from\\b",
    "\\b(?:missing|without|w/o|removed|incomplete|partial|contents)\\b|\\b(?:coins?|promos?|cards?|pins?|tin|box|packs?|figure|jumbo|oversized?|posters?|sleeves?|playmats?|dice|binders?|energy|codes?|art|artwork|stickers?|patch(?:es)?|pouch(?:es)?)\\s+only\\b|\\bonly\\s+(?:the\\s+)?(?:poster|coin|pin|promo|sleeves?|playmat|dice|binder|box|tin)\\b|\\bno\\s+(?:packs?|boosters?|promos?|cards?|coins?)\\b",
    "\\brandom\\b|\\bassorted\\b|\\bvariation\\b|\\bchosen\\b|\\bvarious\\b|\\bstyles?\\s+may\\s+vary\\b|\\bmystery\\b|\\byou\\s+choose\\b|\\bchoose\\s+(?:your|one|from|between)\\b|\\bpick\\s+(?:your|one|from)\\b|\\byour\\s+choice\\b",
    "\\bdamage[ds]?\\b|\\bcrushed\\b|\\btorn\\b|\\bresealed\\b|\\bunsealed\\b|\\bempty\\b",
    // 2026-10-11 audit of the live price rows (1,854 rows judged by hand, 176 wrong):
    // a single card or promo: a card number ("Snorlax 051", "#139", "MEP 085"), a graded card, Trainer Tips / art cards, a promo set, a pulled card
    "\\b(?:psa|bgs|cgc|sgc|ace)\\s*\\d{1,2}(?:[.,]\\d)?\\b|\\bgrad(?:ed|e)?\\s*\\d|\\btrainer\\s+tips\\b|\\bart\\s+cards?\\b|\\bholo\\s+card\\b|\\bpromos?\\s*(?:and|&|\\/)\\s*posters?\\b|\\b(?:poster|pin|illustration|sticker|figure)\\s+collection\\s+promos?\\b|\\bpromo\\s+cards?\\s+(?:cosmos|pack\\s*fresh|only)\\b|\\bpack\\s*fresh\\b|\\b\\d\\s+cards?\\s+set\\b|\\b\\d+[\\s-]*inch\\b|\\$\\d|\\b\\d{1,3}[.,]\\d{1,3}\\s*g\\b|\\bheavy\\b(?!\\s+hitters)|^\\s*[2-9]\\s+(?:x\\s+)?pokemon\\b",
    // not sealed, or not a product: an opened one ("Open Live", "LIVE ONLY", "Open (Nearly Complete)"), wear and tear, a protector, an outer sleeve, a repack or a container
    "(?<!never\\s)(?<!not\\s)\\bopen(?:ed)?\\b|\\btears?\\b|\\bholes?\\b|\\bdents?\\b|\\bw\\/\\s*tear\\b|\\bthere'?s\\s+a\\s+rip\\b|\\b(?:a|with)\\s+rip\\b|\\bripped\\b|\\bflaws?\\b|\\bdefective\\b|\\bloch\\b|\\bcosmetic\\s+(?:wear|damage)\\b|\\bschutz\\w*|^\\s*(?:pet\\s+)?(?:plexi\\w*|acryl\\w*)|\\bprotector\\b|\\bouter\\s+sleeve\\b|\\bsampl(?:e|ing)\\b|\\bcandy\\b|\\bcontainer\\b|\\borgani[sz]er\\b|\\bjewel+(?:e?ry)\\b|\\bsurprise\\s+(?:mini\\s+)?tin\\b|\\bguaranteed\\b|\\brepack\\w*|\\btrick\\s+or\\s+trade\\b|\\bhongbao\\b|\\blunar\\b|\\bhalloween\\b|\\band\\s+others\\b",
    // several units: "4x", "2 Stuck", "alle 3", "pack of four", "(6) Bundle", "[36 Packs]", "ALL 36!"
    "\\b(?:[2-9]|1\\d)\\s*x\\b(?!\\s*(?:booster|boosters|packs?|cards?|etbs?|boxes|bundles?|tins?|booster\\s+box(?:es)?))|\\b\\d+\\s*(?:stuck|stk)\\b|\\balle\\s+\\d+\\b|\\bpack\\s+of\\s+(?:[2-9]|two|three|four|five|six)\\b|\\(\\s*\\d+\\s*\\)\\s*bundle\\b|\\[\\s*[1-9]\\d\\s*packs?\\s*\\]|\\ball\\s+\\d+\\b|\\b(?:10|[2-9])\\s+packungen\\b",
    // another language's edition: its own words (German, Italian, French set and product names), a language code, China
    "\\b(?:deu|ita|fra|esp|china|chinese|korean|gcc|vorbestellung|deutsch|deutsche|jahre)\\b|\\((?:de|fr|it|es)\\)|[|\\-]\\s*(?:de|fr|it|es)\\s*(?:$|[|(])|\\b(?:de|fr|it)\\s+sealed\\b",
    // the German, Italian and French names of sets, products and Pokémon, unless the listing says it is the English product
    "^(?!.*\\b(?:englisch|englische|english|eng|en|japanese|japan|japanisch\\w*|giapponese)\\b).*\\b(?:scharlach|lila|erhabene|helden|top\\s+trainer\\s+box|ttb|umschlage|tuten|erweiterungs\\w*|geisterflammen|paradoxrift|buio|pesto|megaentwicklung|amphinobi|florizarre|bisaflor|dracaufeu|glurak|optimale|ordnung|ewige|rivalen|zweier|beutel|wachsendes|umschl\\w*|fatale\\s+flammen|schicksale|nebel\\s+der\\s+sagen|silbersturm|verlorener\\s+ursprung|cronoforze|tempesta\\s+argentata|hyperball)\\b",
    // 2026-12-22, every stored title read again (14,943). A counterfeit that says so ("FAN MADE* 151 Sealed Booster Pack", "*Fake"), a
    // candle in a mini tin, ten "BAGS", "(2×)", an empty shop display, a page of several boxes to choose from ("151 / Prismatic / 30th / …")
    "\\bfan\\s*-?\\s*made\\b|\\bfake\\b|\\breplica\\b|\\b(?:home|hand)\\s*-?\\s*made\\b|\\bnot\\s+(?:authentic|genuine|official|real)\\b|\\b\\d+\\s+bags?\\b|\\b[2-9]\\s*×|\\bstore\\s+display\\b|(?:[^/]+\\s/\\s){6}",
    // one thing out of the box: a supporter card, a mini tin's art card, a pin, a coin, a deck's booklet, its cards
    "\\(\\s*(?:supporter|trainer|item|stadium)\\s*\\)|\\btin\\s+card\\b(?!\\s*game)|\\bdeluxe\\s+pin\\b(?!\\s+(?:collection|box))|\\b(?:box|etb|bundle|collection)\\b[^,&+]*(?<!\\bwith\\s)(?<!\\bwith\\sa\\s)\\b(?:coin|pin)\\s*$|\\bbooklet\\b|\\bsealed\\s+promos\\b|\\baccessories\\s*(?:and|&)\\s*promos\\b|\\bunwrapped\\b|\\b\\d+\\s+cards\\s+from\\b|\\bmaster\\s+set\\b|^(?!.*\\b(?:packs?|boosters?|sealed|new)\\b).*\\b(?:collection|battle)\\s+promos\\b",
    // opened on a stream, never posted sealed ("RIP LIVE ONLY … ETB")
    "\\blive\\s+only\\b|\\brip\\s+live\\b|\\brip\\s*(?:and|n|&)\\s*ship\\b",
    // another language's edition, in words the lists above miss, and China's own 151 ("151C: Collect 151 Surprises", "Hope Surprise")
    // 2026-12-22, the wrong listings that opened a price table: opened, torn or split ("Geöffnet!", "Bilder/Riss beachten", "Rip Underneath",
    // "split seal"), loose packs sold as a box ("Equivalent To A Full Booster Box", "36 Booster Packs Same As Booster Box"), several units
    // ("| 4 Packs | 2 Sets"), a shop's mixed display ("2-fach sortiert"), a printed-to-order lot ("Booster Cards Set 50-360 PCS") and one
    // promo out of the box ("Series 1 Promo GEN 4 Sinnoh")
    "\\bgeoffnet\\b|\\briss\\b|\\brip\\s+underneath\\b|\\bsplit\\s+seal\\b|\\b(?:equivalent\\s+to|same\\s+as)\\b|\\b[2-9]\\s+sets\\b|\\b[2-9]\\s*-?\\s*fach\\s+sortiert\\b|\\b\\d{2,3}\\s*-\\s*\\d{2,3}\\s*pcs\\b|\\bpromo\\s+gen\\s*\\d\\b",
    "\\bdifferent\\s+languages?\\b|\\(\\s*(?:es|spain)\\b|\\bfranzos\\w*|\\bitalien\\w*|\\bspanisch\\w*|\\bdeu(?:st|t)ch\\w*|\\b151\\s*c\\b|\\bhope\\s+su\\w*ise\\b|\\bcollect\\s+151\\b",
  ].join("|"),
  "i",
);

const foldTitle = (t: string) => normalizeTitle(t).toLowerCase();

// Japan's own wording, which a seller often writes without saying "Japanese": wrong on an English product's page, the ordinary name on a
// Japanese one ("Pokemon Card Game Scarlet & Violet High Class Pack Shiny Treasure ex Booster Box"), and so is "Booster Box de" (French).
const JAPANESE_WORDING =
  /\bexpansion\s+pack\b|\bhigh\s+class\s+pack\b|\bpokemon\s+card(?:\s+game)?\s*[:-]?\s*(?:mega|scarlet|sword|sun|xy|151)\b|\bjapanisch|\b(?:box|etb|bundle|display|pack|deck)\s+(?:de|ger)\b/;
// The Japanese flag says it too: "🇯🇵 Pokémon Booster Box Double Blaze Display SM10 … Sun & Moon" sat on the English Sun & Moon box's page.
const JAPAN_FLAG = /\u{1F1EF}\u{1F1F5}/u;

// A listing that names two DIFFERENT sets is a mixed lot or another set's product ("Pitch Black & Chaos Rising Booster Bundle",
// "Silver Tempest Elite Trainer Box ETB 151 Go"). Black Bolt and White Flare are sold together, so they count as one.
const SET_NAME = new RegExp(
  `\\b(?:${SETS.filter((x) => !x.generic && foldTitle(x.name).split(/\s+/).length >= 2)
    .map((x) => foldTitle(x.name))
    .sort((a, b) => b.length - a.length)
    .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .concat("151")
    .join("|")})\\b`,
  "g",
);
const SET_OF_NAME = new Map<string, string>([...SETS.filter((x) => !x.generic).map((x): [string, string] => [foldTitle(x.name), x.code === "rsv10pt5" ? "zsv10pt5" : x.code]), ["151", "sv3pt5"]]);
function namesTwoSets(t: string): boolean {
  const codes = new Set<string>();
  for (const m of t.matchAll(SET_NAME)) codes.add(SET_OF_NAME.get(m[0]) ?? m[0]);
  return codes.size >= 2;
}

/** Is this listing refused whatever product it is for (LISTING_REJECT, two sets named, on the accent-folded title)? `type`: of the product it
 *  is read as, when known: Japan's wording is refused everywhere but on a Japanese product. */
export function refusedListing(title: string, type?: TypeKey): boolean {
  const t = foldTitle(title);
  return LISTING_REJECT.test(t) || namesTwoSets(t) || (!type?.startsWith("jp-") && (JAPANESE_WORDING.test(t) || JAPAN_FLAG.test(title)));
}

// A card number ("Snorlax 051", "#139", "MEP 085", "SWSH139") on a box, ETB, bundle, pack, B&B box, UPC or case listing is that ONE card
// (a promo pulled from the product). Blisters, tins, decks and collections name the promo they come with, so there it is no sign.
const CARD_NUMBER = /\b0\d{2}\b|#\s?\d{2,3}\b|\b(?:mep|svp|svpen|bsp|smp|xyp|bwp)\s*-?\s*(?:en\s+)?(?:promo\s+)?\d{2,3}\b|\b(?:swsh|sm)\s*\d{3}\b/i;
const NO_CARD_NUMBER = new Set<TypeKey>(["etb", "pc-etb", "booster-box", "booster-bundle", "booster-pack", "sleeved-booster", "build-battle", "upc", "collection", "deck", "booster-box-case", "etb-case", "booster-bundle-case"]);

// A booster pack product is ONE pack: "5 Booster Packs", "Booster Pack x10", "(10 Packs)", "Packs" are lots of it.
const SEVERAL_PACKS = /\b(?:[2-9]|[1-9]\d)\s*(?:x\s*)?(?:sleeved\s+)?(?:booster\s+)?packs?\b|\(\s*\d+\s*packs?\s*\)|\bpacks\b|\bx\s*\d+\b|\b\d+\s*x\b/i;
// The Japanese pages' own: sellers write "Booster Packs" there for the one pack they sell ("SV9a Booster Packs", A$9), so only a number counts.
const SEVERAL_JP_PACKS =
  /\b(?:[2-9]|[1-9]\d)\s*(?:x\s*)?(?:booster\s+)?packs?\b|\b(?:[2-9]|[1-9]\d)\s+(?:[a-z]+\W+){1,3}packs\b|^\W*(?:pokemon\s+)?(?:tcg\s+)?(?:[2-9]|[1-9]\d)\s+[a-z].*\bpacks\b|\bx\s*(?:[2-9]|[1-9]\d)\b|\b(?:[2-9]|[1-9]\d)\s*x\b/;
// "151 ETB SEALED w/ case", "Booster Box with acrylic case", "Booster Box & Free Acrylic Case", "Display inkl. Acryl Case", "ETB W/ Arcylic
// Display Case", "ETB, Case Included": one item in a protector, not the case of six or ten.
const PROTECTOR = "(?:acr[yi]l\\w*|acylic|arcylic|perspex|plexi\\w*|pet|protective|magnetic|plastic|hard|clear)";
const WITH_A_CASE = new RegExp(
  `(?:\\bw\\/?|\\bwith\\b|\\bin\\b|\\+|&|\\band\\b|\\bplus\\b|\\bincl?\\w*\\.?|\\binkl\\w*\\.?)\\s*(?:an?\\s+)?(?:free\\s+)?(?:${PROTECTOR}[\\s-]*)?(?:cases?|protector)\\b|(?:\\bw\\/?|\\bwith\\b|\\+)\\s*(?:an?\\s+)?(?:${PROTECTOR}\\s+)?display\\s+case\\b|\\b${PROTECTOR}[\\s-]*(?:display\\s+)?case\\b|\\bcase\\s+included\\b|\\bincluded\\s+case\\b`,
  "i",
);
const NOT_PC = /\bnon[\s-]*(?:pokemon[\s-]*cent(?:er|re)|pc)\b|\bnot\s+(?:a\s+|the\s+)?(?:pokemon[\s-]*cent(?:er|re)|pc)\b/i;
// A box or ETB "Case Fresh" is one box from a case, not the case.
const CASE_FRESH = /\bcase[\s-]*fresh\b|\bfresh\s+(?:from|out\s+of)\s+(?:a\s+)?case\b|\bfrom\s+(?:an?\s+)?(?:sealed\s+|fresh\s+)*case\b|\bbuy\s+\d+\s*=/i;

// Japan's own name for a set ("Inferno X Booster Pack … (Phantasmal Flames)", "Ninja Spinner M4 (Chaos Rising)") is the Japanese product,
// whatever English set the seller adds. Not the names both languages use, and not a code: SV8 is a set in each.
const ENGLISH_SETS = new Set(SETS.map((x) => foldTitle(x.name)));
const JAPANS_NAME = new RegExp(
  `\\b(?:${JA_SETS.filter((x) => !x.nameless && !ENGLISH_SETS.has(foldTitle(x.name)) && !/^(?:scarlet|violet) ex$|\b151\b|^25th\b/.test(foldTitle(x.name)))
    .map((x) => foldTitle(x.name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|")})\\b`,
);

/** Is this listing, read as `type`, not one unit of that type: a multi-pack lot of a pack, a "case fresh" box for a case, sleeved boosters for a bundle? */
export function refusedForType(title: string, type: TypeKey): boolean {
  const t = foldTitle(title);
  if ((type === "booster-pack" || type === "sleeved-booster") && SEVERAL_PACKS.test(t)) return true;
  // A Japanese pack is one pack too ("10 Mega Brave Booster Packs", "Booster Pack (of 30 Packs)"), and never its box; "fresh from a box" is.
  if (type === "jp-booster-pack") {
    const pack = t.replace(/\binferno\s+x\b/g, " ").replace(/\b(?:from|of)\s+(?:an?\s+)?(?:(?:new|fresh|sealed|booster)\s+)*box(?:es)?\b/g, " ");
    if (SEVERAL_JP_PACKS.test(pack) || /\b(?:display|bundle|boxes|bx)\b|\bbox\b(?!\s*fresh)/.test(pack)) return true;
  }
  // (An English box may add it, and then says it is English: "Perfect Order (Nihil Zero) Booster Box English".)
  if (!type.startsWith("jp-") && JAPANS_NAME.test(t) && !/\b(?:english|englisch\w*|eng|en)\b/.test(t)) return true;
  if (CASE_TYPES.has(type) && (CASE_FRESH.test(t) || WITH_A_CASE.test(t))) return true;
  // A case holds a fixed number of units: "Booster Case x2", a 60-bundle master case, a sleeved case is another product (2026-11-07).
  if (CASE_TYPES.has(type) && wrongCaseQuantity(title, type)) return true;
  // "151 Elite Trainer Box, Non-Pokemon Center": the regular ETB, whatever "Pokemon Center" made the classifier read.
  if (type === "pc-etb" && NOT_PC.test(t)) return true;
  // A regular ETB page takes no Pokémon Center ETB ("Pokemon Centre ETB ... 11 Packs"), unless the listing says it is not one.
  if (type === "etb" && /\bpokemon[\s-]*cent(?:er|re)\b|\bpc\s+etb\b|\b11\s+(?:booster\s+)?packs\b/.test(t) && !NOT_PC.test(t)) return true;
  // A booster box is a box or a display: "[36 Packs] ... Booster Packs" are loose packs.
  if (type === "booster-box" && !/\b(?:box|boxes|display|displays)\b/.test(t)) return true;
  // "Half Booster Box (18 Packs)" is half of one ("half price" is a price); "Build & Battle Booster Box" is another product.
  if (type === "booster-box" && /\bhalf\b(?!\s*(?:-\s*)?(?:price|off))|\bbuild\s*(?:and|&)\s*battle\b/.test(t)) return true;
  // "36 Booster Packs No Box", "Booster Packs W/O Display Box", "Elite Trainer Box NO BOX/ ALL SEALED": what was in it, loose. (A box without its topper is a box.)
  if ((type === "booster-box" || type === "etb" || type === "pc-etb") && /\b(?:no|without|w\/?[o0])\s+(?:(?:outer|display|booster)\s+)*box\b(?!\s*topper)/.test(t)) return true;
  if (NO_CARD_NUMBER.has(type) && CARD_NUMBER.test(t.replace(/^\s*#\s?\d+\s*[-–:]\s*/, ""))) return true; // (a leading "#001 -" is a live sale's lot number)
  // A loose booster pack comes with no promo: "Booster Pack, Slowpoke Promo" is a blister or a pack plus a card.
  if ((type === "booster-pack" || type === "sleeved-booster") && /\bpromos?\b/.test(t)) return true;
  // The three-card pack from a dollar store or a trick-or-treat bag is not the ten-card booster.
  if ((type === "booster-pack" || type === "sleeved-booster") && /\b(?:3|three)\s*-?\s*cards?\b/.test(t)) return true;
  // An ETB or a booster box is not "ETB / 2 Pack Blister"; a 36-pack box is not an 18-pack display.
  if ((type === "etb" || type === "pc-etb" || type === "booster-box") && /\bblister\b/.test(t)) return true;
  // One blister, of one to three packs: "Checklane Blister sealed box 12packs", "Bundle - 9 Premium Checklane Promo's".
  if (type === "blister" && (/\b(?:[4-9]|[1-9]\d)\s*-?\s*(?:booster\s+)?packs?\b/.test(t) || /\b[2-9]\s+(?:premium\s+)?checklane\b/.test(t))) return true;
  // A blister's promo on its own: "Slowpoke Promo MEP 086 Pitch Black Checklane" (a card number, and no blister, pack or booster).
  if (type === "blister" && CARD_NUMBER.test(t) && !/\b(?:blister|pack|packs|booster|boosters|sealed)\b/.test(t)) return true;
  // A tin is one tin: "5 Pack Mini Tin Box" is five.
  if (type === "tin" && /\b[5-9]\s*(?:pack|pk)\s+(?:of\s+)?(?:mini\s+)?tins?\b/.test(t)) return true; // ("2 Pack Mini Tin": a tin holding two packs)
  // "Mini Tin 8er Pack": a shop display of eight.
  if (type === "tin" && /\b(?:[3-9]|[1-9]\d)er\b/.test(t)) return true;
  // The 30th's Classic Collection is sold by the pack: with no pack named, the listing is one of its cards ("Gengar (Prime) - 30th Classic Collection").
  if (type === "collection" && /\bclassic\s+collection\b/.test(t) && /\b30th\b/.test(t) && !/\b(?:packs?|boosters?|box|display)\b/.test(t)) return true;
  // The promo out of an Elite Trainer Box, in its own wrap: "Perfect Order: Tyrunt ETB Promo - Sealed".
  if (type === "etb" && /\betb\s+promos?\b/.test(t)) return true;
  // Both of a set's Elite Trainer Boxes in one listing: "Pokémon Center Elite Trainer Box (Lucario + Gardevoir)".
  if ((type === "etb" || type === "pc-etb") && /\(\s*[a-z]+\s*\+\s*[a-z]+\s*\)/.test(t)) return true;
  // A collection's promo set is its cards without the box ("Poster Collection Promo Card Set").
  if (type === "collection" && /\bpromo\s+(?:cards?\s+)?set\b/.test(t)) return true;
  // A booster pack is one pack: never a display, a bundle or a box of them ("box fresh" is a pack).
  if (type === "booster-pack" && /\b(?:display|bundle)\b|\bbox\b(?!\s*fresh)|\b(?:18|36)er\b/.test(t)) return true;
  // A Build & Battle Box is the box: not the prerelease deck, the promo or the four packs inside it.
  if (type === "build-battle" && (/\b(?:prerelease|pre-release|promo|stamped)\s+decks?\b|\bpack\s+of\s+four\b|\bprerelease\s+promo\b/.test(t) || (/\b(?:decks?|promo|stamped|tips|cards?)\b/.test(t) && !/\b(?:box|kit)\b/.test(t)))) return true;
  // "Silver Tempest Sunflora Build And Battle Box Promo" is the promo out of it.
  if (type === "build-battle" && /\b(?:box|kit)\s+promos?\s*$/.test(t)) return true;
  // A booster bundle is six packs: "Booster Bundle ... 3 Packs" is not one; "Pokemon Center Version" is the PC bundle.
  if (type === "booster-bundle" && (/\b[1-5]\s*(?:booster\s+)?packs?\b|\bmit\s+[1-5]\b/.test(t) || /\bpokemon[\s-]*cent(?:er|re)\b/.test(t))) return true;
  // "Sleeved Booster Bundle 4 Arts" is four sleeved boosters, not the 6-pack Booster Bundle.
  return type === "booster-bundle" && /\bsleeved\b/.test(t);
}

