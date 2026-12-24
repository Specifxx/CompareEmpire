// Temporary: which in-stock listings the importer names but does not price, by reason. Never merged.
import { readFileSync, writeFileSync } from "node:fs";
import { get, robotsAllows, sleep, REQUEST_DELAY_MS } from "../src/lib/scrape-http";
import { isPokemonCollection } from "../src/lib/feeds";
import { identifyAny, isIdentity, foreignByHandle, damagedByHandle, floorCents, decodeEntities } from "../src/lib/sealed-title";
import { isPickupOnly, isTitledNotPosted, isCounterTagged, pickupText } from "../src/lib/pickup-only";
import { isInviteOnly, inviteOnlyUrl, gatedRelease, inviteText } from "../src/lib/invite-only";
import { optionFaults } from "../src/lib/listing-options";
import { feedCountry, type StoreConfig } from "../src/lib/stores";
const stores = (JSON.parse(readFileSync("src/data/stores.json", "utf8")) as StoreConfig[]).filter((s) => s.platform === "shopify");
const phrase = (t: string, f: (x: string) => boolean) => {
  for (const s of t.split(/\n|(?<=[.!?])\s+/)) if (f(s)) { const w = s.replace(/\s+/g, " ").trim(); for (let i = 0; i < w.length; i += 60) { const c = w.slice(i, i + 180); if (f(c)) return c; } return w.slice(0, 180); }
  return "(across sentences) ";
};
const out: any[] = [];
async function one(s: StoreConfig) {
  const allowed = await robotsAllows(s.base);
  const country = feedCountry(s);
  const seen = new Set<string>();
  const t: Record<string, number> = {}; const ex: Record<string, any[]> = {}; const cols: any = {};
  let kept = 0;
  for (const h of s.collections) {
    const path = h === "*" ? "/products.json" : `/collections/${h}/products.json`;
    if (!allowed(path)) { cols[h] = "robots"; continue; }
    const strict = !isPokemonCollection(h) && !s.pokemonCollections?.includes(h);
    for (let page = 1; page <= 8; page++) {
      await sleep(REQUEST_DELAY_MS);
      const d: any = await get(`${s.base}${path}?limit=250&page=${page}${country ? `&country=${country}` : ""}`);
      if (!d || !Array.isArray(d.products)) { if (page === 1) cols[h] = "failed"; break; }
      cols[h] = (cols[h] ?? 0) + d.products.length;
      for (const p of d.products) {
        if (seen.has(p.handle)) continue; seen.add(p.handle);
        const title = decodeEntities(p.title ?? "");
        const id = identifyAny(title, { strict });
        if (!isIdentity(id)) continue;
        if (!(p.variants ?? []).some((v: any) => v.available)) continue;
        const url = `${s.base}/products/${p.handle}`;
        const tags = Array.isArray(p.tags) ? p.tags : String(p.tags ?? "").split(",");
        const ptxt = pickupText([p.title, tags.join(", "), p.body_html]);
        const itxt = inviteText([p.title, tags.join(", "), p.body_html, ...(p.variants ?? []).map((v: any) => v.title)]);
        let why = "", more: any = "";
        const vs = p.variants.filter((v: any) => v.available);
        const faults = optionFaults(p.variants.map((v: any) => v.title), id);
        if (!id.jaSet && foreignByHandle(url, title)) why = "foreignHandle";
        else if (damagedByHandle(url)) why = "damagedHandle";
        else if (isTitledNotPosted(p.title)) why = "titleNotPosted";
        else if (isPickupOnly(ptxt)) { why = "pickup"; more = phrase(ptxt, isPickupOnly); }
        else if (isInviteOnly(itxt)) { why = "invite"; more = phrase(itxt, isInviteOnly); }
        else if (inviteOnlyUrl(url)) why = "inviteUrl";
        else if (gatedRelease(s.base, tags, p.title)) why = "gated";
        else if (vs.every((v: any) => v.requires_shipping === false)) { why = "noShippingFlag"; }
        else if (p.variants.every((v: any, i: number) => !v.available || v.requires_shipping === false || faults[i])) { why = "optionFault"; more = JSON.stringify(faults); }
        else if (vs.every((v: any) => Math.round(parseFloat(v.price) * 100) < floorCents(id.type, s.market, id.groupKey))) { why = "floor"; more = vs[0].price; }
        if (!why) { kept++; continue; }
        t[why] = (t[why] ?? 0) + 1;
        const l = (ex[why] ??= []); if (l.length < 5) l.push({ title, handle: p.handle, price: vs[0].price, variant: vs[0].title, grams: vs[0].grams, more });
      }
      if (d.products.length < 250) break;
    }
  }
  out.push({ store: s.key, market: s.market, kept, left: t, cols, ex });
}
(async () => {
  let n = 0;
  const end = Date.now() + 35 * 60_000;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (n < stores.length && Date.now() < end) { const s = stores[n++]; try { await one(s); } catch (e) { out.push({ store: s.key, error: String(e) }); } }
  }));
  writeFileSync("research/diag-left-out.json", JSON.stringify(out));
  console.log(out.length, "stores");
})();
