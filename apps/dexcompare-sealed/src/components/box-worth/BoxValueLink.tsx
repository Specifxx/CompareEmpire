import Link from "next/link";
import { KIND_WORD } from "@/lib/box-ev/shared";
import type { BoxKind } from "@/lib/box-ev/types";

/** The one line from a set's or a box's page to what an opened one holds (/<region>/box-value/<set>). */
export function BoxValueLink({ href, setName, kind }: { href: string; setName: string; kind: BoxKind }) {
  return (
    <Link href={href} prefetch={false} className="tile mt-8 flex flex-wrap items-center justify-between gap-3 px-5 py-4">
      <span>
        <span className="block font-semibold">Is a {setName} {KIND_WORD[kind]} worth opening?</span>
        <span className="block text-sm text-muted">Open virtual packs with real prices, see what the cards are worth, and check your own price.</span>
      </span>
      <span className="shrink-0 text-sm font-semibold text-brand">See the sums →</span>
    </Link>
  );
}
