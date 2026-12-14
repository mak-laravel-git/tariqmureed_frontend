import { Container } from "@/components/ui/Container";
import { PauseIcon } from "@/components/ui/icons";
import Link from "@/components/ui/Link";
import { LiveDot } from "@/components/ui/LiveDot";
import { ScoreText } from "@/components/ui/ScoreText";
import { TeamBadge } from "@/components/ui/TeamBadge";
import type { MatchDetail, MatchSide, MatchState } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { formatMatchDay } from "@/lib/format";

const FLAG_SIZE_MOBILE = 56;
const FLAG_SIZE_DESKTOP = 100;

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
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-[13px] leading-4 font-black tracking-[1.4px] uppercase",
        state === "break"
          ? "bg-break-bg text-break"
          : state === "upcoming"
            ? "bg-upcoming text-white"
            : state === "result"
              ? "bg-win/15 text-win ring-1 ring-win/25"
              : "bg-ink text-white",
      )}
    >
      {state === "break" && <PauseIcon />}
      {statusLabel(state)}
    </span>
  );
}

function MidColumn({ state, format }: { state: MatchState; format?: string }) {
  return (
    <div className="flex w-full flex-col items-center gap-1 py-0.5 sm:w-auto sm:min-w-[10rem] sm:gap-1.5 sm:px-2 sm:py-0">
      {format && (
        <span className="rounded-sm bg-white/20 px-3 py-1 text-xs leading-4 font-bold tracking-[0.8px] text-white uppercase">
          {format}
        </span>
      )}

      <span className="py-1 text-[34px] leading-none font-black text-white sm:text-[56px]">VS</span>

      {state === "live" ? (
        <span className="inline-flex items-center gap-1.5 rounded-sm bg-live px-3 py-1.5 text-[13px] leading-4 font-black tracking-[1.4px] text-white uppercase">
          <LiveDot tone="white" pulse size={5} />
          Live
        </span>
      ) : (
        <StatusBadge state={state} />
      )}
    </div>
  );
}

function BatCue() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3 shrink-0 text-white sm:size-3.5" fill="currentColor">
      <path d="M13.6 1.1a1.4 1.4 0 0 1 2 2l-7.4 7.4-2.3.3.3-2.3 7.4-7.4ZM1 14.5l2.2-3.8 1.9 1.9L1 14.5Z" />
    </svg>
  );
}

function TeamFlag({ team }: { team: MatchSide["team"] }) {
  return (
    <>
      <span className="sm:hidden">
        <TeamBadge team={team} size={FLAG_SIZE_MOBILE} rectangularFlag borderless />
      </span>
      <span className="hidden sm:inline-flex">
        <TeamBadge team={team} size={FLAG_SIZE_DESKTOP} rectangularFlag borderless />
      </span>
    </>
  );
}

function SideBlock({ side, align }: { side: MatchSide; align: "home" | "away" }) {
  const hasScore = Boolean(side.score);
  const isHome = align === "home";

  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-3 sm:gap-5",
        // Home left (flag → copy); away right (copy → flag) — mirrors look balanced.
        isHome ? "justify-start" : "justify-end",
      )}
    >
      <span className={cn("shrink-0", isHome ? "order-1" : "order-2")}>
        <TeamFlag team={side.team} />
      </span>

      <div
        className={cn(
          "min-w-0 flex-1 sm:flex-none",
          isHome ? "order-2 text-left" : "order-1 text-right",
        )}
      >
        <p className="truncate text-base leading-6 font-bold text-white sm:max-w-[20rem] sm:text-[22px] sm:leading-7">
          {side.team.name}
        </p>

        <div
          className={cn(
            "mt-0.5 flex min-w-0 items-center gap-1.5 text-[26px] leading-8 font-black tracking-tight text-white sm:mt-1 sm:text-[42px] sm:leading-[48px]",
            isHome ? "justify-start" : "justify-end",
          )}
        >
          {!isHome && side.isBatting && <BatCue />}
          {hasScore ? (
            <span className="min-w-0">
              <ScoreText score={side.score ?? ""} inlineFrom="xl" />
            </span>
          ) : (
            <span className="text-base font-bold text-white sm:text-[28px]">{side.note ?? "Yet to bat"}</span>
          )}
          {isHome && side.isBatting && <BatCue />}
        </div>

        {side.overs && (
          <p className="mt-0.5 text-[13px] leading-5 font-semibold text-white sm:text-base">
            {side.overs} overs
          </p>
        )}
      </div>
    </div>
  );
}

/** Match Centre banner: title, meta, three-column scoreboard and summary. */
export function MatchHeader({ match }: { match: MatchDetail }) {
  const meta = [match.competition.name, match.subtitle || match.venue]
    .filter((part, index, parts): part is string => Boolean(part) && parts.indexOf(part) === index)
    .join(" · ");
  const footer = match.summary ?? match.tossNote;

  return (
    <section className="overflow-x-hidden bg-black">
      <Container className="py-5 sm:py-8 lg:py-10">
        <div className="flex flex-col items-center px-1 text-center">
          <p className="text-[26px] leading-8 font-bold tracking-[-1px] text-white sm:text-[34px] sm:leading-10">
            Match Centre
          </p>
          <p className="mt-2 max-w-4xl text-[13px] leading-5 font-semibold text-white sm:text-base sm:leading-6">
            {meta}
          </p>
          {/* Distinguishes this meeting for screen readers and search engines. */}
          <h1 className="sr-only">
            {match.title}
            <span>, {formatMatchDay(match.startsAt)}</span>
          </h1>
        </div>

        <div className="mt-4 sm:mt-7">
          {/* Phone: stacked home → VS → away. Desktop: 3-column scoreboard. */}
          <div className="flex flex-col items-stretch gap-3 sm:grid sm:min-h-0 sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:gap-6">
            <SideBlock side={match.home} align="home" />
            <MidColumn state={match.state} format={match.competition.format} />
            <SideBlock side={match.away} align="away" />
          </div>

          {footer && (
            <p className="mx-auto mt-4 max-w-3xl px-1 text-center text-base leading-6 font-bold text-white sm:mt-6 sm:text-xl sm:leading-7">
              {footer}
            </p>
          )}
        </div>

        <p className="sr-only">
          <Link href="/live-scores">Back to live scores</Link>
        </p>
      </Container>
    </section>
  );
}
