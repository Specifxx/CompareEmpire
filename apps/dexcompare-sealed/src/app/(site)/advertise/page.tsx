import type { Metadata } from "next";
import { AdvertiseKit } from "@/components/advertise/AdvertiseKit";
import { SpotlightSignup } from "@/components/advertise/SpotlightSignup";
import { UseOurPrices } from "@/components/advertise/UseOurPrices";
import { adSite } from "@/lib/advertise/packages";
import { DEFAULT_OG_IMAGE } from "@/lib/seo";
import { CONTACT_EMAIL, SITE_NAME, SITE_URL } from "@/lib/site";
import { FeatureListingForm } from "@/components/FeatureListingForm";
import { MAX_WEEKS, WEEK_PRICE_USD } from "@/lib/featured-ads";

// ADVERTISE WITH US (owner, 2026-12-07): the companies' page. Static; the forms talk to RiftCompare's shared service,
// which holds the orders and the Stripe checkout. DECISIONS.md, "Advertise with us".
const TITLE = `Advertise on ${SITE_NAME}: reach Pokémon sealed buyers`;
const DESCRIPTION = `Put your shop, product or event in front of people comparing Pokémon sealed prices on ${SITE_NAME}. Bronze, Silver and Gold ad packages at fixed prices, reviewed before they run, paid by card through Stripe.`;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/advertise` },
  // A page's openGraph replaces the site's whole one, so it names the site's picture itself.
  openGraph: { title: TITLE, description: DESCRIPTION, url: `${SITE_URL}/advertise`, images: [DEFAULT_OG_IMAGE] },
};

export default function AdvertisePage() {
  return (
    <div className="page max-w-4xl py-12">
      <AdvertiseKit site="dex" contactEmail={CONTACT_EMAIL} origin={SITE_URL} />
      <div className="adv" style={{ ["--adv-accent" as string]: adSite("dex")?.accent }}>
        <SpotlightSignup contactEmail={CONTACT_EMAIL} />
        {/* People who want our shop prices for their own site or app (owner, 2026-12-28). */}
        <UseOurPrices contactEmail={CONTACT_EMAIL} siteName={SITE_NAME} />
      </div>
      <div className="prose-dex mt-12" id="single">
        <h2>Or feature one listing for a week</h2>
        <p>
          Selling one item? A single featured listing is <strong>US${WEEK_PRICE_USD} per week</strong> (1 to {MAX_WEEKS} weeks), shown in its own labelled box on our region
          home pages. The same review applies: your card is held, and charged only when the listing is approved.
        </p>
      </div>
      <FeatureListingForm />
    </div>
  );
}
