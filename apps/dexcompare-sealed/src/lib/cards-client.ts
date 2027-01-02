// The card helpers a browser component may import (lib/card-prices-data.ts reads files and is server-only).
export { cardImage } from "./card-prices";

export const usd = (cents: number): string => `US$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
