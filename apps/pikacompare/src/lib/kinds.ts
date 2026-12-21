// Kinds of product, shared by the server data layer and the browser (no node imports here).
export type Kind = "mini-tin" | "tin" | "pack" | "collection" | "premium" | "etb" | "bundle" | "box" | "deck" | "build-battle";

export const KIND_LABEL: Record<Kind, string> = {
  "mini-tin": "Mini tin",
  tin: "Tin",
  pack: "Packs & blisters",
  collection: "Collection box",
  premium: "Premium collection",
  etb: "Elite Trainer Box",
  bundle: "Booster bundle",
  box: "Booster box",
  deck: "Ready-to-play deck",
  "build-battle": "Build & Battle",
};
