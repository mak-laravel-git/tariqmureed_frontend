import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { Card, CardHeader, PageHeader, StatusBadge } from "@/components/admin/AdminUi";
import { getAdReport } from "@/lib/admin/data";
import { cn } from "@/lib/cn";
import { firstParam } from "@/lib/url";

export const metadata: Metadata = { title: "Ad Performance" };

/** Private, request-time page: allowed to block during navigation. */
export const instant = false;

const RANGES = [7, 30, 90];

const number = new Intl.NumberFormat("en-US");

/** "2026-11-30" as "30 Nov". */
const shortDate = (date: string): string =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

const rate = (value: number | null): string => (value === null ? "—" : `${value.toFixed(2)}%`);

export default async function AdPerformancePage(props: PageProps<"/admin/advertisements/performance">) {
  await connection();

  const requested = Number(firstParam((await props.searchParams).days));
  const days = RANGES.includes(requested) ? requested : 30;
  const report = await getAdReport(days);
  const busiest = Math.max(1, ...report.daily.map((day) => day.views));

  const totals = [
    { label: "Views", value: number.format(report.totals.views), hint: "Times an ad was at least half on screen" },
    { label: "Clicks", value: number.format(report.totals.clicks), hint: "Clicks on image banners" },
    { label: "Click rate", value: rate(report.totals.ctr), hint: "Clicks per hundred banner views" },
  ];

  return (
    <>
      <PageHeader
        title="Ad Performance"
        description="How often your advertisements were seen and clicked."
        back={{ href: "/admin/advertisements", label: "Back to advertisements" }}
        actions={
          <nav aria-label="Period" className="flex gap-1 rounded-md border border-line bg-white p-1">
            {RANGES.map((range) => (
              <Link
                key={range}
                href={`/admin/advertisements/performance?days=${range}`}
                aria-current={range === days ? "page" : undefined}
                className={cn("rounded px-3 py-1.5 text-xs font-medium", range === days ? "bg-[#fff6d6] text-ink" : "text-muted hover:text-ink")}
              >
                {range} days
              </Link>
            ))}
          </nav>
        }
      />

      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {totals.map((total) => (
          <Card key={total.label} className="p-5">
            <dt className="text-xs text-muted">{total.label}</dt>
            <dd className="mt-1 text-2xl leading-8 text-ink">{total.value}</dd>
            <dd className="mt-1 text-[11px] leading-4 text-muted">{total.hint}</dd>
          </Card>
        ))}
      </dl>

      <Card className="mt-6">
        <CardHeader title="Views per day" description={`The last ${report.days} days. Point at a bar for its figures.`} />
        {report.totals.views > 0 ? (
          <div className="px-5 py-5">
            <div className="flex h-40 items-end gap-px">
              {report.daily.map((day) => (
                <div
                  key={day.date}
                  title={`${shortDate(day.date)}: ${number.format(day.views)} views, ${number.format(day.clicks)} clicks`}
                  className="flex h-full min-w-0 flex-1 items-end"
                >
                  <div className="w-full rounded-t-sm bg-brand" style={{ height: `${(day.views / busiest) * 100}%` }} />
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-muted">
              <span>{shortDate(report.daily[0].date)}</span>
              <span>{shortDate(report.daily[report.daily.length - 1].date)}</span>
            </div>
          </div>
        ) : (
          <p className="px-5 py-10 text-center text-sm text-muted">No advertisement has been seen in this period.</p>
        )}
      </Card>

      <Card className="mt-6">
        <CardHeader title="Each advertisement" description="Ads running now, and ads seen in this period." />
        {report.ads.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[13px]">
              <thead className="border-b border-line text-[11px] text-muted uppercase">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">Advertisement</th>
                  <th scope="col" className="px-3 py-3 font-medium">Place</th>
                  <th scope="col" className="px-3 py-3 font-medium">Status</th>
                  <th scope="col" className="px-3 py-3 text-right font-medium">Views</th>
                  <th scope="col" className="px-3 py-3 text-right font-medium">Clicks</th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">Click rate</th>
                </tr>
              </thead>
              <tbody>
                {report.ads.map((ad) => (
                  <tr key={ad.id} className="border-b border-line last:border-0">
                    <td className="px-5 py-3">
                      <Link href={`/admin/advertisements/${ad.id}`} className="font-medium text-ink hover:underline">
                        {ad.title}
                      </Link>
                      <span className="block text-[11px] text-muted">
                        {ad.adType === "adsense" ? "Google AdSense unit" : ad.advertiser || "Image banner"}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-muted">{ad.placement}</td>
                    <td className="px-3 py-3">
                      <StatusBadge status={ad.running ? "Active" : "Hidden from website"} />
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">{number.format(ad.views)}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{ad.clicks === null ? "—" : number.format(ad.clicks)}</td>
                    <td className="px-5 py-3 text-right tabular-nums">{rate(ad.ctr)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="px-5 py-10 text-center text-sm text-muted">No advertisement is running yet.</p>
        )}
      </Card>

      <p className="mt-4 text-xs leading-[18px] text-muted">
        These are the website&apos;s own counts. Earnings and clicks of Google AdSense units are shown in your{" "}
        <a href="https://adsense.google.com" target="_blank" rel="noopener noreferrer" className="text-ink underline">
          AdSense account
        </a>
        , and its figures can differ from the views counted here.
      </p>
    </>
  );
}
