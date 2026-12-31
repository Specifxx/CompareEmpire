import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/react";
import "./globals.css";
import "./story.css";
import RegionPicker from "@/components/RegionPicker";
import OutboundLink from "@/components/OutboundLink";
import { REGION_BOOT } from "@/lib/regions";
import { SITE } from "@/lib/site";
import { ebaySearchUrl } from "@/lib/links";
import { catalogue } from "@/lib/data";
import Logo from "@/components/Logo";
import PerRegion from "@/components/PerRegion";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name}: ${SITE.tagline}`, template: `%s | ${SITE.name}` },
  description: "Find a Pokémon card gift by budget and age, with today's prices from real stores, eBay, TCGplayer and Amazon.",
  robots: SITE.indexable ? { index: true, follow: true } : { index: false, follow: true },
  openGraph: { siteName: SITE.name, type: "website" },
};

export const viewport: Viewport = { themeColor: "#ffcb05", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const c = catalogue();
  const updated = new Date(c.generatedAt).toUTCString().replace(/:\d\d GMT$/, " UTC");
  return (
    <html lang="en" data-r="us" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: REGION_BOOT }} />
      </head>
      <body>
        <header className="top">
          <a href="/" className="brand" aria-label="PikaCompare home">
            <Logo />
            <span>
              Pika<b>Compare</b>
            </span>
          </a>
          <nav>
            <a href="/find">Gift finder</a>
            <a href="/#budget">Budgets</a>
            <a href="/#age">Ages</a>
            <a href="/guides">Guides</a>
            <a href="/list">My list</a>
          </nav>
          <RegionPicker />
        </header>
        <main>{children}</main>
        <footer className="foot">
          <div className="foot-cols">
            <div>
              <p className="foot-brand">
                <Logo /> PikaCompare
              </p>
              <p>{SITE.tagline} Every price is a real store&apos;s price today, in your own currency.</p>
            </div>
            <div>
              <p>
                <b>Gifts</b>
              </p>
              <a href="/gifts/stocking-stuffers">Stocking stuffers</a>
              <a href="/gifts/medium-gifts">Birthday-sized gifts</a>
              <a href="/gifts/first-pokemon-cards">First Pokémon cards</a>
              <a href="/gifts/learn-to-play">Learn to play</a>
            </div>
            <div>
              <p>
                <b>About</b>
              </p>
              <a href="/about">How it works</a>
              <a href="/guides">Parent guides</a>
              <PerRegion as="span">
                {(r) => (
                  <OutboundLink href={ebaySearchUrl("Pokemon cards gift", r, "header")} retailer="ebay" placement="header" paid>
                    Pokémon gifts on eBay (Ad)
                  </OutboundLink>
                )}
              </PerRegion>
            </div>
          </div>
          <p className="fine">
            Prices from the daily store read of{" "}
            <a href="https://dexcompare.io/" rel="noopener nofollow">
              DexCompare
            </a>
            , our sister site for Pokémon collectors: {c.storeCount} stores, updated {updated}. Prices change; the store&apos;s own
            page is always right. Some links are affiliate links: we may earn a commission at no cost to you.
          </p>
          <p className="fine">{SITE.disclaimer}</p>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
