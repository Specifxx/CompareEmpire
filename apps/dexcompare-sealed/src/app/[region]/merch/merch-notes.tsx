import { AFFILIATE_NOTE } from "@/lib/affiliate";
import { AMAZON_ASSOCIATE_STATEMENT, showsAmazon } from "@/lib/amazon";
import type { Region } from "@/lib/regions";

/** The disclosures every merch page carries beside its paid links. */
export function MerchNotes({ region }: { region: Region }) {
  return (
    <p className="mt-10 text-xs text-faint">
      {AFFILIATE_NOTE} Every price row on these pages is a paid link (marked Ad). eBay prices are the cheapest new, Buy It Now listing from a
      seller in your country with postage stated, checked once a day.{showsAmazon(region) ? ` ${AMAZON_ASSOCIATE_STATEMENT}` : ""} Pokémon is a
      trademark of Nintendo, Creatures and GAME FREAK; this site is not affiliated with them or with any maker listed here.
    </p>
  );
}
