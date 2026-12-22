// Which of a listing's options is the product its title names (src/lib/listing-options.ts). Every case is a real listing of a shop we
// read, as it stood on 2026-12-22: title, then each option with what is wrong with it (null: it is the product). Add one per rule.
import { test } from "node:test";
import assert from "node:assert/strict";
import { optionFaults, otherProducts, type OptionFault } from "../src/lib/listing-options";
import { identifyAny, isIdentity } from "../src/lib/sealed-title";

type Case = [title: string, options: Record<string, OptionFault | null>];

function check(cases: Case[]) {
  for (const [title, options] of cases) {
    const id = identifyAny(title, { strict: false });
    assert.ok(isIdentity(id), `${title}: not read as a product`);
    const names = Object.keys(options);
    const faults = optionFaults(names, id);
    assert.deepEqual(Object.fromEntries(names.map((n, i) => [n, faults[i]])), options, title);
  }
}

test("a box, a case of them and a loose pack are three products", () => {
  check([
    ["Pokemon TCG Fusion Strike Booster Box", { "Booster Box": null, "Case (6 Booster Boxes)": "other" }],
    ["Pokemon Pitch Black 36-Pack Booster Box", { "Booster Box": null, "Booster pack": "other" }],
    ["Pokémon - Sun & Moon Unified Minds - Booster Box", { "Paquet de 10 cartes": "other", "Boîte de 36 paquets": null, "Caisse de 6 boîtes": "other" }],
    ["Pokémon TCG: Chaos Rising Booster Box", { "Booster Box": null, "Half Booster Box": "other" }],
    ["Brilliant Stars Booster Box", { "One Booster Box": null, "Two Booster Box": "other", "Six Booster Box (Case)": "other" }],
    ["Pokemon - TCG - Delta Reign Booster Box", { "Booster Box": null, "Booster Box + Case": "other" }],
    ["Delta Reign Booster Box", { "1x Booster Box": null, "Factory Sealed Case of 6 Booster Boxes (FREE Double Box Shipping)": "other" }],
    ["Mega Evolution Booster Box", { Enhanced: "other", "Non-Enhanced": null }],
    ["Pokemon Lost Origin Booster Pack/Box", { "Booster / Pack": null, "Booster / Box": "other", "Booster / Case (6 Boxes)": "other", "Sleeved Booster / Sleeved Booster": "other" }],
    ["Pokemon Journey Together Booster", { box: "other", packs: null }],
    ["Scarlet & Violet: 151 - Elite Trainer Box", { "151 Booster Pack": "other" }],
    ["Pokemon - Obsidian Flames Pack", { "Single Sleeved Pack": "other", "24x Bundle Deal": "other" }],
  ]);
});

test("a Japanese box holds 10, 16, 20 or 30 packs; fifteen loose boosters are not one", () => {
  check([
    ["Japanese Pokémon - sv10 - Glory of Team Rocket (Destined Rivals) - Booster Box", { "1 Booster Pack": "other", "Sealed Box of 30 Packs": null, "12 Booster Boxes": "other" }],
    ["Display Storm Emeralda - M6 - Japonais", { "NO Peri*": "unsealed", "SCELLE (avec film)": null, "15 Boosters (origine Pokémon Center sans quotas)": "other" }],
    ["Pokémon Scarlet & Violet Black Bolt Deluxe Booster Box (Japanese)", { "Paquet de 35 cartes": "other", "Boite de 4 paquets": "other" }],
  ]);
});

test("bundles, trainer boxes, tins and blisters: one of it, not a display, a case or a set", () => {
  check([
    ["Mega Evolution-Ascended Heroes Booster Bundle (6 Packs)", { "[1] Sealed Booster Bundle": null, "[25] Sealed Booster Bundle Case": "other" }],
    ["Scarlet & Violet 151- Booster Bundle", { "Booster Bundle Display (Sealed)": "other" }],
    ["Pokemon TCG Scarlet & Violet 3.5 Pokemon 151 Booster Bundle", { "Pokemon TCG Scarlet & Violet 3.5 Pokemon 151 Booster Bundle": null, "Pokemon TCG Scarlet & Violet 3.5 Pokemon 151 Single Pack": "other" }],
    ["Pokemon Celebrations - Pokémon Center Elite Trainer Box", { "Sealed Case of 4": "other" }],
    ["Pokémon - Mega Evolution Delta Reign - Elite Trainer Box", { "Boîte de 9 paquets": null, "Caisse de 10 boîtes": "other" }],
    ["Pokémon TCG: 30th Celebration Day and Night Mini Tin (2 Packs)", { "Day 5 Tins (10 Packs)": "other", "1 Tin (2 Packs)": null }],
    ["Pokémon TCG: Unova Mini Tin", { "Full Set of 8": "other" }],
    ["Pokémon TCG: Unova Mini Tins", { "Assorted Displays En, Mini Tin, Collectible Cards, 10-10044-101": null }],
    ["Pokemon - SV7 Stellar Crown Checklane Blister", { Horsea: null, "Porygon 2": null, "Porygon 2 + Horsea": "other" }],
    ["Pokemon TCG: 30th Celebration ex Tin", { "Sylveon & Greninja ex Tins": "other", "Sylveon ex Tin": null, "Greninja ex Tin": null }],
    ["Pokémon World Championships Deck 2025", { "Riley Mckay": null, "Liao Fu Guan": null, "Ensemble de 4": "other", "Display de 8": "other" }],
    ["Pokemon TCG: Klara / Cyrus Premium Tournament Collection", { "Klara Premium Tournament Collection": null, "Cyrus Premium Tournament Collection": null, "2 Premium Tournament Collections (1 of Each)": "other" }],
  ]);
});

