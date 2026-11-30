import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { NewsCard } from "@/components/news/NewsCard";
import { playerBackdrop } from "@/components/players/PlayerPanel";
import { JsonLd } from "@/components/seo/JsonLd";
import { Container } from "@/components/ui/Container";
import { DataTable } from "@/components/ui/DataTable";
import Link from "@/components/ui/Link";
import { hasPlayerPhoto, PlayerAvatar } from "@/components/ui/PlayerPhoto";
import { headingBar } from "@/components/ui/headingBar";
import { getPlayerPage } from "@/lib/api/endpoints";
import type { PlayerPage as PlayerProfile } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { absoluteUrl, breadcrumbSchema, getSiteUrl, profileMetadata } from "@/lib/seo";

/**
 * The birth year of a player who shares the name with an earlier one (their address ends in a number), to tell the
 * two apart in titles and headings.
 */
function namesakeYear(player: PlayerProfile): string {
  const born = player.facts.find((fact) => fact.label === "Born")?.value;

  return /-\d+$/.test(player.slug) ? (born?.match(/\d{4}$/)?.[0] ?? "") : "";
}

export async function generateMetadata(props: PageProps<"/players/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const player = await getPlayerPage(slug).catch(() => null);

  if (!player) {
    return {};
  }

  const side = player.teamAndRole.split(" · ")[0];
  const born = player.facts.find((fact) => fact.label === "Born")?.value;
  const namesake = namesakeYear(player);
  const name = namesake ? `${player.name}, born ${namesake}` : player.name;

  return profileMetadata({
    path: `/players/${player.slug}`,
    keywords: [player.name, `${player.name} stats`, `${player.name} career`, `${player.name} profile`],
    title: side ? `${name} (${side}): stats and profile` : `${name}: career stats and profile`,
    shorterTitles: [`${name}: career stats and profile`, `${name}: stats and profile`, `${name} stats`],
    description: [player.name, player.teamAndRole, born ? `born ${born}` : ""].filter(Boolean).join(", "),
    more: ["Career statistics by format, profile details and the latest news on TMN Sport."],
    image: hasPlayerPhoto(player.image) ? player.image : undefined,
    noindex: player.career.length === 0 && !player.bowling?.length && player.news.length === 0,
  });
}

function SectionTitle({ children, eyebrow }: { children: string; eyebrow?: string }) {
  return (
    <div className="border-b border-[#e4e4e7] pb-4">
      {eyebrow && (
        <p className="text-[11px] leading-[16.5px] font-black tracking-[2.42px] text-brand uppercase">{eyebrow}</p>
      )}
      <h2
        className={cn(headingBar, eyebrow && "mt-2", "text-[30px] leading-9 font-bold tracking-[-0.75px] text-[#09090b]")}
      >
        {children}
      </h2>
    </div>
  );
}

/** Split the last word onto a second line to match the Figma hero name treatment. */
function splitDisplayName(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) {
    return { first: name, last: null as string | null };
  }
  return { first: parts.slice(0, -1).join(" "), last: parts.at(-1)! };
}

