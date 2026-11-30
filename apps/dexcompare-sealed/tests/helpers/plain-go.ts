// Since 2026-11-30 an eBay, Amazon or Awin link in a page is our /go?u=<tagged url>&s=<network>…, never the raw affiliate URL
// (lib/click-events.ts networkGoHref). Tests that read a link's real destination out of rendered markup unwrap it here.
const GO = /href="\/go\?u=([^"&]*)&amp;s=(?:ebay|amazon|awin|tcgplayer)&amp;[^"]*"/g;

export function plainGo(html: string): string {
  return html.replace(GO, (_m, u: string) => `href="${decodeURIComponent(u).replace(/&/g, "&amp;")}"`);
}
