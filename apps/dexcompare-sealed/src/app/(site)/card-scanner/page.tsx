import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ScannerPage } from "@/components/scanner/ScannerPage";
import { SCANNER } from "@/components/scanner/scanner-site";
import { TitleAds } from "@/components/TitleAds";
import { pageMeta } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Pokémon card scanner for iPhone",
  description: "A free Pokémon card scanner: point your iPhone at a card, see its market price, keep a nine-pocket binder and finish your sets. Coming to the App Store.",
  path: "/card-scanner",
});

export default function CardScannerPage() {
  return (
    <div className="page pt-4">
      <Breadcrumbs items={[{ href: "/", label: SITE_NAME }, { label: "Card scanner" }]} />
      <ScannerPage s={SCANNER} ads={<TitleAds />} />
    </div>
  );
}
