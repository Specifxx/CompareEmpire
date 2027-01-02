import Link from "next/link";
import { Icon } from "@/components/Icon";
import { OutboundLink } from "@/components/OutboundLink";
import { REL_SPONSORED, REL_STORE, TCGPLAYER_RETAILER } from "@/lib/affiliate";
import { pokemonCardsPath, type PokemonCount } from "@/lib/card-pokemon";
import { CARDS_HUB, cardImage, cardLinkRel, cardPath, cardmarketUrl, finishesOf, mainFinish, money, type CardLite, type CardRow } from "@/lib/card-prices";

// The pieces of the card price pages (/card-prices, DECISIONS.md 2026-12-25). Server HTML, data only.

/** A plain GET form to the card search page: works without script. */
export function CardSearchForm({ q = "", className = "" }: { q?: string; className?: string }) {
  return (
    <form action={`${CARDS_HUB}/search`} method="get" role="search" aria-label="Search card prices" className={`flex items-center gap-2 rounded-full border border-line bg-surface p-1.5 pl-4 ${className}`}>
      <Icon name="search" size={18} className="shrink-0 text-faint" />
      <input name="q" type="search" defaultValue={q} placeholder="Card, set or number (Charizard 4/102)" aria-label="Card name, set or number" className="min-w-0 flex-1 bg-transparent py-1.5 text-base outline-none placeholder:text-faint" />
      <button type="submit" className="btn-primary min-h-10 px-5">
        Search
      </button>
    </form>
  );
}

export function CardTiles({ cards, setNames, eager = 0 }: { cards: readonly CardLite[]; setNames?: ReadonlyMap<string, string>; eager?: number }) {
  return (
    <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {cards.map((c, i) => (
        <li key={c.id}>
          <Link href={cardPath(c.set, c.s)} prefetch={false} rel={cardLinkRel(c.v)} className="card flex h-full flex-col p-3 hover:border-brand">
            <img src={cardImage(c.id)} alt={c.n} width={200} height={279} loading={i < eager ? "eager" : "lazy"} decoding="async" className="aspect-[5/7] w-full rounded-lg bg-raised object-contain" />
            <span className="mt-3 line-clamp-2 font-semibold leading-snug">{c.n}</span>
            <span className="mt-0.5 truncate text-xs text-muted">{[setNames?.get(c.set), c.no && `#${c.no}`].filter(Boolean).join(" · ")}</span>
            <span className="tabular mt-auto pt-2 font-semibold">{c.v ? money(c.v, "USD") : <span className="text-sm font-normal text-muted">No recent sales</span>}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

/** A Pokémon as a tile: its dearest card's photo, how many cards it has and the top price. Links to its card list. */
export function PokemonTiles({ list, eager = 0 }: { list: readonly PokemonCount[]; eager?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {list.map((p, i) => (
        <li key={p.slug}>
          <Link href={pokemonCardsPath(p.slug)} prefetch={false} className="card flex h-full flex-col p-3 hover:border-brand">
            <img src={cardImage(p.top.id)} alt={p.top.n} width={200} height={279} loading={i < eager ? "eager" : "lazy"} decoding="async" className="aspect-[5/7] w-full rounded-lg bg-raised object-contain" />
            <span className="mt-3 truncate font-semibold leading-snug">{p.name}</span>
            <span className="tabular mt-0.5 text-xs text-muted">
              {p.cards} {p.cards === 1 ? "card" : "cards"}, up to {money(p.top.v, "USD")}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

type Row = { name: string; what: string; currency: "USD" | "EUR"; at: (finish: string) => number | null; href: string; rel: string; retailer: string };

/** One row per marketplace, one column per printing, each figure in the currency that marketplace charges; none is called the cheapest. */
export function MarketPrices({ card, tcgHref, cm }: { card: CardRow; tcgHref: string; cm: CardRow["cm"] }) {
  const finishes = finishesOf(card.p);
  if (!finishes.length) return null;
  const rows: Row[] = [{ name: "TCGplayer", what: "Market price", currency: "USD", at: (f) => card.p[f] ?? null, href: tcgHref, rel: REL_SPONSORED, retailer: TCGPLAYER_RETAILER }];
  if (cm) {
    const main = mainFinish(card.p);
    rows.push({ name: "Cardmarket", what: "Trend price, Europe", currency: "EUR", at: (f) => (f === "Reverse Holofoil" ? cm[1] : f === main ? cm[0] : null), href: cardmarketUrl(cm[2]), rel: REL_STORE, retailer: "Cardmarket" });
  }
  return (
    <div className="mt-4 max-w-xl" data-ref-prices="">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs text-muted">
            <th scope="col" className="py-2 pr-2 font-medium">Marketplace</th>
            {finishes.map((f) => (
              <th key={f} scope="col" className="py-2 pl-2 text-right font-medium">{f.replace("Holofoil", "holo").replace(/^holo/, "Holo")}</th>
            ))}
            <th scope="col" className="py-2 pl-3 text-right font-medium">
              <span className="sr-only">Link</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} className="border-b border-line">
              <th scope="row" className="py-2 pr-2 text-left font-semibold">
                {r.name}
                <span className="block text-xs font-normal text-muted">{r.what}</span>
              </th>
              {finishes.map((f) => {
                const v = r.at(f);
                return (
                  <td key={f} className="tabular whitespace-nowrap py-2 pl-2 text-right font-semibold">
                    {v != null ? money(v, r.currency) : <span className="font-normal text-muted">–</span>}
                  </td>
                );
              })}
              <td className="py-2 pl-3 text-right">
                <OutboundLink href={r.href} rel={r.rel} retailer={r.retailer} placement="card-ref" aria-label={`This card at ${r.name}`} className="inline-flex min-h-10 items-center text-brand hover:underline">
                  link
                </OutboundLink>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-muted">Each price is in the marketplace&rsquo;s own currency, not converted, and before shipping. Read once a day.</p>
    </div>
  );
}
