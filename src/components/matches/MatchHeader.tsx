import { Container } from "@/components/ui/Container";
import Link from "@/components/ui/Link";
import { LiveDot } from "@/components/ui/LiveDot";
import { ScoreText } from "@/components/ui/ScoreText";
import { TeamBadge } from "@/components/ui/TeamBadge";
import type { MatchDetail, MatchSide, MatchState } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { formatMatchDay } from "@/lib/format";

function statusLabel(state: MatchState): string {
  switch (state) {
    case "live":
      return "In progress";
    case "break":
      return "Break";
    case "result":
      return "Result";
    case "upcoming":
      return "Upcoming";
  }
}

function StatusBadge({ state }: { state: MatchState }) {
  const live = state === "live" || state === "break";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-[10px] leading-[15px] font-black tracking-[1.2px] uppercase",
        live
          ? "bg-live text-white"
          : state === "result"
            ? "bg-win/12 text-win"
            : "bg-ink text-white",
      )}
    >
      {live && <LiveDot tone="white" pulse={false} size={5} />}
      {statusLabel(state)}
    </span>
  );
}

function BatCue() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 shrink-0 text-ink" fill="currentColor">
      <path d="M13.6 1.1a1.4 1.4 0 0 1 2 2l-7.4 7.4-2.3.3.3-2.3 7.4-7.4ZM1 14.5l2.2-3.8 1.9 1.9L1 14.5Z" />
    </svg>
  );
}

function SideBlock({ side, align }: { side: MatchSide; align: "home" | "away" }) {
  const hasScore = Boolean(side.score);
  const isHome = align === "home";

  const score = (
    <div className={cn("min-w-0", isHome ? "text-left" : "text-right")}>
      <p className="flex items-center gap-1.5 text-2xl leading-8 font-black text-ink sm:text-[34px] sm:leading-9">
        {side.isBatting && <BatCue />}
        {hasScore ? (
          <ScoreText score={side.score ?? ""} inlineFrom="xl" />
        ) : (
          <span className="text-lg font-bold sm:text-2xl">{side.note ?? "Yet to bat"}</span>
        )}
      </p>
      {side.overs && <p className="text-[11px] leading-4 text-muted">{side.overs} overs</p>}
    </div>
  );

  const flag = <TeamBadge team={side.team} size={72} rectangularFlag />;

  return (
    <div className={cn("flex min-w-0 flex-col gap-2", isHome ? "items-start" : "items-end")}>
      {/* Home: flag → score. Away: score → flag (mirrored), matching the Match Centre reference. */}
      <div className="flex items-center gap-3 sm:gap-4">
        {isHome ? (
          <>
            {flag}
            {score}
          </>
        ) : (
          <>
            {score}
            {flag}
          </>
        )}
      </div>
      <p
        className={cn(
          "max-w-full truncate text-[13px] leading-5 font-bold text-ink sm:text-[15px]",
          isHome ? "text-left" : "text-right",
        )}
      >
        {side.team.name}
      </p>
    </div>
  );
}

/** Match Centre banner: title, meta, three-column scoreboard and summary. */
export function MatchHeader({ match }: { match: MatchDetail }) {
  // The sub-title often repeats the competition's name; say it once.
  const meta = [match.competition.name, match.subtitle || match.venue]
    .filter((part, index, parts): part is string => Boolean(part) && parts.indexOf(part) === index)
    .join(" · ");
  const footer = match.summary ?? match.tossNote;

  return (
    <section className="bg-surface">
      <Container className="py-8">
        <div className="flex flex-col items-center text-center">
          <p className="text-[22px] leading-[26px] font-bold tracking-[-1px] text-ink sm:text-[26px]">
            Match Centre
          </p>
          <p className="mt-2 max-w-3xl text-xs leading-4 text-muted sm:text-[13px] sm:leading-5">{meta}</p>
          {/* Distinguishes this meeting for screen readers and search engines. */}
          <h1 className="sr-only">
            {match.title}
            <span>, {formatMatchDay(match.startsAt)}</span>
          </h1>
        </div>

        <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
          <SideBlock side={match.home} align="home" />

          <div className="flex flex-col items-center gap-2 px-1">
            {match.competition.format && (
              <span className="rounded-[3px] bg-chip px-1.5 py-0.5 text-[9px] leading-[12px] font-semibold tracking-[0.4px] text-muted uppercase">
                {match.competition.format}
              </span>
            )}
            <StatusBadge state={match.state} />
          </div>

          <SideBlock side={match.away} align="away" />
        </div>

        {footer && (
          <p className="mx-auto mt-6 max-w-3xl text-center text-sm leading-5 font-bold text-ink sm:text-[15px]">
            {footer}
          </p>
        )}

        <p className="sr-only">
          <Link href="/live-scores">Back to live scores</Link>
        </p>
      </Container>
    </section>
  );
}
