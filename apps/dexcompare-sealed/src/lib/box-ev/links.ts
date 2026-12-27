// Box worth: which sets and products have a page, and where. Pure (the sitemap and the product page read it).
import { BOX_ODDS_BY_CODE } from "@/content/box-odds";
import { KIND_LABEL } from "./shared";
import type { BoxKind } from "./types";

export const boxValueHref = (region: string, setSlug: string, kind?: BoxKind): string => `/${region}/box-value/${setSlug}${kind ? `#${kind}` : ""}`;

/** The kinds of this set we can value (none: no page). */
export const boxValueKinds = (code: string | null | undefined): BoxKind[] => (code && BOX_ODDS_BY_CODE.get(code)?.kinds) || [];

/** The kind a product is, when its set's page covers it. */
export const boxKindOf = (code: string | null | undefined, productType: string): BoxKind | null => boxValueKinds(code).find((k) => KIND_LABEL[k] === productType) ?? null;

/** What the sitemap lists: the US ranking. Its set pages are held back from Google only (every other engine may read them). */
export const boxValuePaths = (): string[] => ["/us/box-value"];
