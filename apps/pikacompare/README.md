# PikaCompare

Pokémon card gifts made easy: a static, kid- and gift-friendly price guide built from DexCompare's data.

- `/` what to buy today, gift ideas by budget (stocking stuffers to wow gifts) and by age, eBay finds, guides
- `/gifts/<slug>` 9 gift guides (5 budgets, 4 ages/needs), `/find` gift finder, `/p/<slug>` product pages,
  `/guides/<slug>` 4 parent guides, `/about`
- Regions US, UK, CA, AU, EU, picked in the browser (time zone or the header picker); every region's prices are in the HTML.

```
npm install
npx next build        # reads ../dexcompare-sealed, writes out/
npm test
```

Vercel: project root `apps/pikacompare`, framework Next.js, output `out`. Production builds only on DexCompare's daily
`[deploy]` data commit. Enable Web Analytics in the Vercel dashboard before launch.

Released 2026-12-22 on the owner's yes, with DexCompare. (The build gate builds PikaCompare only when a release commit touches this folder or
DexCompare's public data.)
