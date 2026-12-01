import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { Card, CardHeader, PageHeader, SecondaryLink } from "@/components/admin/AdminUi";
import { comparison, DayBars, number, Shares, Tiles } from "@/components/admin/ReportParts";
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

export default async function AnalyticsPage(props: PageProps<"/admin/analytics">) {
  await connection();

  const requested = Number(firstParam((await props.searchParams).days));
  const days = RANGES.some((range) => range.days === requested) ? requested : 7;
  const report = await getTrafficReport(days);
  const counted = (groups: TrafficGroup[]) => groups.map((group) => ({ name: group.name, count: group.visitors }));
  const perVisitor = report.totals.visitors > 0 ? (report.totals.views / report.totals.visitors).toFixed(1) : "—";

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
            <SecondaryLink href="/admin/google-analytics">Google Analytics</SecondaryLink>
            <SecondaryLink href="/admin/advertisements/performance">Ad performance</SecondaryLink>
          </>
        }
      />

      <Tiles tiles={totals} />

      {days > 1 && (
        <Card className="mt-6">
          <CardHeader title="Day by day" description="Point at a bar for its figures." />
          {report.totals.views > 0 ? (
            <DayBars days={report.daily} />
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
        <Shares title="Where visitors came from" groups={counted(report.sources)} />
        <Shares title="Devices" groups={counted(report.devices)} />
        <Shares title="Browsers" groups={counted(report.browsers)} />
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
