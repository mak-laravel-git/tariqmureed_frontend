import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { MatchHeader } from "@/components/matches/MatchHeader";
import { JsonLd } from "@/components/seo/JsonLd";
import { LiveRefresh } from "@/components/ui/LiveRefresh";
import { LoadError } from "@/components/ui/LoadError";
import { MatchTabBar, MatchTabContent, resolveMatchTab } from "@/components/matches/MatchTabs";
import { getMatchDetail } from "@/lib/api/endpoints";
import { formatMatchDay } from "@/lib/format";
import { breadcrumbSchema, getSiteUrl, profileMetadata } from "@/lib/seo";
import { firstParam } from "@/lib/url";

/** A match further ahead than this has only its two names to show: search engines are asked to wait. */
const INDEX_FROM_HOURS_BEFORE = 36;

export async function generateMetadata(props: PageProps<"/matches/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const match = await getMatchDetail(slug).catch(() => null);

  if (!match) {
    return {};
  }

  // The time is read per request: how far off the match is changes by the hour.
  await connection();
  const tooEarly = match.state === "upcoming" && Date.parse(match.startsAt) - Date.now() > INDEX_FROM_HOURS_BEFORE * 3_600_000;
  const status = match.summary || match.subtitle;
  // The same two sides meet many times: the day keeps each match's title and description its own.
  const day = formatMatchDay(match.startsAt);
  const named = day ? `${match.title}, ${day}` : match.title;
  const short = `${match.home.team.shortName} v ${match.away.team.shortName}${day ? `, ${day}` : ""}`;

  return profileMetadata({
    path: `/matches/${match.slug}`,
    noindex: tooEarly,
    keywords: [match.title, `${match.title} score`, `${match.title} scorecard`, "live cricket score"],
    title: `${named}: score and scorecard`,
    shorterTitles: [`${named}: scorecard`, named, `${short}: scorecard`],
    description: `${named}${status ? `. ${status}` : ""}`,
    more: ["Ball-by-ball commentary, full scorecard, squads and match stats on TMN Sport.", `${match.competition.name} cricket.`],
  });
}

async function MatchCentre({
  params,
  searchParams,
}: Pick<PageProps<"/matches/[slug]">, "params" | "searchParams">) {
  const { slug } = await params;
  // undefined: the request failed. null: there is no such match.
  const match = await getMatchDetail(slug).catch(() => undefined);

  if (match === null) {
    notFound();
  }

  if (!match) {
    return <LoadError what="match" back={{ href: "/schedule", label: "Match schedule" }} />;
  }

  const tab = resolveMatchTab(firstParam((await searchParams).tab));
  const site = await getSiteUrl();
  const path = `/matches/${match.slug}`;

  return (
    <>
      {/* Google requires a location for an event, and the data feed often names no venue before match day:
          such a match is left unmarked rather than marked wrongly. */}
      {match.venue && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "SportsEvent",
            "@id": `${site}${path}#event`,
            name: match.title,
            url: `${site}${path}`,
            sport: "Cricket",
            startDate: match.startsAt,
            eventStatus: "https://schema.org/EventScheduled",
            ...(match.summary ? { description: match.summary } : {}),
            location: { "@type": "Place", name: match.venue, ...(match.city ? { address: match.city } : {}) },
            homeTeam: { "@type": "SportsTeam", name: match.home.team.name },
            awayTeam: { "@type": "SportsTeam", name: match.away.team.name },
          }}
        />
      )}
      <JsonLd
        data={breadcrumbSchema(site, [
          { name: "Home", path: "/" },
          { name: "Schedule", path: "/schedule" },
          { name: match.title, path },
        ])}
      />
      {(match.state === "live" || match.state === "break") && <LiveRefresh seconds={10} />}
      <MatchHeader match={match} />
      <MatchTabBar slug={match.slug} active={tab} />
      <MatchTabContent match={match} tab={tab} />
    </>
  );
}

export default function MatchPage(props: PageProps<"/matches/[slug]">) {
  return (
    <Suspense fallback={<div role="status" aria-label="Loading match" className="min-h-[900px]" />}>
      <MatchCentre params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
