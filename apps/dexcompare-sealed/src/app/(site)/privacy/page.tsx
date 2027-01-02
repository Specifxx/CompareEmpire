import { TIKTOK_PIXEL_ID } from "@/lib/tiktok-pixel";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import type { Metadata } from "next";
import Link from "next/link";
import { ADSENSE_CLIENT } from "@/lib/adsense";
import { GA4_ID } from "@/lib/ga4";
import { CONTACT_EMAIL, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What DexCompare collects (very little) and why.",
  alternates: { canonical: `${SITE_URL}/privacy` },
};

// Bump when what is collected changes, not for wording.
const LAST_UPDATED = "2 January 2027";

export default function Privacy() {
  return (
    <div className="page max-w-3xl py-12">
      <Breadcrumbs items={[{ href: "/", label: "DexCompare" }, { label: "Privacy" }]} />
      <h1 className="ph-h1">Privacy</h1>
      <p className="mt-2 text-sm text-faint">Last updated {LAST_UPDATED}</p>
      <div className="prose-dex mt-6">
        <p>
          DexCompare asks for your email only if you set a price alert or choose to sign in (both below).{" "}
          {ADSENSE_CLIENT ? "We show ads from Google AdSense, which uses cookies (below)." : TIKTOK_PIXEL_ID ? "It sets no advertising cookies, unless you came here from one of our TikTok ads (below)." : "It sets no advertising cookies."} Here is everything we collect.
        </p>
        <h2>Price alerts</h2>
        <p>
          If you ask to be emailed when a price drops, the form sends your email address, the product, your region and your price to our
          shared alert service. It keeps them only for that alert, emails you once to confirm, and deletes them when
          you stop the alert (every email has a link) or after six months. DexCompare itself never stores them.
        </p>
        <h2>Accounts</h2>
        <p>
          An account is optional and is kept by our shared account service. If you sign in, it keeps your email address and, so your collection
          follows you to your other devices, the products and quantities in your collection. If you switch on the weekly collection email, it
          sends that email to your account&rsquo;s address once a week until you switch it off or use the stop link in it. It keeps these for as
          long as you keep the account; ask us and we delete them.
        </p>
        <h2>Browser notifications</h2>
        <p>
          If you press &ldquo;Notify me&rdquo; on the in-stock-at-MSRP or a pre-order page and allow notifications, your browser gives our shared
          alert service its push address for this site (a technical address, no name or email). It uses it only to send the notification you
          asked for, at most one a day, and deletes it when you turn notifications off (the same button), when the browser says it is gone, or
          after six months. Nothing is asked until you press the button.
        </p>
        <h2>Analytics</h2>
        <p>
          We use Vercel Web Analytics to count page views, and clicks on outbound buy links. A page view is recorded by its path only: what you
          type into the search box is stripped from the address before it is counted. Each click records the retailer the link goes
          to (for example &ldquo;Pokebox (AU)&rdquo;, &ldquo;TCGplayer&rdquo; or &ldquo;eBay (ebay.com.au)&rdquo;) and where on the page it
          was (for example the best-price button or the price table), whether an account was signed in (yes or no, never whose), together with the page it happened on and the anonymous context
          Vercel Web Analytics attaches to every page view: the referring page, your approximate location (country, region, city) and
          your browser, operating system and device type. It uses no cookies, collects no personal data and doesn&rsquo;t identify you,
          on this site or across others. When a search finds nothing, or only after we put a typo right, the words searched for (up to 40
          letters, no address or account with them) are counted the same way, so we can see what the search is missing.
        </p>
        {GA4_ID && (
          <>
            <h2 id="google-analytics">Google Analytics</h2>
            <p>
              We also use Google Analytics 4 to count page views (by path, without what you typed into search) and clicks on Amazon AU links (which product, which
              region, which kind of page). Google Analytics sets cookies to tell visits apart. In the UK, the EEA and Switzerland it stores nothing until you
              agree in the consent message. Google&rsquo;s use of this data is described at{" "}
              <a href="https://policies.google.com/technologies/partner-sites" rel="noopener noreferrer" className="break-words">policies.google.com/technologies/partner-sites</a>, and you can
              opt out with Google&rsquo;s <a href="https://tools.google.com/dlpage/gaoptout" rel="noopener noreferrer">browser add-on</a>.
            </p>
          </>
        )}
        {TIKTOK_PIXEL_ID && (
          <>
            <h2 id="tiktok">If you came from our TikTok ad</h2>
            <p>
              When you open DexCompare from one of our ads on TikTok, and only then, we load TikTok&rsquo;s tracking code for that visit. It tells TikTok the pages you
              open here, and that you opened a product, used the search box or pressed a buy button, together with your IP address, your browser type and the ad you came from, so
              TikTok can show the ad to people who are likely to shop. It sets TikTok cookies. We never send it your name, email or what you
              typed. It stays off if your browser sends a Global Privacy Control signal, and in Europe. How TikTok uses it:{" "}
              <a href="https://www.tiktok.com/legal/page/us/privacy-policy/en" rel="noopener noreferrer" className="break-words">TikTok&rsquo;s privacy policy</a>.
            </p>
          </>
        )}
        <h2>Links to stores, eBay, TCGplayer and Amazon</h2>
        <p>
          When you follow a link to a store, eBay or TCGplayer, that site&rsquo;s own privacy policy applies. eBay links carry an eBay Partner
          Network tag, and TCGplayer links pass through TCGplayer&rsquo;s affiliate network (Impact), so they can credit us for the referral.
          Store links are plain links. In Australia and New Zealand, &ldquo;Check on Amazon&rdquo; links go straight to amazon.com.au with our Amazon
          Associates tag, so Amazon can credit us; Amazon may set its own cookies once you are on its site. We load nothing from Amazon on our pages.{" "}
          <Link href="/affiliate-disclosure">Our affiliate disclosure</Link>. The eBay units on the site are advertisements, marked &ldquo;Ad&rdquo;; they load no ad script,
          tracking pixel or cookie from eBay.
          {" "}
          The eBay listing strips load one thing from eBay: when a strip scrolls near the screen, your browser asks DexCompare&rsquo;s own
          server for the listings it has stored (that request carries nothing about you; the listings were imported from eBay on a schedule (about once a
          day in the default setting) with our own key, never with your details), and then loads each listing&rsquo;s thumbnail <b>directly from eBay&rsquo;s image
          servers</b> (ebayimg.com), which shares your IP address and browser type with eBay. We ask your browser not to send the page address
          along (no-referrer). Nothing is loaded until the strip is near the screen, and eBay sets no cookie through it. We store the
          imported listings only briefly (about a day) and then delete them; they hold nothing about visitors.
          <> Set logos on the set pages are loaded from the Pokémon TCG image catalogue (images.pokemontcg.io / images.scrydex.com), which can see that request.</>
        </p>
        {ADSENSE_CLIENT && (
          <>
            <h2 id="ads">Advertising (Google AdSense)</h2>
            <p>
              Some pages show ads served by Google AdSense, labelled &ldquo;Advertisement&rdquo;. Google and its partners use cookies and similar technologies to serve
              ads based on your visits to this and other websites, to limit how often you see an ad and to measure ads. Google&rsquo;s use of advertising cookies
              lets it and its partners serve ads based on those visits. You can opt out of personalised advertising in{" "}
              <a href="https://adssettings.google.com" rel="noopener noreferrer">Google&rsquo;s Ads Settings</a>, or opt out of some third-party vendors&rsquo; cookies at{" "}
              <a href="https://www.aboutads.info/choices" rel="noopener noreferrer">aboutads.info</a>. How Google uses data from sites that use its services is explained at{" "}
              <a href="https://policies.google.com/technologies/partner-sites" rel="noopener noreferrer" className="break-words">policies.google.com/technologies/partner-sites</a>. In the UK,
              the EEA and Switzerland you are asked for consent before personalised ads are shown. DexCompare itself receives no personal data from these ads.
            </p>
          </>
        )}
        <h2>Kept in your browser</h2>
        <p>
          The &ldquo;Recently viewed&rdquo; row remembers the last products you opened in each region, and the price each one showed, so your
          account page can tell you what changed since. Both are kept only in this browser (in its local storage), are never sent to DexCompare, and
          are removed when you clear this site&rsquo;s data in your browser or press &ldquo;Clear&rdquo; on the row. Search suggestions work the same way: your
          browser loads one list of products from DexCompare, the same list for every visitor, and matches what you type against it on
          your device, and, to suggest single cards and sets too, the words you have typed are sent to DexCompare&rsquo;s own card search. Only the words are sent,
          no name, email or account, and we don&rsquo;t keep who searched for what. The words of a search that found nothing are counted, as
          described under Analytics.
        </p>
        <h2 id="scanner-app">The DexCompare Card Scanner app</h2>
        <p>
          The iPhone app reads cards on your phone. There is no account, and your collection and the cards you watch are stored only on your phone:
          deleting the app deletes them. When the phone is not sure which card it sees, the app can ask our server for a second look. It does so only
          if you said yes when it asked, and you can switch it off in the app under Prices, About. The picture of that one card then goes to our
          sister site riftcompare.com, where Anthropic&rsquo;s Claude model reads the name and number. We do not keep the picture and do not link it
          to you, and Anthropic deletes it within 30 days unless it has to keep it by law or to stop misuse; we count reads a day against a scrambled
          form of your IP address, to stop misuse. Switched off, pictures never leave your phone. The app has no ads, analytics or trackers. It
          downloads the card list and prices from GitHub, and card and product pictures from TCGplayer and shops; those servers see your IP address,
          as any website does. Links in the app open this site, where the rest of this policy applies.
        </p>
        <h2>Server logs</h2>
        <p>
          The host (Vercel) keeps ordinary request logs for a short time for security and debugging, as every web host does. We do not use
          them to identify visitors.
        </p>
        <h2>Contact</h2>
        <p>
          Questions, or want your data removed? Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> — see <Link href="/contact">contact</Link>.
        </p>
      </div>
    </div>
  );
}