test("another language is another product, an English word for the shop's own is not", () => {
  check([
    ["Mega Lucario ex Figure Collection Megaevolución", { Español: "language", Inglés: null }],
    ["Pokémon TCG: Phantasmal Flames Booster Display (36 packs)", { English: null, Spanish: "language", "Latin American Spanish": "language" }],
    ["Pokémon - Delta Reign - Booster Box", { Italiano: "language", English: null }],
    ["Pokemon Crown Zenith - Regieleki/Regidrago V Collection", { "Regieleki V": null, "Regidrago V": null, "Regidrago V - French": "language" }],
    ["30th Celebration Elite Trainer Box - 30th Celebration", { "German / Normal": "language" }],
    ["Charizard Display Gift Box", { Chino: "language", Español: "language" }],
    ["Pokémon First Partner Illustration Collection Series 2", { "English / Normal": null }],
  ]);
});

test("opened, unwrapped or damaged is not the sealed product", () => {
  check([
    ["Pokémon Nihil Zero M3 Japanese Booster Box (30 Packs)", { "Booster Box": null, "No Shrink Booster Box": "unsealed" }],
    ["Pokémon – Display M5 Abyss Eye (Japonais)", { Scéllé: null, "Non Scéllé": "unsealed" }],
    ["Pokemon 30th Celebration m6a Japanese Booster Box", { "Shrink wrapped": null, "no shrink wrap": "unsealed" }],
    ["Pokémon TCG: Vivid Voltage Booster Pack", { Sealed: null, "Opened Live": "unsealed" }],
    ["Pokemon - Scarlet & Violet Paldea Evolved Booster Box", { "Popolna škatla": null, "Poškodovana folija": "damaged", "Sealed case": "other" }],
    ["Pokemon - SV05 Temporal Forces Booster Box", { "Single Booster Box": null, "Hole In Seal": "damaged" }],
    ["Pokemon Silver Tempest - Pokémon Center Elite Trainer Box", { Good: null, "Tear/Rip/Imperfections": "damaged" }],
    ["Pokémon Sun & Moon Unbroken Bonds Booster Box | SM10", { "No Damage": null, "Slight Damage (small hole in plastic)": "damaged" }],
    ["Chilling Reign - Ice Rider Calyrex Elite Trainer Box (ENG)", { "B-Ware": "damaged", Normal: null }],
    ["30th Celebration Elite Trainer Box - Minor Defect | Pokemon TCG", { "Minor Defect / Box / Anime": "damaged" }],
  ]);
});

test("a price for collecting it at the shop is not a price we can send a visitor to", () => {
  check([
    ["Pokémon TCG: Pokémon Day 2027 Collection (PREORDER)", { "In-Store Pick Up": "pickup", Online: null }],
    ["Pokemon TCG Mega Evolutions 6 Delta Reign Booster Box", { Regular: null, "Pickup Only": "pickup" }],
  ]);
});

test("a single card named after its box or deck is no sealed product, whatever the option", () => {
  check([
    ["Mewtwo GX - Battle Academy 2020 (Fixed) [BA20-MWT]", { "English / Good / Normal": "card" }],
    ["Pikachu (4) (Movie) [Pikachu World Collection Promos]", { "Near Mint": "card", "Lightly Played": "card" }],
    ["Kyogre (Cracked Ice Holo) - Deck Exclusives #53 - Pokémon Single", { Holofoil: "card" }],
    ["Celebi - Mythical & Legendary Dream Shine Collection (Fixed) [CP5-002]", { "Coreano / Near Mint / Regolare": "card" }],
  ]);
});

test("a sealed box graded like a card is still the box", () => {
  check([
    ["League Battle Deck [Mega Greninja ex] [MCAP]", { "Near Mint / English / New": null, "Unopened / English / New": null }],
    ["Tag Team Powers Collection (Espeon & Deoxys GX)", { "Near mint (NM)": null, "Dents and creases on corners": "damaged" }],
    ["30th Celebration Classic Collection Pack | Pokemon TCG", { "Mint (M) / Booster pack / Anime": null }],
  ]);
});

test("one unnamed option is the product itself", () => {
  const box = identifyAny("Pokemon Surging Sparks Booster Box", { strict: false });
  assert.ok(isIdentity(box));
  assert.deepEqual(optionFaults(["Default Title"], box), [null]);
  assert.deepEqual(optionFaults([undefined], box), [null]);
  assert.deepEqual(optionFaults([], box), []);
});

