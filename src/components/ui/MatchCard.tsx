import Link from "@/components/ui/Link";
import type { Match, MatchSide, MatchState } from "@/lib/api/types";
import { cn } from "@/lib/cn";

import { LiveDot } from "./LiveDot";
import { MatchTime } from "./MatchTime";
import { ScoreText } from "./ScoreText";
import { Tag } from "./Tag";
import { TeamBadge } from "./TeamBadge";

function StateTag({ state }: { state: MatchState }) {
  switch (state) {
    case "live":
      return (
        <Tag tone="live" className="px-1.5 py-0.5 text-[10px] tracking-[0.8px]">
          <LiveDot tone="white" pulse={false} size={5} />
          Live
        </Tag>
      );
    case "break":
      return (
        <Tag tone="break" className="px-1.5 py-0.5 text-[10px] tracking-[0.8px]">
          <LiveDot tone="white" pulse={false} size={5} />
          Break
        </Tag>
      );
    case "upcoming":
      return (
        <Tag tone="upcoming" className="px-1.5 py-0.5 text-[10px] tracking-[0.8px]">
          Upcoming
        </Tag>
      );
    case "result":
      return (
        <Tag tone="win" className="px-1.5 py-0.5 text-[10px] tracking-[0.8px]">
          Result
        </Tag>
      );
  }
}

function SideRow({
  side,
  showProgress,
  startsAt,
  className,
}: {
  side: MatchSide;
  showProgress: boolean;
  startsAt: string;
  className?: string;
}) {
  const subline = showProgress && !side.score ? side.note : null;

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <TeamBadge team={side.team} size={28} rectangularFlag />

      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-[12px] leading-4 font-normal break-words text-ink sm:text-[13px] sm:leading-[18px]">
          {side.team.name}
        </p>
        {subline && <p className="truncate text-[10px] leading-[14px] text-muted">{subline}</p>}
      </div>

      {side.score ? (
        // The overs of the innings stand beside the score, in live matches and in finished ones alike.
        <p className="flex shrink-0 items-baseline justify-end gap-1 text-right text-[12px] leading-4 font-semibold whitespace-nowrap text-ink sm:text-[13px] sm:leading-[18px]">
          <span>
            <ScoreText score={side.score} />
          </span>
          {side.overs && <span className="text-[10px] leading-[14px] font-medium text-muted">({side.overs})</span>}
          {side.isBatting && <LiveDot size={5} />}
        </p>
      ) : side.startTime ? (
        <p className="shrink-0 text-[11px] leading-4 font-medium text-muted">
          <MatchTime iso={startsAt} show="time" />
        </p>
      ) : null}
    </div>
  );
}

interface MatchCardProps {
  match: Match;
  /** Fills the height of its row, so that cards of different kinds end up the same size. */
  fill?: boolean;
}

/** Scorecard-style summary of a live, upcoming or completed match. */
export function MatchCard({ match, fill }: MatchCardProps) {
  const inPlay = match.state === "live" || match.state === "break";
  // Room for a name and a score line, so the divider sits at the same height with or without the score.
  const rowClass = fill ? "min-h-[32px]" : undefined;

  // Bottom-right chamfer (~18px) matching the cut-corner reference; inset stroke keeps the edge on the diagonal.
  const chamfer =
    "[clip-path:polygon(0_0,100%_0,100%_calc(100%-18px),calc(100%-18px)_100%,0_100%)]";

  return (
    <article
      className={cn(
        "min-w-0 bg-line p-px transition-shadow focus-within:ring-2 focus-within:ring-ink hover:shadow-[0_2px_10px_rgba(17,17,17,0.06)]",
        "rounded-md rounded-br-none",
        chamfer,
        fill ? "flex h-full flex-col" : "self-start",
      )}
    >
      <div
        className={cn(
          "min-w-0 overflow-hidden bg-white",
          "rounded-[5px] rounded-br-none",
          "[clip-path:polygon(0_0,100%_0,100%_calc(100%-17px),calc(100%-17px)_100%,0_100%)]",
          fill ? "flex h-full flex-col" : undefined,
        )}
      >
        <Link
          href={`/matches/${match.slug}`}
          aria-label={`${match.home.team.name} vs ${match.away.team.name} match details`}
          className={cn("outline-none", fill ? "flex flex-1 flex-col" : "block")}
        >
          <header className="flex items-center justify-between gap-2 border-b border-line bg-card-header px-2.5 py-1.5">
            <div className="flex min-w-0 items-center gap-1.5">
              {inPlay && <LiveDot size={6} />}
              <span className="truncate text-[10px] leading-[14px] font-semibold text-charade">
                {match.competition.name}
              </span>
              <span className="rounded-[3px] bg-chip px-1 py-0.5 text-[9px] leading-[12px] font-semibold tracking-[0.2px] text-muted uppercase">
                {match.competition.format}
              </span>
            </div>
            <StateTag state={match.state} />
          </header>

          <div className={cn("flex flex-col gap-2 p-2.5", fill && "flex-1")}>
            <SideRow side={match.home} showProgress={inPlay} startsAt={match.startsAt} className={rowClass} />
            <SideRow side={match.away} showProgress={inPlay} startsAt={match.startsAt} className={rowClass} />

            <footer className={cn("flex flex-col gap-1 border-t border-line pt-2", fill && "mt-auto flex-1")}>
              {/* Fixed two-line summary so filled cards in a row stay the same height. */}
              <p
                className={cn(
                  "line-clamp-2 min-h-[32px] text-[11px] leading-4 font-medium",
                  match.summary
                    ? match.summaryTone === "live"
                      ? "text-live"
                      : "text-charade"
                    : "text-transparent",
                )}
              >
                {match.summary || "—"}
              </p>
              <p className="flex flex-wrap items-center gap-x-1.5 text-[10px] leading-[14px] text-muted">
                <MatchTime iso={match.startsAt} show="date" />
                <span aria-hidden="true">·</span>
                <MatchTime iso={match.startsAt} show="timeZone" />
              </p>
            </footer>
          </div>
        </Link>
      </div>
    </article>
  );
}