async function PlayerView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // undefined: the request failed. null: there is no such player.
  const player = await getPlayerPage(slug).catch(() => undefined);

  if (player === null) {
    notFound();
  }

  if (!player) {
    return (
      <Container className="py-24 text-center">
        <p role="alert" className="text-base leading-6 text-[#71717b]">
          This player could not be loaded right now. Please refresh the page in a moment.
        </p>
        <Link href="/players" className="mt-6 inline-block text-sm font-bold text-ink hover:underline">
          ← All players
        </Link>
      </Container>
    );
  }

  const { first, last } = splitDisplayName(player.name);
  const site = await getSiteUrl();
  const path = `/players/${player.slug}`;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Person",
          "@id": `${site}${path}#person`,
          name: player.name,
          url: `${site}${path}`,
          ...(hasPlayerPhoto(player.image) ? { image: absoluteUrl(site, player.image) } : {}),
          ...(player.teamAndRole ? { description: player.teamAndRole } : {}),
          jobTitle: "Cricketer",
        }}
      />
      <JsonLd data={breadcrumbSchema(site, [{ name: "Home", path: "/" }, { name: "Players", path: "/players" }, { name: player.name, path }])} />
      <section className={cn("border-b border-line text-ink", playerBackdrop)}>
        <Container className="grid grid-cols-1 items-center gap-8 py-10 md:grid-cols-[auto_minmax(0,1fr)] md:gap-10">
          {/* The margin leaves room for the ring around the picture. */}
          <div className="m-1 justify-self-start">
            <PlayerAvatar src={player.image} alt={player.name} size="profile" priority />
          </div>

          <div className="min-w-0">
            <p className="text-xs leading-4 font-black tracking-[0.6px] text-[#7a5a00] capitalize">{player.teamAndRole}</p>
            <h1 className={cn(headingBar, "mt-3 text-[48px] leading-[48px] font-bold text-ink")}>
              {last ? (
                <>
                  <span className="block">{first}</span>{" "}
                  <span className="block">{last}</span>
                </>
              ) : (
                first
              )}
              {namesakeYear(player) && <span className="sr-only">, born {namesakeYear(player)}</span>}
            </h1>
            <dl className="flex flex-wrap gap-8 pt-7">
              {player.facts.map((fact) => (
                <div key={fact.label}>
                  <dt className="text-sm leading-5 text-charade/75">{fact.label}</dt>
                  <dd className="text-sm leading-5 font-bold text-ink">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Container>
      </section>

      <Container className="py-12">
        <SectionTitle eyebrow="Career">Batting statistics</SectionTitle>
        {player.career.length > 0 ? (
          <DataTable
            className="mt-6"
            caption={`${player.name} batting statistics by format`}
            rows={player.career}
            rowKey={(row) => row.format}
            columns={[
              { key: "format", label: "Format", strong: true },
              { key: "matches", label: "Matches" },
              { key: "innings", label: "Innings" },
              { key: "notOuts", label: "Not out" },
              { key: "runs", label: "Runs" },
              { key: "average", label: "Average" },
              { key: "strikeRate", label: "Strike rate" },
              { key: "hundreds", label: "100s" },
              { key: "fifties", label: "50s" },
              { key: "fours", label: "4s" },
              { key: "sixes", label: "6s" },
              { key: "highScore", label: "High score" },
            ]}
          />
        ) : (
          <p className="mt-6 rounded-[4px] border border-line bg-white px-5 py-10 text-center text-sm text-muted">
            No career statistics are available for {player.name} yet.
          </p>
        )}

        {player.bowling && player.bowling.length > 0 && (
          <div className="pt-12">
            <SectionTitle eyebrow="Career">Bowling statistics</SectionTitle>
            <DataTable
              className="mt-6"
              caption={`${player.name} bowling statistics by format`}
              rows={player.bowling}
              rowKey={(row) => row.format}
              columns={[
                { key: "format", label: "Format", strong: true },
                { key: "matches", label: "Matches" },
                { key: "innings", label: "Innings" },
                { key: "overs", label: "Overs" },
                { key: "runs", label: "Runs" },
                { key: "wickets", label: "Wickets" },
                { key: "average", label: "Average" },
                { key: "economy", label: "Economy" },
                { key: "strikeRate", label: "Strike rate" },
                { key: "fourWickets", label: "4w" },
                { key: "fiveWickets", label: "5w" },
              ]}
            />
          </div>
        )}

        {player.news.length > 0 && (
          <div className="pt-12">
            <SectionTitle>Related news</SectionTitle>
            <div className="grid grid-cols-1 gap-8 pt-6 md:grid-cols-3">
              {player.news.map((article) => (
                <NewsCard key={article.id} article={article} />
              ))}
            </div>
          </div>
        )}
      </Container>
    </>
  );
}

export default function PlayerPage(props: PageProps<"/players/[slug]">) {
  return (
    <Suspense fallback={<div role="status" aria-label="Loading player" className="min-h-[800px]" />}>
      <PlayerView params={props.params} />
    </Suspense>
  );
}
