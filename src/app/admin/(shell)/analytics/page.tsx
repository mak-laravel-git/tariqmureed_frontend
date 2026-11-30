import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { Card, CardHeader, PageHeader, SecondaryLink } from "@/components/admin/AdminUi";
import { getTrafficReport } from "@/lib/admin/data";
import type { TrafficGroup } from "@/lib/admin/types";
import { cn } from "@/lib/cn";
import { firstParam } from "@/lib/url";

export const metadata: Metadata = { title: "Analytics" };

/** Private, request-time page: allowed to block during navigation. */
export const instant = false;

const RANGES = [
  { days: 1, label: "Today" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
];

const number = new Intl.NumberFormat("en-US");

/** "2026-11-30" as "30 Nov". */
const shortDate = (date: string): string =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

/** How the figure moved against the period before, or null when there is nothing to compare with. */
function change(now: number, before: number): string | null {
  if (before === 0) {
    return null;
  }

  const percent = Math.round(((now - before) / before) * 100);

  return `${percent > 0 ? "+" : ""}${percent}% on the period before`;
}

/** A list of groups with a bar showing each one's share of the visitors. */
function Shares({ title, groups }: { title: string; groups: TrafficGroup[] }) {
  const total = groups.reduce((sum, group) => sum + group.visitors, 0);

  return (
    <Card>
      <CardHeader title={title} />
      {groups.length > 0 ? (
        <ul className="px-5 py-3">
          {groups.map((group) => (
            <li key={group.name} className="py-2">
              <div className="flex justify-between gap-4 text-[13px] leading-5">
                <span className="min-w-0 truncate text-ink">{group.name}</span>
                <span className="shrink-0 tabular-nums text-muted">
                  {number.format(group.visitors)} · {Math.round((group.visitors / total) * 100)}%
                </span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-chip">
                <div className="h-full rounded-full bg-brand" style={{ width: `${(group.visitors / total) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-5 py-8 text-center text-sm text-muted">Nothing yet.</p>
      )}
    </Card>
  );
}

export default async function AnalyticsPage(props: PageProps<"/admin/analytics">) {
  await connection();

  const requested = Number(firstParam((await props.searchParams).days));
  const days = RANGES.some((range) => range.days === requested) ? requested : 7;
  const report = await getTrafficReport(days);
  const busiest = Math.max(1, ...report.daily.map((day) => day.views));
  const perVisitor = report.totals.visitors > 0 ? (report.totals.views / report.totals.visitors).toFixed(1) : "—";
  const comparison = (now: number, before: number): string => change(now, before) ?? "No earlier figures to compare";

  const totals = [
    { label: "Visitors", value: number.format(report.totals.visitors), hint: comparison(report.totals.visitors, report.previous.visitors) },
    { label: "Page views", value: number.format(report.totals.views), hint: comparison(report.totals.views, report.previous.views) },
    { label: "Pages per visitor", value: perVisitor, hint: "Page views divided by visitors" },
    { label: "On the website now", value: number.format(report.online), hint: "Seen in the last five minutes" },
  ];

  return (
    <>
      <PageHeader
        title="Analytics"
        description="Who visits the website and what they read."
        actions={
          <>
            <nav aria-label="Period" className="flex gap-1 rounded-md border border-line bg-white p-1">
              {RANGES.map((range) => (
                <Link
                  key={range.days}
                  href={`/admin/analytics?days=${range.days}`}
                  aria-current={range.days === days ? "page" : undefined}
                  className={cn("rounded px-3 py-1.5 text-xs font-medium", range.days === days ? "bg-[#fff6d6] text-ink" : "text-muted hover:text-ink")}
                >
                  {range.label}
                </Link>
              ))}
            </nav>
            <SecondaryLink href="/admin/advertisements/performance">Ad performance</SecondaryLink>
          </>
        }
      />

      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {totals.map((total) => (
          <Card key={total.label} className="p-5">
            <dt className="text-xs text-muted">{total.label}</dt>
            <dd className="mt-1 text-2xl leading-8 text-ink">{total.value}</dd>
            <dd className="mt-1 text-[11px] leading-4 text-muted">{total.hint}</dd>
          </Card>
        ))}
      </dl>

      {days > 1 && (
        <Card className="mt-6">
          <CardHeader title="Day by day" description="Yellow: page views. Dark: visitors. Point at a bar for its figures." />
          {report.totals.views > 0 ? (
            <div className="px-5 py-5">
              <div className="flex h-44 items-end gap-px">
                {report.daily.map((day) => (
                  <div
                    key={day.date}
                    title={`${shortDate(day.date)}: ${number.format(day.visitors)} visitors, ${number.format(day.views)} page views`}
                    className="relative h-full min-w-0 flex-1"
                  >
                    <div className="absolute inset-x-0 bottom-0 rounded-t-sm bg-brand" style={{ height: `${(day.views / busiest) * 100}%` }} />
                    <div className="absolute inset-x-[25%] bottom-0 rounded-t-sm bg-ink" style={{ height: `${(day.visitors / busiest) * 100}%` }} />
                  </div>
                ))}
              </div>
              <div className="mt-2 flex justify-between text-[11px] text-muted">
                <span>{shortDate(report.daily[0].date)}</span>
                <span>{shortDate(report.daily[report.daily.length - 1].date)}</span>
              </div>
            </div>
          ) : (
            <p className="px-5 py-10 text-center text-sm text-muted">No visits have been counted in this period.</p>
          )}
        </Card>
      )}

      <Card className="mt-6">
        <CardHeader title="Most read pages" description="The twenty pages opened most often." />
        {report.pages.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-[13px]">
              <thead className="border-b border-line text-[11px] text-muted uppercase">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">Page</th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">Views</th>
                </tr>
              </thead>
              <tbody>
                {report.pages.map((page) => (
                  <tr key={page.path} className="border-b border-line last:border-0">
                    <td className="px-5 py-3">
                      <a href={page.path} target="_blank" rel="noopener noreferrer" className="font-medium text-ink hover:underline">
                        {page.title ?? page.path}
                      </a>
                      {page.title && <span className="block text-[11px] text-muted">{page.path}</span>}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums">{number.format(page.views)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="px-5 py-10 text-center text-sm text-muted">No pages have been opened in this period.</p>
        )}
      </Card>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Shares title="Where visitors came from" groups={report.sources} />
        <Shares title="Devices" groups={report.devices} />
        <Shares title="Browsers" groups={report.browsers} />
      </div>

      <p className="mt-4 text-xs leading-[18px] text-muted">
        The website counts these itself, without cookies, from the day this page was added. A visitor is counted once on each day they come, so the
        same person on two days counts twice. Crawlers and visits by people signed in to this dashboard are left out. Search words and positions are in{" "}
        <a href="https://search.google.com/search-console" target="_blank" rel="noopener noreferrer" className="text-ink underline">
          Google Search Console
        </a>
        .
      </p>
    </>
  );
}
