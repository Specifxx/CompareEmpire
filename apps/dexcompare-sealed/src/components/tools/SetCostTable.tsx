import { money } from "@/lib/card-prices";
import { plainSetName, type SetCost } from "@/lib/set-cost";
import { shortDate } from "@/lib/hub-copy";

// What every numbered set costs to complete as single cards (lib/set-cost.ts): server HTML, the newest sets open and the rest one press
// away. A set's name opens its checklist above ("#<set>").
const SHOWN = 20;
const whole = (cents: number) => money(Math.round(cents / 100) * 100, "USD").replace(/\.00$/, "");

function Rows({ costs, label }: { costs: readonly SetCost[]; label: string }) {
  return (
    <table className="w-full text-sm" aria-label={label}>
      <thead>
        <tr className="border-b border-line text-left text-xs text-muted">
          <th scope="col" className="py-2 pr-2 font-medium">Set</th>
          <th scope="col" className="py-2 pl-2 text-right font-medium">Main set</th>
          <th scope="col" className="py-2 pl-2 text-right font-medium">With secret rares</th>
          <th scope="col" className="py-2 pl-2 text-right font-medium">Master set</th>
          <th scope="col" className="hidden py-2 pl-3 text-right font-medium sm:table-cell">Top 5 cards</th>
        </tr>
      </thead>
      <tbody>
        {costs.map((c) => (
          <tr key={c.slug} className="border-b border-line">
            <th scope="row" className="py-1 pr-2 text-left font-semibold">
              <a href={`#${c.slug}`} className="inline-flex min-h-11 items-center leading-snug text-brand hover:underline">
                <span>
                  {plainSetName(c.name)}
                  <span className="block text-xs font-normal text-muted">
                    {c.every.cards} cards{c.released ? ` · ${c.released.slice(0, 4)}` : ""}
                  </span>
                </span>
              </a>
            </th>
            <td className="tabular py-2 pl-2 text-right">{whole(c.main.cents)}</td>
            <td className="tabular py-2 pl-2 text-right font-semibold">{whole(c.every.cents)}</td>
            <td className="tabular py-2 pl-2 text-right">{whole(c.master.cents)}</td>
            <td className="tabular hidden py-2 pl-3 text-right text-muted sm:table-cell">{c.topShare}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function SetCostTable({ costs, at }: { costs: readonly SetCost[]; at: string }) {
  if (!costs.length) return null;
  const older = costs.slice(SHOWN);
  return (
    <section className="mt-12 max-w-4xl" aria-labelledby="costs">
      <h2 id="costs" className="sec-h2">
        What each set costs to complete
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        One of each card at TCGplayer’s market price in US dollars{at ? ` on ${shortDate(at.slice(0, 10))}` : ""}, before shipping. <span className="hidden sm:inline">Top 5 cards is their share of the cost with secret rares. </span>Press a set to open its
        checklist.
      </p>
      <div className="mt-3">
        <Rows costs={costs.slice(0, SHOWN)} label="Newest sets" />
      </div>
      {older.length > 0 && (
        <details className="mt-3">
          <summary className="chip inline-flex min-h-11 cursor-pointer items-center">{older.length} older sets</summary>
          <div className="mt-3">
            <Rows costs={older} label="Older sets" />
          </div>
        </details>
      )}
    </section>
  );
}
