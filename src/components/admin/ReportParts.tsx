import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

import { Card, CardHeader } from "./AdminUi";

/** Pieces shared by the dashboard's report pages (Analytics, Google Analytics, Google Ads). */

export const number = new Intl.NumberFormat("en-US");

/** "2026-11-30" as "30 Nov". */
export const shortDate = (date: string): string =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

/** How a figure moved against the period before. */
export function comparison(now: number, before: number): string {
  if (before === 0) {
    return "No earlier figures to compare";
  }

  const percent = Math.round(((now - before) / before) * 100);

  return `${percent > 0 ? "+" : ""}${percent}% on the period before`;
}

export function Tiles({ tiles }: { tiles: { label: string; value: string; hint: string }[] }) {
  return (
    <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {tiles.map((tile) => (
        <Card key={tile.label} className="p-5">
          <dt className="text-xs text-muted">{tile.label}</dt>
          <dd className="mt-1 text-2xl leading-8 text-ink">{tile.value}</dd>
          <dd className="mt-1 text-[11px] leading-4 text-muted">{tile.hint}</dd>
        </Card>
      ))}
    </dl>
  );
}

/** One bar per day: page views, with the visitors inside it. Point at a day for its figures. */
export function DayBars({ days }: { days: { date: string; visitors: number; views: number }[] }) {
  const busiest = Math.max(1, ...days.map((day) => Math.max(day.views, day.visitors)));

  return (
    <div className="px-5 py-5">
      <div className="flex h-44 items-end gap-px">
        {days.map((day) => (
          <div
            key={day.date}
            title={`${shortDate(day.date)}: ${number.format(day.visitors)} visitors, ${number.format(day.views)} page views`}
            className="relative h-full min-w-0 flex-1 hover:bg-surface"
          >
            <div className="absolute inset-x-0 bottom-0 rounded-t-sm bg-brand" style={{ height: `${(day.views / busiest) * 100}%` }} />
            <div className="absolute inset-x-[25%] bottom-0 rounded-t-sm bg-ink" style={{ height: `${(day.visitors / busiest) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-muted">
        <span>{days.length > 0 && shortDate(days[0].date)}</span>
        <span className="flex gap-4">
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-sm bg-brand" />
            Page views
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-sm bg-ink" />
            Visitors
          </span>
        </span>
        <span>{days.length > 0 && shortDate(days[days.length - 1].date)}</span>
      </div>
    </div>
  );
}

/** A list of groups with a bar showing each one's share of them all. A null list is one Google would not answer. */
export function Shares({ title, description, groups }: { title: string; description?: string; groups: { name: string; count: number }[] | null }) {
  const total = (groups ?? []).reduce((sum, group) => sum + group.count, 0);

  return (
    <Card>
      <CardHeader title={title} description={description} />
      {groups && total > 0 ? (
        <ul className="px-5 py-3">
          {groups.map((group) => (
            <li key={group.name} className="py-2">
              <div className="flex justify-between gap-4 text-[13px] leading-5">
                <span className="min-w-0 truncate text-ink">{group.name}</span>
                <span className="shrink-0 tabular-nums text-muted">
                  {number.format(group.count)} · {Math.round((group.count / total) * 100)}%
                </span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-chip">
                <div className="h-full rounded-full bg-brand" style={{ width: `${(group.count / total) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-5 py-8 text-center text-sm text-muted">{groups ? "Nothing yet." : "Google did not answer this part."}</p>
      )}
    </Card>
  );
}

export interface Column {
  label: string;
  right?: boolean;
}

/** A table with right-aligned figures. Each row lists one value per column; the first one names the row. */
export function DataTable({ columns, rows, empty = "Nothing yet." }: { columns: Column[]; rows: { key: string; cells: ReactNode[] }[]; empty?: string }) {
  if (rows.length === 0) {
    return <p className="px-5 py-8 text-center text-sm text-muted">{empty}</p>;
  }

  const cell = (index: number): string => cn("px-3 py-3 first:pl-5 last:pr-5", columns[index].right && "text-right whitespace-nowrap tabular-nums");

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] text-left text-[13px]">
        <thead className="border-b border-line text-[11px] text-muted uppercase">
          <tr>
            {columns.map((column, index) => (
              <th key={column.label} scope="col" className={cn(cell(index), "font-medium")}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-b border-line last:border-0">
              {row.cells.map((value, index) =>
                index === 0 ? (
                  <th key={columns[index].label} scope="row" className={cn(cell(index), "font-normal break-words text-ink")}>
                    {value}
                  </th>
                ) : (
                  <td key={columns[index].label} className={cell(index)}>
                    {value}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mb-4 rounded-md border border-[#f3c4c1] bg-[#fde8e7] px-4 py-2.5 text-xs font-medium text-live">
      {children}
    </p>
  );
}
