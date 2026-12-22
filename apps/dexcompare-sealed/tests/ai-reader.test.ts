// AI assistants and the buy link (lib/ai-reader.ts, src/app/go/route.ts; owner's card, 2026-12-22): a reader that names itself lands on
// our product page. Everyone else goes to the shop exactly as before: a person with our tag, any other bot untagged.
import { test } from "node:test";
import assert from "node:assert/strict";
import { GET } from "../src/app/go/route";
import { isAiReader } from "../src/lib/ai-reader";
import { goHref } from "../src/lib/click-events";
import { goPage } from "../src/lib/go";
import { STORES } from "../src/lib/stores";

const READERS = [
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36; compatible; OAI-SearchBot/1.4; +https://openai.com/searchbot",
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.4; +https://openai.com/gptbot)",
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-User/1.0; +Claude-User@anthropic.com)",
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-SearchBot/1.0; +claude-searchbot@anthropic.com)",
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)",
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; MistralAI-User/1.0; +https://docs.mistral.ai/robots)",
  "DuckAssistBot/1.2; (+http://duckduckgo.com/duckassistbot.html)",
  "meta-externalfetcher/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)",
  "Mozilla/5.0 (compatible; ExaSearchBot/1.0; +https://exa.ai)",
];
const PEOPLE = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 15_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 ChatGPT/1.2026.300",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Claude/1.2",
  "",
];
const AGENTS = ["Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko; compatible; Google-Agent; +https://developers.google.com/crawling/docs/crawlers-fetchers/google-agent) Chrome/141.0.0.0 Mobile Safari/537.36"];
const ua = (v: string) => new Headers(v ? { "user-agent": v } : {});

const IMPACT = "https://partner.tcgplayer.com/c/7385758/1780961/21018?u=https%3A%2F%2Fwww.tcgplayer.com%2Fproduct%2F1%2Fx&sharedid=dex-us-product-best";
const tcg = `https://dexcompare.io${goHref({ dest: IMPACT, store: "tcgplayer", region: "us", placement: "product-best", product: "perfect-order-booster-box", priceCents: 12294, position: 1 })}`;
const store = STORES.find((s) => s.market === "AU")!;
const shop = `${store.base}/products/surging-sparks-booster-box`;
const at = (href: string, headers: Headers) => GET(new Request(href, { headers }));

test("assistants' readers are known by their own name; no person's browser is", () => {
  for (const r of READERS) assert.equal(isAiReader(ua(r)), true, r);
  for (const p of [...PEOPLE, ...AGENTS]) assert.equal(isAiReader(ua(p)), false, p || "(no name)");
});

test("a reader that opens a buy link lands on our product page for that region, uncached and noindex", () => {
  for (const r of READERS) {
    const res = at(tcg, ua(r));
    assert.equal(res.status, 302);
    assert.equal(res.headers.get("location"), "https://dexcompare.io/us/p/perfect-order-booster-box", r);
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.match(res.headers.get("x-robots-tag")!, /noindex/);
  }
  const bare = `https://dexcompare.io${goHref({ dest: shop, store: store.key, region: "au", placement: "store-page" })}`;
  assert.equal(at(bare, ua(READERS[0])).headers.get("location"), "https://dexcompare.io/au", "no product in the link: the region's home");
  assert.equal(goPage({ region: "uk", product: "x-etb" }), "/uk/p/x-etb");
});

test("a person goes to the shop with our tag; a browser an assistant drives and any other bot go to the shop as before, untagged", () => {
  for (const p of PEOPLE.filter(Boolean)) assert.equal(at(tcg, ua(p)).headers.get("location"), IMPACT, p);
  const auLink = `https://dexcompare.io${goHref({ dest: shop, store: store.key, region: "au", placement: "product-table", product: "surging-sparks-booster-box" })}`;
  assert.equal(at(auLink, ua(PEOPLE[0])).headers.get("location"), shop);
  for (const b of [...AGENTS, "Mozilla/5.0 (compatible; AhrefsBot/7.0)"])
    assert.equal(at(tcg, ua(b)).headers.get("location"), "https://www.tcgplayer.com/product/1/x", b);
});

test("the rule never opens a link /go would refuse", () => {
  const bad = `https://dexcompare.io/go?u=${encodeURIComponent("https://evil.example/")}&s=${store.key}&r=au&pl=product-table&p=x`;
  assert.equal(at(bad, ua(READERS[0])).status, 400);
});
