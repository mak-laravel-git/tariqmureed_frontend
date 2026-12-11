import { CardCarousel } from "@/components/ui/CardCarousel";
import Link from "@/components/ui/Link";
import { LiveDot } from "@/components/ui/LiveDot";
import { LiveRefresh } from "@/components/ui/LiveRefresh";
import { MatchCard } from "@/components/ui/MatchCard";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getMatches, getMatchSummary } from "@/lib/api/endpoints";
import type { Match, MatchState } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { pageHref, type SearchParams } from "@/lib/url";

const tabs = [
  { key: "live", label: "Live" },
  { key: "upcoming", label: "Upcoming" },
  { key: "result", label: "Results" },
] as const;

type TabKey = (typeof tabs)[number]["key"];

function resolveTab(value: string | string[] | undefined): TabKey {
  return value === "upcoming" || value === "result" ? value : "live";
}

const emptyMessages: Record<TabKey, string> = {
  live: "No matches are live or scheduled right now.",
  upcoming: "No upcoming matches have been scheduled yet.",
  result: "No recent results to show.",
};

const carouselLabels: Record<TabKey, string> = {
  live: "Live matches",
  upcoming: "Upcoming matches",
  result: "Match results",
};

/** Matches of the Upcoming and Results tabs; those beyond one row are reached by sliding. */
const SLIDER_LIMIT = 12;

/** Top-up pool size so the Live tab can fill empty slots and still slide. */
const LIVE_FILL_LIMIT = 12;

/**
 * Live and break first, then the newest results, then upcoming — up to LIVE_FILL_LIMIT.
 * Every live match is kept; extras beyond one desktop row slide in the carousel.
 */
async function getLiveTabMatches(): Promise<Match[]> {
  const [live, results, upcoming] = await Promise.all([
    getMatches("live", undefined, "priority"),
    getMatches("result", LIVE_FILL_LIMIT, "priority").catch((): Match[] => []),
    getMatches("upcoming", LIVE_FILL_LIMIT).catch((): Match[] => []),
  ]);

  const seen = new Set(live.map((match) => match.id));
  const packed: Match[] = [...live];

  const take = (pool: Match[], need: number) => {
    for (const match of pool) {
      if (need <= 0) {
        break;
      }
      if (seen.has(match.id)) {
        continue;
      }
      seen.add(match.id);
      packed.push(match);
      need -= 1;
    }
  };

  // After live: newest results, then upcoming — fill the row and keep extras for sliding.
  take(results, Math.max(0, LIVE_FILL_LIMIT - packed.length));
  take(upcoming, Math.max(0, LIVE_FILL_LIMIT - packed.length));

  return packed;
}

interface LiveMatchCentreProps {
  searchParams: Promise<SearchParams>;
}

export async function LiveMatchCentre({ searchParams }: LiveMatchCentreProps) {
  const params = await searchParams;
  const activeTab = resolveTab(params.status);

  const [matches, summary] = await Promise.all([
    activeTab === "live"
      ? getLiveTabMatches()
      : // Upcoming matches go by date and time; results put the important competitions first.
        getMatches(activeTab satisfies MatchState, SLIDER_LIMIT, activeTab === "result" ? "priority" : undefined),
    getMatchSummary(),
  ]);

  return (
    <Section id="live" tone="surface" aria-labelledby="live-match-centre-title">
      {(summary.liveNow > 0 || activeTab === "live") && <LiveRefresh seconds={summary.liveNow > 0 ? 10 : 30} />}
      <div className="flex flex-col gap-5">
        <SectionHeading
          id="live-match-centre-title"
          title="Live Match Center"
          live
          description="Ball-by-ball scores across every competition covered by TMN Sport."
          descriptionClassName="text-body"
          action={{ href: "/live-scores", label: "All matches" }}
        />

        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((tab) => {
            const active = tab.key === activeTab;

            return (
              <Link
                key={tab.key}
                href={pageHref(params, { status: tab.key === "live" ? null : tab.key }, "live")}
                replace
                scroll={false}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "flex h-[37.5px] items-center gap-1.5 rounded-[4px] border px-4 text-[13px] leading-[19.5px] font-bold transition-colors",
                  active
                    ? "border-gold bg-gold text-ink"
                    : "border-tuna text-coal hover:border-ink hover:bg-white",
                )}
              >
                {tab.label}
                {tab.key === "live" && <LiveDot size={6} pulse={false} />}
              </Link>
            );
          })}

          <p className="w-full text-xs leading-[18px] text-tuna sm:ml-auto sm:w-auto">
            Scores update automatically · Delayed by up to 30 seconds
          </p>
        </div>

        {matches.length > 0 ? (
          // The key starts each tab's slider at its first card.
          <CardCarousel key={activeTab} label={carouselLabels[activeTab]}>
            {matches.map((match) => (
              <MatchCard key={match.id} match={match} fill />
            ))}
          </CardCarousel>
        ) : (
          <p className="rounded-lg border border-line bg-white px-4 py-10 text-center text-sm text-muted">
            {emptyMessages[activeTab]}
          </p>
        )}
      </div>
    </Section>
  );
}
