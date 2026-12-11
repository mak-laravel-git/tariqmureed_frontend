import { AdSlot } from "@/components/ui/AdSlot";
import Link from "@/components/ui/Link";
import { MatchTime } from "@/components/ui/MatchTime";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Tag } from "@/components/ui/Tag";
import { TeamBadge } from "@/components/ui/TeamBadge";
import { getMatches } from "@/lib/api/endpoints";

export async function ComingUpNext() {
  const matches = await getMatches("upcoming", 5);

  return (
    <Section aria-labelledby="coming-up-title">
      <div className="flex flex-col gap-5">
        <SectionHeading
          id="coming-up-title"
          title="Coming Up Next"
          description="The next start times."
          action={{ href: "/schedule", label: "View all" }}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {matches.map((match) => (
            <Link
              key={match.id}
              href={`/matches/${match.slug}`}
              className="flex items-center gap-2.5 rounded-md border border-line bg-white px-3 py-3 transition-colors hover:border-ink"
            >
              <span className="flex shrink-0 items-center gap-1.5">
                <TeamBadge team={match.home.team} size={28} rectangularFlag />
                <span aria-hidden="true" className="text-[10px] text-muted">
                  v
                </span>
                <TeamBadge team={match.away.team} size={28} rectangularFlag />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] leading-4 font-semibold text-ink sm:text-[13px] sm:leading-[18px]">
                  {match.home.team.name} vs {match.away.team.name}
                </span>
                <span className="block truncate text-[10px] leading-[14px] text-muted">
                  <MatchTime iso={match.startsAt} show="dayTimeZone" />
                  {match.venue ? ` · ${match.venue}` : ""}
                </span>
              </span>

              <span className="hidden shrink-0 sm:block">
                <Tag tone="muted" className="px-1.5 py-0.5 text-[10px] tracking-[0.8px]">
                  Upcoming
                </Tag>
              </span>
            </Link>
          ))}
        </div>

        <AdSlot placement="home-bottom" className="mt-1 max-w-[1260px]" />
      </div>
    </Section>
  );
}
