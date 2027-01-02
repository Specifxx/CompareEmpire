"use client";

// "I own this" on a card's price page: pick the printing you own (only those with a TCGplayer price), then add it to your collection
// (src/lib/vault.ts), valued at that printing's TCGplayer market price in US$.
import { useState } from "react";
import { cardItemId } from "@/lib/vault";
import { VaultAddButton } from "./VaultAddButton";

export function CardOwnButton({ id, name, setSlug, setName, href, image, prices }: { id: number; name: string; setSlug: string; setName: string; href: string; image: string; prices: Record<string, number> }) {
  const options = Object.entries(prices).filter(([, c]) => c > 0).sort((a, b) => b[1] - a[1]);
  const [pick, setPick] = useState(options[0]?.[0] ?? "");
  if (!pick) return null;
  return (
    <div className="mt-5 max-w-xl">
      {options.length > 1 && (
        <div role="radiogroup" aria-label="Which printing do you own?" className="mb-2 flex flex-wrap gap-1.5 text-xs font-semibold">
          {options.map(([p]) => (
            <button key={p} type="button" role="radio" aria-checked={pick === p} onClick={() => setPick(p)} className={`min-h-9 rounded-full border px-3 ${pick === p ? "border-ink text-ink" : "border-line text-muted"}`}>
              {p}
            </button>
          ))}
        </div>
      )}
      <VaultAddButton
        key={pick}
        id={cardItemId(id, pick)}
        name={`${name}${options.length > 1 ? ` (${pick})` : ""} · ${setName}`}
        href={href}
        image={image}
        market="US"
        currency="USD"
        addedCents={prices[pick]}
        set={setSlug}
      />
    </div>
  );
}
