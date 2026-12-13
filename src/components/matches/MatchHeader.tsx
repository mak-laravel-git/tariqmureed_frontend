import { Container } from "@/components/ui/Container";
import Link from "@/components/ui/Link";
import { LiveDot } from "@/components/ui/LiveDot";
import { ScoreText } from "@/components/ui/ScoreText";
import { TeamBadge } from "@/components/ui/TeamBadge";
import type { MatchDetail, MatchSide, MatchState } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { formatMatchDay } from "@/lib/format";

const FLAG_SIZE_MOBILE = 64;
const FLAG_SIZE_DESKTOP = 140;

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
        "inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-[10px] leading-[15px] font-black tracking-[1.4px] uppercase",
        state === "break"
          ? "bg-break text-white"
          : state === "upcoming"
            ? "bg-upcoming text-white"
            : state === "result"
              ? "bg-win/15 text-win ring-1 ring-win/25"
              : "bg-ink text-white",
      )}
    >
      {state === "break" && <LiveDot tone="white" pulse={false} size={5} />}
      {statusLabel(state)}
    </span>
  );
}

function MidColumn({ state, format }: { state: MatchState; format?: string }) {
  return (
    <div className="flex w-full flex-col items-center gap-1.5 px-1 sm:w-auto sm:min-w-[13rem] sm:gap-2.5 sm:px-2">
      {format && (
        <span className="rounded-sm bg-ink/55 px-2 py-0.5 text-[9px] leading-[12px] font-bold tracking-[0.6px] text-white uppercase shadow-sm">
          {format}
        </span>
      )}

      {/* eslint-disable-next-line @next/next/no-img-element -- static brand mark from /public */}
      <img
        src="/images/brand/vs-gold.png"
        alt=""
        aria-hidden="true"
        width={340}
        height={204}
        className="h-16 w-auto max-w-[42vw] object-contain mix-blend-screen sm:h-40 sm:max-w-none lg:h-44"
      />

      {state === "live" ? (
        <span className="match-centre-live-word rounded-sm bg-live px-2.5 py-1 text-[10px] sm:text-[12px]">
          <LiveDot tone="white" pulse size={6} />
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
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3 shrink-0 text-white/90 sm:size-3.5" fill="currentColor">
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
        "flex min-w-0 items-center gap-2.5 sm:gap-5",
        // Mobile: both sides read left-to-right (flag → copy) for a clean stack.
        "justify-start",
        isHome ? "sm:justify-start" : "sm:justify-end",
      )}
    >
      <span className={cn("shrink-0", !isHome && "order-2 sm:order-2", isHome && "order-1")}>
        <TeamFlag team={side.team} />
      </span>

      <div
        className={cn(
          "min-w-0 flex-1 sm:flex-none",
          isHome ? "order-2 text-left sm:text-left" : "order-1 text-left sm:order-1 sm:text-right",
        )}
      >
        <p className="match-centre-copy truncate text-[11px] leading-4 font-extrabold tracking-[0.04em] text-white uppercase italic sm:max-w-[18rem] sm:text-[15px] sm:leading-5">
          {side.team.name}
        </p>
        <p
          className={cn(
            "match-centre-copy mt-1 flex items-center gap-1 text-[22px] leading-7 font-black tracking-tight text-white sm:mt-1.5 sm:gap-1.5 sm:text-[40px] sm:leading-10",
            !isHome && "sm:justify-end",
          )}
        >
          {!isHome && side.isBatting && <span className="hidden sm:inline-flex"><BatCue /></span>}
          {hasScore ? (
            <ScoreText score={side.score ?? ""} inlineFrom="xl" />
          ) : (
            <span className="text-base font-bold text-white sm:text-2xl">{side.note ?? "Yet to bat"}</span>
          )}
          {(isHome ? side.isBatting : false) && <BatCue />}
          {!isHome && side.isBatting && <span className="sm:hidden"><BatCue /></span>}
        </p>
        {side.overs && (
          <p className="match-centre-copy mt-0.5 text-[10px] leading-4 font-semibold text-white sm:text-[11px]">
            {side.overs} overs
          </p>
        )}
      </div>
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
    <section className="match-centre-hero">
      <Container className="py-8 sm:py-16 lg:py-[4.5rem]">
        <div className="match-centre-rise flex flex-col items-center px-1 text-center">
          <p className="match-centre-copy font-display text-[22px] leading-none font-bold tracking-[0.04em] text-white uppercase italic sm:text-[32px]">
            Match Centre
          </p>
          <p className="match-centre-copy mt-2 max-w-3xl text-[11px] leading-4 font-semibold text-white sm:mt-3 sm:text-[13px] sm:leading-5">
            {meta}
          </p>
          {/* Distinguishes this meeting for screen readers and search engines. */}
          <h1 className="sr-only">
            {match.title}
            <span>, {formatMatchDay(match.startsAt)}</span>
          </h1>
        </div>

        <div className="match-centre-rise match-centre-rise-delay mt-6 sm:mt-14">
          {/* Mobile: stacked home → VS → away. Desktop: 3-column scoreboard. */}
          <div className="flex flex-col items-stretch gap-4 sm:grid sm:min-h-[9rem] sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:gap-8">
            <SideBlock side={match.home} align="home" />
            <MidColumn state={match.state} format={match.competition.format} />
            <SideBlock side={match.away} align="away" />
          </div>

          {footer && (
            <p className="match-centre-copy mx-auto mt-6 max-w-3xl px-1 text-center text-[13px] leading-5 font-semibold text-white sm:mt-12 sm:text-[15px]">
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
