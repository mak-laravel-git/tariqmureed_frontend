import { TimezoneSync } from "@/components/matches/TimezoneSync";
import { AdSlot } from "@/components/ui/AdSlot";
import Link from "@/components/ui/Link";
import { MatchCard } from "@/components/ui/MatchCard";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TeamBadge } from "@/components/ui/TeamBadge";
import { ZoneNote } from "@/components/ui/ZoneNote";
import { getHomeTeams, getMatchday, getTeamFixtures } from "@/lib/api/endpoints";
import type { Match, TeamProfile } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { firstParam, pageHref, type SearchParams } from "@/lib/url";
import { visitorTimezone } from "@/lib/visitor-timezone";

function TeamProfileCard({ team }: { team: TeamProfile }) {
  const rows = [
    { label: "Captain", value: team.captain },
    { label: "Coach", value: team.coach },
    { label: "Home ground", value: team.homeGround },
    { label: "Record", value: team.record },
    { label: "Titles", value: team.titles },
  ].filter((row): row is { label: string; value: string } => !!row.value && row.value !== "—");

  return (
    <aside aria-label={`${team.name} profile`} className="rounded-lg border border-line bg-white p-4">
      <div className="flex items-center gap-3">
        <TeamBadge team={team} size={48} />
        <div>
          <p className="text-sm leading-5 font-bold text-ink">{team.name}</p>
          <p className="text-[11px] leading-[16.5px] text-muted">{team.membership}</p>
        </div>
      </div>

      {rows.length > 0 && (
        <dl className="mt-3 flex flex-col">
          {rows.map((row) => (
            <div key={row.label} className="flex items-start justify-between gap-4 border-t border-line py-2 first:border-t-0">
              <dt className="max-w-[72px] text-xs leading-[18px] text-muted">{row.label}</dt>
              <dd className="text-right text-xs leading-[18px] font-bold text-ink">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <Link
        href={`/teams/${team.slug}`}
        className="mt-3 inline-block text-xs leading-[18px] font-bold text-ink hover:underline"
      >
        Team profile →
      </Link>
    </aside>
  );
}

/** Today then tomorrow in the visitor's time zone, with duplicate ids dropped. */
async function getTodayTomorrowMatches(): Promise<{ matches: Match[]; timezone: string }> {
  const timezone = await visitorTimezone();
  const [today, tomorrow] = await Promise.all([
    getMatchday("today", undefined, timezone).catch(() => null),
    getMatchday("tomorrow", undefined, timezone).catch(() => null),
  ]);

  const seen = new Set<string | number>();
  const matches: Match[] = [];

  for (const day of [today, tomorrow]) {
    if (!day) {
      continue;
    }

    for (const group of day.groups) {
      for (const match of group.matches) {
        if (seen.has(match.id)) {
          continue;
        }
        seen.add(match.id);
        matches.push(match);
      }
    }
  }

  return { matches, timezone };
}

function MatchGrid({ matches, empty }: { matches: Match[]; empty: string }) {
  return (
    <div className="grid min-w-0 grid-cols-1 content-start items-start gap-[18px] md:grid-cols-2">
      {matches.length > 0 ? (
        matches.map((match) => <MatchCard key={match.id} match={match} />)
      ) : (
        <p className="rounded-lg border border-line bg-white px-4 py-10 text-center text-sm text-muted md:col-span-2">
          {empty}
        </p>
      )}
    </div>
  );
}

interface TeamFixturesProps {
  searchParams: Promise<SearchParams>;
}

export async function TeamFixtures({ searchParams }: TeamFixturesProps) {
  const params = await searchParams;
  const teams = await getHomeTeams();

  const requested = firstParam(params.team);
  const activeSlug = teams.find((team) => team.slug === requested)?.slug;

  const fixtures = activeSlug ? await getTeamFixtures(activeSlug) : null;
  const dayMatches = activeSlug ? null : await getTodayTomorrowMatches();

  return (
    <Section id="team-fixtures" tone="surface" aria-labelledby="team-fixtures-title">
      <div className="flex flex-col gap-5">
        <SectionHeading
          id="team-fixtures-title"
          title="Team Fixtures"
          description="Today and tomorrow's fixtures. Select a team to see its matches, results and squad links."
          action={{ href: "/schedule", label: "View all" }}
        />

        <ZoneNote />

        <nav
          aria-label="Teams"
          className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto pr-4 pl-4 sm:-mx-6 sm:pr-6 sm:pl-6 md:mx-0 md:flex-wrap md:overflow-visible md:pr-0 md:pl-[23px] [&::-webkit-scrollbar]:hidden"
        >
          {teams.map((team) => {
            const active = team.slug === activeSlug;

            return (
              <Link
                key={team.slug}
                // A second click on the chosen team goes back to today's and tomorrow's fixtures.
                href={pageHref(params, { team: active ? null : team.slug }, "team-fixtures")}
                replace
                scroll={false}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "shrink-0 rounded-[4px] border px-4 py-2 text-[13px] leading-[19.5px] font-semibold whitespace-nowrap transition-colors",
                  active
                    ? "border-ink bg-ink text-white"
                    : "border-line bg-white text-ink hover:border-ink",
                )}
              >
                {team.name}
                {active && (
                  <span aria-hidden="true" className="ml-2">
                    ×
                  </span>
                )}
              </Link>
            );
          })}
          {activeSlug && (
            <Link
              href={pageHref(params, { team: null }, "team-fixtures")}
              replace
              scroll={false}
              className="shrink-0 rounded-[4px] border border-line bg-white px-4 py-2 text-[13px] leading-[19.5px] font-semibold whitespace-nowrap text-ink transition-colors hover:border-ink"
            >
              Clear filter
            </Link>
          )}
          <Link
            href="/teams"
            className="shrink-0 rounded-[4px] border border-ink bg-gold px-4 py-2 text-[13px] leading-[19.5px] font-bold whitespace-nowrap text-ink transition-colors hover:bg-ink hover:text-white"
          >
            All teams <span aria-hidden="true">→</span>
          </Link>
        </nav>

        {activeSlug ? (
          fixtures ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
              <MatchGrid
                matches={fixtures.matches}
                empty={`No fixtures scheduled for ${fixtures.team.name} yet.`}
              />
              <div className="flex min-w-0 flex-col gap-3.5">
                <TeamProfileCard team={fixtures.team} />
                <AdSlot placement="home-team" />
              </div>
            </div>
          ) : (
            <p className="rounded-lg border border-line bg-white px-4 py-10 text-center text-sm text-muted">
              Fixtures are not available right now.
            </p>
          )
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
            {/* Which matches are today's and tomorrow's depends on the visitor's zone: asks again if it differs. */}
            {dayMatches && <TimezoneSync used={dayMatches.timezone} />}
            <MatchGrid
              matches={dayMatches?.matches ?? []}
              empty="No fixtures for today or tomorrow."
            />
            <div className="flex min-w-0 flex-col gap-3.5">
              <AdSlot placement="home-team" />
            </div>
          </div>
        )}
      </div>
    </Section>
  );
}
