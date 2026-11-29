"use client";

import { useActionState, useMemo, useState } from "react";

import { saveLiveCentreAction } from "@/app/admin/actions";
import type { FormState, LiveCentreChoice, LiveCentreRow } from "@/lib/admin/types";
import { cn } from "@/lib/cn";

import { Card, CardHeader, FormMessage, secondaryButtonClass, TextInput } from "./AdminUi";

const initial: FormState = { status: "idle", message: "" };

const arrow = "flex size-8 items-center justify-center rounded-md border border-line bg-white text-sm text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-line";

function MatchText({ match }: { match: LiveCentreRow }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block truncate text-[13px] leading-5 font-semibold text-ink">{match.name}</span>
      <span className="block truncate text-[11px] leading-4 text-muted">{match.detail}</span>
      <span className="mt-1 flex items-center gap-2 text-[11px] leading-4 text-muted">
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[10.5px] font-semibold whitespace-nowrap",
            match.paused ? "bg-[#fff2c2] text-[#7a5b00]" : "bg-[#fdecec] text-[#b42318]",
          )}
        >
          {match.paused ? "Break" : "Playing"}
        </span>
        <span className="truncate">{match.status}</span>
      </span>
    </span>
  );
}

/** Arranges which of the matches in play the home page's Live Match Center shows first. */
export function LiveCentrePicker({ initialChoice }: { initialChoice: LiveCentreChoice }) {
  const [state, action, pending] = useActionState(saveLiveCentreAction, initial);
  const [selected, setSelected] = useState<LiveCentreRow[]>(initialChoice.selected);
  const [available, setAvailable] = useState<LiveCentreRow[]>(initialChoice.available);
  const [query, setQuery] = useState("");

  const matching = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return needle ? available.filter((match) => `${match.name} ${match.detail}`.toLowerCase().includes(needle)) : available;
  }, [available, query]);

  const move = (index: number, to: number) =>
    setSelected((current) => {
      const next = [...current];
      const [match] = next.splice(index, 1);
      next.splice(to, 0, match);

      return next;
    });

  const add = (match: LiveCentreRow) => {
    setAvailable((current) => current.filter((entry) => entry.id !== match.id));
    setSelected((current) => [...current, match]);
  };

  const remove = (match: LiveCentreRow) => {
    setSelected((current) => current.filter((entry) => entry.id !== match.id));
    // Back to its place: matches being played first, internationals before the rest.
    setAvailable((current) =>
      [...current, match].sort((a, b) => Number(a.paused) - Number(b.paused) || Number(b.international) - Number(a.international)),
    );
  };

  return (
    <form action={action} id="live-centre-form" aria-busy={pending} className="flex flex-col gap-5">
      <input type="hidden" name="matches" value={JSON.stringify(selected.map((match) => Number(match.id)))} />
      <FormMessage status={state.status} message={state.message} />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="self-start">
          <CardHeader
            title={`Shown first (${selected.length})`}
            description="In this order. A match on a break moves below those being played until play resumes."
          />
          {selected.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs leading-5 text-muted">
              Nothing is arranged, so international matches are shown first, then league matches.
            </p>
          ) : (
            <ol className="divide-y divide-line">
              {selected.map((match, index) => (
                <li key={match.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="w-6 shrink-0 text-center text-xs font-bold text-muted tabular-nums">{index + 1}</span>
                  <MatchText match={match} />
                  <span className="flex shrink-0 items-center gap-1.5">
                    <button type="button" onClick={() => move(index, 0)} disabled={index === 0} aria-label={`Move ${match.name} to the top`} title="To the top" className={arrow}>
                      ⤒
                    </button>
                    <button type="button" onClick={() => move(index, index - 1)} disabled={index === 0} aria-label={`Move ${match.name} up`} title="Up" className={arrow}>
                      ↑
                    </button>
                    <button type="button" onClick={() => move(index, index + 1)} disabled={index === selected.length - 1} aria-label={`Move ${match.name} down`} title="Down" className={arrow}>
                      ↓
                    </button>
                    <button type="button" onClick={() => remove(match)} aria-label={`Remove ${match.name}`} className={secondaryButtonClass("h-8 px-2.5 text-xs text-live hover:border-live")}>
                      Remove
                    </button>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card className="self-start">
          <CardHeader title={`Other live matches (${available.length})`} description="Add a match to the first list to show it before these." />
          <div className="border-b border-line px-4 py-3">
            <TextInput
              aria-label="Search live matches"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              // Enter would otherwise save the form.
              onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
              placeholder="Search by team or competition…"
            />
          </div>
          {matching.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-muted">
              {available.length > 0 ? "No live matches match your search." : selected.length > 0 ? "Every live match is in the first list." : "No match is live right now."}
            </p>
          ) : (
            <ul className="max-h-[560px] divide-y divide-line overflow-y-auto">
              {matching.map((match) => (
                <li key={match.id} className="flex items-center gap-3 px-4 py-3">
                  <MatchText match={match} />
                  <button type="button" onClick={() => add(match)} aria-label={`Add ${match.name}`} className={secondaryButtonClass("h-8 shrink-0 px-2.5 text-xs")}>
                    Add
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </form>
  );
}
