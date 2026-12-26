// Christmas send-by dates for the gift guide (owner, 2026-12-14: last-minute gift draw; lib/xmas-delivery.ts, the same file
// on every card site). The region's own national carrier's last recommended send dates, the advice to order two working
// days earlier, and what to do once they have passed. No link of its own: a Dex guide carries one TCGplayer link (tests/guides.test.ts). 1 to 24 December only; never a promise a store delivers in time.
import type { RegionInfo } from "@/lib/regions";
import { XMAS_ORDER_ADVICE, XMAS_OTHER_MARKETS, XMAS_SEND_DATES, shortDay, xmasDeliveryLive } from "@/lib/xmas-delivery";
import type { GuideSection } from "./kit";

/** Whether an opening may still speak of the coming Christmas: 1 October to Christmas Day. */
export const beforeChristmas = (today: string): boolean => today.slice(5) >= "10-01" && today.slice(5) <= "12-25";

export function xmasOrderBySection(r: RegionInfo, now: number = Date.now()): GuideSection | null {
  if (!xmasDeliveryLive(now)) return null;
  const c = XMAS_SEND_DATES.find((x) => x.market === r.market);
  const giftCard = r.market === "US";
  return {
    id: "order-by",
    title: "Will it arrive by Christmas?",
    body: (
      <div data-xmas-order-by className="rounded-xl border border-line bg-raised p-4 text-sm leading-6">
        {c ? (
          <>
            <p className="font-semibold text-ink">
              {c.carrier}&apos;s last recommended days to post in {r.inName}:
            </p>
            <ul className="mt-2 space-y-1">
              {c.dates.map((d) => (
                <li key={d.service} className="flex flex-wrap justify-between gap-x-3 text-ink/80">
                  <span>
                    {d.service}
                    {d.note ? <span className="text-muted"> ({d.note})</span> : null}
                  </span>
                  <b className="tabular-nums text-ink">{shortDay(d.date)}</b>
                </li>
              ))}
            </ul>
            {c.footnote && <p className="mt-1 text-xs text-muted">{c.footnote}</p>}
            <p className="mt-2 text-muted">
              {XMAS_ORDER_ADVICE}{" "}
              <a href={c.source} rel="nofollow noopener" target="_blank" className="underline">
                {c.carrier}&apos;s dates
              </a>
            </p>
          </>
        ) : (
          <p className="text-muted">{XMAS_OTHER_MARKETS} A store needs a day or two to pack, so order early.</p>
        )}
        <p className="mt-3 font-semibold text-ink">Too late to post?</p>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-ink/80">
          <li>Every store below is {r.adjective}, so it posts fastest; a store near you may let you collect in person. Ask the store before you pay.</li>
          {giftCard && (
            <li>
              A digital gift card arrives by email: TCGplayer&apos;s can be scheduled for Christmas morning, and the TCGplayer link further down this
              guide goes to the same shop.
            </li>
          )}
        </ul>
      </div>
    ),
  };
}
