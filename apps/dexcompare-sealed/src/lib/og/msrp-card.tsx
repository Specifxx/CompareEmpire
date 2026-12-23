// The picture a link to /us/in-stock-at-msrp shows on Reddit, Discord or X (2026-12-22): up to four products a US store has today at or
// near MSRP, each with its photo, its price and TPCi's MSRP. A Reddit link post shows its title and this picture and nothing else, and the
// page had the site's general card. Every row is one the page lists with a buy button (lib/near-retail-data.ts), so nothing here is a price
// the page cannot back. Photos are read when the picture is drawn (once a day: the route is CDN-held); one that fails is a plain tile.
import { ImageResponse } from "next/og";
import { NEAR_RETAIL_PCT } from "@/lib/near-retail";
import { asJpeg } from "@/lib/og/jpeg";
import { BRAND, BrandHeader, INK, LINE, MUTED, OG_SIZE, ogFonts } from "@/lib/og-card";
import { plateData } from "@/lib/og/photo-card";
import { SET_BY_CODE } from "@/lib/sets";
import { TYPE_BY_KEY, type TypeKey } from "@/lib/sealed-title";

/** One product type each before any repeats, the one people want most first. */
const ORDER: TypeKey[] = ["booster-box", "etb", "pc-etb", "booster-bundle", "build-battle", "booster-pack", "sleeved-booster"];

export interface MsrpPick {
  card: { slug: string; name: string; productType: string; setCode: string | null; imageUrl: string | null };
  msrpCents: number;
  preorder: boolean;
  best: { cents: number } | null;
}

/**
 * The products the picture shows: only ones with a price to buy at today, no pre-orders, one of each type (the newest set's first), then
 * whatever the page lists next. Four at most.
 */
export function msrpPicks<T extends MsrpPick>(rows: readonly T[], take = 4): T[] {
  const open = rows.filter((r) => r.best && !r.preorder && r.card.imageUrl);
  const released = (r: T) => (r.card.setCode ? SET_BY_CODE.get(r.card.setCode)?.releaseDate : null) ?? "";
  const first = ORDER.flatMap((k) => {
    const label = TYPE_BY_KEY.get(k)?.label;
    return open.filter((r) => r.card.productType === label).sort((a, b) => released(b).localeCompare(released(a))).slice(0, 1);
  });
  return [...first, ...open.filter((r) => !first.includes(r))].slice(0, take);
}

export interface MsrpTile {
  name: string;
  imageUrl: string | null;
  /** Formatted: today's price and MSRP. */
  price: string;
  msrp: string;
}

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const GAP = 16;
const tileWidth = (n: number) => Math.min(340, Math.floor((1200 - 2 * 52 - (n - 1) * GAP) / n));

/** The picture as a JPEG (lib/og/jpeg.ts says why). `day` is the day the prices were read: "22 Dec 2026". */
export async function msrpCard({ tiles, total, day }: { tiles: MsrpTile[]; total: number; day: string | null }): Promise<Response> {
  const photos = await Promise.all(tiles.map((t) => plateData(t.imageUrl)));
  const w = tileWidth(tiles.length);
  return asJpeg(new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#f6f6f3",
          backgroundImage: "radial-gradient(circle at 0% 0%, rgba(210,48,10,0.12), rgba(210,48,10,0) 45%), radial-gradient(circle at 100% 0%, rgba(255,203,5,0.18), rgba(255,203,5,0) 40%)",
          padding: "34px 52px 0",
          fontFamily: "Bricolage",
          color: INK,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <BrandHeader tag="United States" />
          {day && <div style={{ display: "flex", fontSize: 24, fontWeight: 600, color: MUTED }}>{day}</div>}
        </div>
        <div style={{ display: "flex", marginTop: 16, fontSize: 60, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2 }}>
          Pokémon in stock at<span style={{ marginLeft: 15, color: BRAND }}>MSRP</span>
        </div>
        <div style={{ display: "flex", marginTop: 6, fontSize: 25, fontWeight: 600, color: MUTED }}>{`${total} ${total === 1 ? "product" : "products"} at US stores today, at MSRP or no more than ${NEAR_RETAIL_PCT}% over it`}</div>
        <div style={{ display: "flex", marginTop: 20 }}>
          {tiles.map((t, i) => (
            <div
              key={`${t.name}-${i}`}
              style={{ display: "flex", flexDirection: "column", width: w, height: 366, marginLeft: i ? GAP : 0, padding: "12px 16px 14px", borderRadius: 20, background: "#ffffff", border: `2px solid ${LINE}` }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: w - 36, height: 186 }}>
                {photos[i] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photos[i]!} alt="" width={w - 36} height={186} style={{ width: w - 36, height: 186, objectFit: "contain" }} />
                ) : (
                  <div style={{ display: "flex", width: 110, height: 150, borderRadius: 12, background: "#efeee9" }} />
                )}
              </div>
              <div style={{ display: "flex", height: 54, marginTop: 10, fontSize: 23, fontWeight: 600, lineHeight: 1.16 }}>{cut(t.name, 38)}</div>
              <div style={{ display: "flex", marginTop: 6, fontSize: 44, fontWeight: 800, lineHeight: 1, letterSpacing: -1.4 }}>{t.price}</div>
              <div style={{ display: "flex", marginTop: 6, fontSize: 22, fontWeight: 600, color: MUTED }}>{`MSRP ${t.msrp}`}</div>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: [...ogFonts()] },
  ));
}
