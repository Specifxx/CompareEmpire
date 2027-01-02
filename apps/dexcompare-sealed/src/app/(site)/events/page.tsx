import type { Metadata } from "next";
import eventsFile from "../../../../data/events.json";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { TitleAds } from "@/components/TitleAds";
import { EventsBody, eventsIntro } from "@/components/events/EventsSections";
import { MAJOR_EVENTS } from "@/content/major-events";
import { dayOf, majorsJsonLd, upcomingMajors, type EventsFile } from "@/lib/events/kit";
import { jsonLd, pageMeta } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";

// Local events (owner, 2027-01-02: "showing events ... happening like locally within the region"): the shops' own ticket pages, read
// every morning, and the big events. One address for every region; kept by the CDN for a day (next.config.js). DECISIONS.md, 2027-01-02.
export const dynamic = "force-dynamic";

const FILE = eventsFile as unknown as EventsFile;
const GAME = "Pokémon TCG";

export const metadata: Metadata = pageMeta({
  title: "Pokémon TCG Events Near You: Prereleases, Cups, Leagues",
  description: `${GAME} events at local shops in the US, Canada, UK, Europe, Australia and Singapore, with dates, prices and ticket links. Updated every day.`,
  path: "/events",
});

export default function EventsPage() {
  const ld = majorsJsonLd(upcomingMajors(MAJOR_EVENTS, dayOf(new Date())), GAME);
  return (
    <div className="page max-w-4xl py-8">
      <Breadcrumbs items={[{ href: "/", label: SITE_NAME }, { label: "Events" }]} />
      {ld.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />}
      <h1 className="ph-h1">{GAME} events near you</h1>
      <p className="mt-2 text-sm text-muted">{eventsIntro(FILE, "Prereleases, League Cups and weekly play")}</p>
      <TitleAds />
      <EventsBody
        file={FILE}
        majors={MAJOR_EVENTS}
        text={{ game: GAME, prerelease: "Prereleases", majorsTitle: "Regional Championships and Special Events", finder: { label: "Pokémon’s own event locator", href: "https://events.pokemon.com/" }, listHref: "/list-your-store" }}
      />
    </div>
  );
}
