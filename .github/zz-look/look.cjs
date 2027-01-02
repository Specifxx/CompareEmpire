const { chromium, devices } = require("playwright"); const fs = require("fs");
(async () => {
  fs.mkdirSync("look", { recursive: true });
  const b = await chromium.launch(); const c = await b.newContext({ ...devices["iPhone 13"], defaultBrowserType: undefined, deviceScaleFactor: 1 });
  const out = [];
  for (const [n, p] of [["charizard", "/card-prices/pokemon/charizard"], ["us", "/us"], ["card", "/card-prices/me-30th-celebration/pikachu-ex-150-128"]]) {
    const g = await c.newPage(); const errs = []; g.on("pageerror", e => errs.push(String(e).slice(0, 150)));
    const r = await g.goto("https://dexcompare.io" + p, { waitUntil: "domcontentloaded" });
    await g.waitForTimeout(3000);
    await g.screenshot({ path: `look/${n}-top.png` });
    const h = await g.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < Math.min(h, 16000); y += 600) { await g.evaluate(v => scrollTo(0, v), y); await g.waitForTimeout(200); }
    await g.waitForTimeout(1500);
    const s = await g.evaluate(() => { const i = [...document.images].filter(x => /tcgplayer-cdn/.test(x.currentSrc || x.src));
      return { photos: i.length, loaded: i.filter(x => x.complete && x.naturalWidth > 1).length, failed: i.filter(x => x.complete && x.naturalWidth <= 1).map(x => x.src).slice(0, 8), overflow: document.documentElement.scrollWidth - innerWidth }; });
    if (n === "us") { const k = g.locator("a[href*='/card-prices/pokemon/']:visible").first(); if (await k.count()) { await k.scrollIntoViewIfNeeded(); await g.waitForTimeout(800); await g.screenshot({ path: "look/us-cards.png" }); } }
    out.push({ n, status: r.status(), ...s, errs });
  }
  fs.writeFileSync("look/out.json", JSON.stringify(out, null, 1)); await b.close();
})();
