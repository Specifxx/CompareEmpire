// Shops' misspellings of the words that say which product a title is. Each one gave its listing a page of its own, missing from the
// comparison it belonged in ("Geninja ex Box", "Delta Reign Checklane (Spirtzee)", "Prismatic Evolutions Elektross ex …"). Only words
// that are nothing else in any language our shops write in: "Evoli" is Eevee in German and French, so it is not here.
const SPELLING: Record<string, string> = {
  aloan: "alolan",
  bososter: "booster",
  celebeations: "celebrations",
  checkline: "checklane",
  eague: "league",
  elektross: "eelektross",
  embroar: "emboar",
  executor: "exeggutor",
  geninja: "greninja",
  greninga: "greninja",
  ghastly: "gastly",
  kangashkan: "kangaskhan",
  kangashkhan: "kangaskhan",
  luminose: "lumiose",
  meowscara: "meowscarada",
  minitin: "mini tin",
  minitins: "mini tins",
  moltress: "moltres",
  pokemom: "pokemon",
  prem: "premium",
  premieum: "premium",
  prizmatic: "prismatic",
  salamance: "salamence",
  sigle: "single",
  sisngle: "single",
  speciel: "special",
  spirtzee: "spritzee",
  spitzee: "spritzee",
  stike: "strike",
  sylvion: "sylveon",
  terapagoss: "terapagos",
  tpokemon: "pokemon",
  vivillion: "vivillon",
  whimsicot: "whimsicott",
  zoraora: "zeraora",
};
// ("POK?MON", "Pok mon GO": an Australian and a New Zealand shop's é, lost on the way.)
const MISSPELT = new RegExp(`\\b(?:${Object.keys(SPELLING).join("|")})\\b|\\bblack\\s+blot\\b|(?<=\\bbattle\\s)dk\\b|\\bpok(?:[?\\s]|√â)mon\\b`, "gi");

/** The title with those words spelt right, in the capitals the shop used. */
export function fixSpelling(title: string): string {
  return title.replace(MISSPELT, (w) => {
    const right = SPELLING[w.toLowerCase()] ?? (/^dk$/i.test(w) ? "deck" : /^pok/i.test(w) ? "pokemon" : "black bolt");
    if (w === w.toUpperCase()) return right.toUpperCase();
    return /^[A-Z]/.test(w) ? right.replace(/\b[a-z]/g, (c) => c.toUpperCase()) : right;
  });
}