// ── the other products a listing sells ───────────────────────────────────────

/** Each option, and the product (its key) it is priced as: null when it is the title's own, or no product of ours. */
function placed(cases: [title: string, options: Record<string, string | null>][]) {
  for (const [title, options] of cases) {
    const id = identifyAny(title, { strict: false });
    assert.ok(isIdentity(id), `${title}: not read as a product`);
    const names = Object.keys(options);
    const others = otherProducts(names, id);
    assert.deepEqual(Object.fromEntries(names.map((n, i) => [n, others.find((o) => o.options.includes(i))?.identity.groupKey ?? null])), options, title);
  }
}

test("the pack, the box and the case under one title are priced on their own pages", () => {
  placed([
    ["Pokemon Lost Origin Booster Pack/Box", { "Booster / Pack": null, "Booster / Box": "swsh11|booster-box", "Booster / Case (6 Boxes)": "swsh11|booster-box-case", "Sleeved Booster / Sleeved Booster": "swsh11|sleeved-booster" }],
    ["Pokémon - Sun & Moon Unified Minds - Booster Box", { "Paquet de 10 cartes": "sm11|booster-pack", "Boîte de 36 paquets": null, "Caisse de 6 boîtes": "sm11|booster-box-case" }],
    ["Pokémon - Mega Evolution Chaos Rising - Booster Bundle", { "Boîte de 6 paquets": null, "Caisse de 25 boîtes": "me4|booster-bundle-case" }],
    ["Pokémon TCG - Mega Evolution - Delta Reign - Elite Trainer Box", { "1 unit": null, "1 case": "me6|etb-case" }],
    ["Flowing Fists Elite Trainer Box", { "1 Elite Trainer Box": null, "Factory Sealed Case of 10 Elite Trainer Boxes (FREE Double Box Shipping)": "me7|etb-case" }],
    ["Pokémon TCG: 30th Celebration Elite Trainer Box", { "Elite Trainer Box [1 Box]": null, "Elite Trainer Box Case [10 Boxes]": "cel30|etb-case" }],
    ["Pokemon Journey Together Booster", { box: "sv9|booster-box", packs: null }],
    ["Scarlet & Violet: 151 - Elite Trainer Box", { "151 Booster Pack": "sv3pt5|booster-pack" }],
  ]);
});

test("a Japanese title's options are Japanese products", () => {
  placed([
    ["Pokémon Scarlet & Violet Black Bolt Booster Box (Japanese)", { "Paquets de 7 cartes": "ja-sv11b|jp-booster-pack", "Boîte de 20 paquets": null }],
    // Thirty-five cards are the Deluxe box's pack, four of them its box.
    ["Pokémon Scarlet & Violet Black Bolt Deluxe Booster Box (Japanese)", { "Paquet de 35 cartes": null }],
    ["Pokemon TCG: Inferno X Booster Box - ME2 [JAPANESE VER]", { "Booster pack": "ja-m2|jp-booster-pack", "Booster Box (Unshrinked)": null }],
    // Six boxes are six boxes: Japanese cases have no page.
    ["Japanese Pokemon: M6 - Aura Seeker Booster Box (Flowing Fists)", { "1x Booster Box": null, "6x Booster Boxes": null }],
  ]);
});

test("an option we have no page for, or cannot name, is priced nowhere", () => {
  placed([
    ["Pokemon - TCG - Delta Reign Booster Box", { "Booster Box": null, "Booster Box + Case": null }],
    ["Mega Evolution Booster Box", { Enhanced: null, "Non-Enhanced": null }],
    ["Pokémon TCG: Chaos Rising Booster Box", { "Booster Box": null, "Half Booster Box": null }],
    // Our bundle case holds 10 or 25 bundles: sixty packs are ten of them, sixty boxes are another product.
    ["Pokémon - Scarlet & Violet Paldean Fates - Booster Bundle", { "Boîte de 6 paquets": null, "Display de 10 boîtes": null, "Caisse de 60 boîtes": null }],
    ["Pokémon - Mega Evolution Pitch Black - Sleeved Pack", { "Paquet de 10 cartes": null, "Caisse de 144 paquets": null }],
    ["Pokemon Vivid Voltage Build & Battle", { Box: null, "Display (10 Boxes)": null }],
    ["Pokemon - Obsidian Flames Pack", { "Single Sleeved Pack": "sv3|sleeved-booster", "24x Bundle Deal": null }],
  ]);
});

test("the row is called what the product is called", () => {
  const nameOf = (title: string, option: string) => {
    const id = identifyAny(title, { strict: false });
    assert.ok(isIdentity(id));
    return otherProducts([option], id)[0]?.identity.name;
  };
  assert.equal(nameOf("Delta Reign Booster Box", "Factory Sealed Case of 6 Booster Boxes (FREE Double Box Shipping)"), "Delta Reign Booster Box Case");
  assert.equal(nameOf("Pokemon TCG: Inferno X Booster Box - ME2 [JAPANESE VER]", "Booster pack"), "Inferno X Japanese Booster Pack (M2)");
});
