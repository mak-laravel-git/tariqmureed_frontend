import { MatchCard } from "@/components/ui/MatchCard";
import type { Match } from "@/lib/api/types";
import { cn } from "@/lib/cn";

/** Shared match-card grid: equal heights, max 4 per row on wide screens. */
export function MatchCardGrid({
  matches,
  className,
}: {
  matches: Match[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid auto-rows-fr grid-cols-1 items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
        className,
      )}
    >
      {matches.map((match) => (
        <MatchCard key={match.id} match={match} fill />
      ))}
    </div>
  );
}
