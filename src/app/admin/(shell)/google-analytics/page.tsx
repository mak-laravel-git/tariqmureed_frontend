import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { connectAnalyticsAction, disconnectAnalyticsAction, saveAnalyticsClientAction } from "@/app/admin/actions";
import {
  Card,
  CardHeader,
  Flash,
  PageHeader,
  primaryButtonClass,
  secondaryButtonClass,
  SecondaryLink,
} from "@/components/admin/AdminUi";
import { GoogleClientForm } from "@/components/admin/GoogleClientForm";
import { comparison, DataTable, DayBars, number, Problem, Shares, shortDate, Tiles } from "@/components/admin/ReportParts";
import { canEditSettings } from "@/lib/admin/access";
import { getCurrentAdmin, getGoogleAnalytics } from "@/lib/admin/data";
import type { AnalyticsReading, AnalyticsVisits, GoogleAnalyticsOverview } from "@/lib/admin/types";
import { getSeo } from "@/lib/api/endpoints";
import { cn } from "@/lib/cn";
import { resolveSiteUrl } from "@/lib/seo";
import { firstParam } from "@/lib/url";

export const metadata: Metadata = { title: "Google Analytics" };

/** Private, request-time page: allowed to block during navigation. */
export const instant = false;

const RANGES = [
  { days: 1, label: "Today" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
  { days: 365, label: "12 months" },
];

/** Google's names for what visitors do, in plain words. Others show as Google names them. */
const eventNames: Record<string, string> = {
  page_view: "Opened a page",
  session_start: "Started a visit",
  first_visit: "Came for the first time",
  user_engagement: "Spent time on the website",
  scroll: "Read to the bottom of a page",
  click: "Followed a link to another website",
  file_download: "Downloaded a file",
  form_start: "Started filling in a form",
  form_submit: "Sent a form",
  video_start: "Started a video",
  video_progress: "Watched part of a video",
  video_complete: "Watched a video to the end",
};

const percent = (share: number): string => `${Math.round(share * 100)}%`;

/** 65 as "1m 5s". */
const duration = (seconds: number): string => (seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`);

const capitalised = (name: string): string => name.charAt(0).toUpperCase() + name.slice(1);

/** A page of this website, opened in a new tab. */
function PageName({ path, title }: { path: string; title?: string | null }) {
  if (!path.startsWith("/")) {
    return path;
  }

  return (
    <>
      <a href={path} target="_blank" rel="noopener noreferrer" className="font-medium break-all text-ink hover:underline">
        {title ?? path}
      </a>
      {title && <span className="block text-[11px] break-all text-muted">{path}</span>}
    </>
  );
}

function VisitTable({ label, rows }: { label: string; rows: AnalyticsVisits[] }) {
  return (
    <DataTable
      columns={[{ label }, { label: "Visits", right: true }, { label: "Visitors", right: true }]}
      rows={rows.map((row) => ({ key: row.name, cells: [row.name, number.format(row.visits), number.format(row.visitors)] }))}
    />
  );
}

function RightNow({ realtime }: { realtime: NonNullable<GoogleAnalyticsOverview["realtime"]> }) {
  const table = (label: string, rows: { name: string; count: number }[]) => (
    <DataTable
      columns={[{ label }, { label: "Visitors", right: true }]}
      rows={rows.map((row) => ({ key: row.name, cells: [row.name, number.format(row.count)] }))}
      empty="Nobody in the last 30 minutes."
    />
  );

  return (
    <Card className="mt-6">
      <CardHeader
        title="Right now"
        description={`${number.format(realtime.visitors)} ${realtime.visitors === 1 ? "visitor" : "visitors"} in the last 30 minutes. Someone who opened several pages is counted on each of them. Press Refresh for the newest figures.`}
      />
      <div className="grid divide-y divide-line lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        {table("Page being read", realtime.pages)}
        {table("Country", realtime.countries)}
      </div>
    </Card>
  );
}

function Report({ report, realtime, days }: { report: AnalyticsReading; realtime: GoogleAnalyticsOverview["realtime"]; days: number }) {
  const { totals, previous } = report;
  const perVisit = totals.visits > 0 ? (totals.views / totals.visits).toFixed(1) : "—";
  /** The earlier figure, left out when the period before had no visits to take it from. */
  const before = (figure: string): string => (previous.visits > 0 ? ` Before: ${figure}` : "");

  /** Google adds up a day's figures hours after the visits, so an empty "Today" usually means "not yet". */
  const pending = days === 1 && totals.visits === 0;
  const figures = [
    { label: "Visitors", value: number.format(totals.visitors), hint: comparison(totals.visitors, previous.visitors) },
    { label: "New visitors", value: number.format(totals.newVisitors), hint: comparison(totals.newVisitors, previous.newVisitors) },
    { label: "Visits", value: number.format(totals.visits), hint: comparison(totals.visits, previous.visits) },
    { label: "Page views", value: number.format(totals.views), hint: comparison(totals.views, previous.views) },
    { label: "Pages per visit", value: perVisit, hint: "Page views divided by visits" },
    {
      label: "Engagement rate",
      value: percent(totals.engagementRate),
      hint: `Visits over 10 seconds or with 2+ pages.${before(percent(previous.engagementRate))}`,
    },
    {
      label: "Time per visitor",
      value: duration(totals.engagementSeconds),
      hint: `With the website in front.${before(duration(previous.engagementSeconds))}`,
    },
  ];
  const now = {
    label: "On the website now",
    value: realtime ? number.format(realtime.visitors) : "—",
    hint: "Live: seen in the last 30 minutes",
  };

  return (
    <>
      {pending && (
        <p className="mb-4 rounded-md border border-line bg-white px-4 py-2.5 text-xs leading-[18px] text-muted">
          Google has not added up today&apos;s figures yet, which usually takes some hours. &quot;On the website now&quot; and &quot;Right
          now&quot; are live. For finished figures choose 7 days or more.
        </p>
      )}

      <Tiles tiles={[...(pending ? figures.map(({ label }) => ({ label, value: "—", hint: "Not ready yet" })) : figures), now]} />

      {realtime && <RightNow realtime={realtime} />}

      {days > 1 && (
        <Card className="mt-6">
          <CardHeader title="Day by day" description="Point at a bar for its figures." />
          {totals.views > 0 || totals.visitors > 0 ? (
            <>
              <DayBars days={report.daily} />
              <details className="border-t border-line">
                <summary className="cursor-pointer px-5 py-3.5 text-xs font-medium text-ink">Show the figures of every day</summary>
                <div className="max-h-80 overflow-y-auto border-t border-line">
                  <DataTable
                    columns={[{ label: "Day" }, { label: "Visitors", right: true }, { label: "Visits", right: true }, { label: "Page views", right: true }]}
                    rows={[...report.daily].reverse().map((day) => ({
                      key: day.date,
                      cells: [`${shortDate(day.date)} ${day.date.slice(0, 4)}`, number.format(day.visitors), number.format(day.visits), number.format(day.views)],
                    }))}
                  />
                </div>
              </details>
            </>
          ) : (
            <p className="px-5 py-10 text-center text-sm text-muted">Google Analytics has no visits for this period.</p>
          )}
        </Card>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Where visits came from" description="Search, social media, links and direct visits." />
          <VisitTable label="Channel" rows={report.channels} />
        </Card>
        <Card>
          <CardHeader title="Sources" description="The website or campaign, and how it sent the visit." />
          <VisitTable label="Source / medium" rows={report.sources} />
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Most read pages" />
        <DataTable
          columns={[{ label: "Page" }, { label: "Views", right: true }, { label: "Visitors", right: true }, { label: "Time per visitor", right: true }]}
          rows={report.pages.map((page) => ({
            key: page.path,
            cells: [<PageName key="page" path={page.path} title={page.title} />, number.format(page.views), number.format(page.visitors), duration(page.seconds)],
          }))}
        />
      </Card>

      <Card className="mt-6">
        <CardHeader title="Entry pages" description="The first page of a visit." />
        {report.landingPages ? (
          <DataTable
            columns={[{ label: "Page" }, { label: "Visits", right: true }, { label: "Engagement rate", right: true }]}
            rows={report.landingPages.map((page) => ({
              key: page.path,
              cells: [<PageName key="page" path={page.path} title={page.title} />, number.format(page.visits), percent(page.engagementRate)],
            }))}
          />
        ) : (
          <p className="px-5 py-8 text-center text-sm text-muted">Google did not answer this part.</p>
        )}
      </Card>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Shares title="Countries" description="By visitors" groups={report.countries} />
        <Shares title="Cities" description="By visitors" groups={report.cities} />
        <Shares title="Devices" description="By visitors" groups={report.devices?.map((group) => ({ ...group, name: capitalised(group.name) })) ?? null} />
        <Shares title="Browsers" description="By visitors" groups={report.browsers} />
        <Shares title="Operating systems" description="By visitors" groups={report.systems} />
      </div>

      <Card className="mt-6">
        <CardHeader title="What visitors did" description="The events Google Analytics counted." />
        {report.events ? (
          <DataTable
            columns={[{ label: "Action" }, { label: "Times", right: true }, { label: "Visitors", right: true }]}
            rows={report.events.map((event) => ({
              key: event.name,
              cells: [eventNames[event.name] ?? event.name, number.format(event.count), number.format(event.visitors)],
            }))}
          />
        ) : (
          <p className="px-5 py-8 text-center text-sm text-muted">Google did not answer this part.</p>
        )}
      </Card>
    </>
  );
}

function Connection({ overview, site, canEdit }: { overview: GoogleAnalyticsOverview; site: string; canEdit: boolean }) {
  const { connection: link, measurementId } = overview;
  const ready = link.clientId !== "" && link.hasClientSecret && link.propertyId !== "";
  const form = (
    <GoogleClientForm save={saveAnalyticsClientAction} clientId={link.clientId} hasClientSecret={link.hasClientSecret} propertyId={link.propertyId} />
  );
  const connectButton = (
    <form action={connectAnalyticsAction}>
      <button type="submit" className={primaryButtonClass()}>
        {link.connected ? "Connect again" : "Connect Google Analytics"}
      </button>
    </form>
  );

  return (
    <Card className="mt-6">
      <CardHeader
        title="Connection to Google Analytics"
        description={
          link.connected
            ? `Connected${link.connectedAt ? ` since ${shortDate(link.connectedAt.slice(0, 10))}` : ""} to property ${link.propertyId}. The dashboard can only read from Analytics.`
            : "Needed once, to show your Google Analytics figures here. Counting on the website does not depend on it."
        }
      />
      <div className="flex flex-col gap-5 p-5">
        {!canEdit ? (
          <p className="text-[13px] text-muted">Someone whose role may change the website settings can set this up.</p>
        ) : link.connected ? (
          <>
            <div className="flex flex-wrap gap-2.5">
              {connectButton}
              <form action={disconnectAnalyticsAction}>
                <button type="submit" className={secondaryButtonClass()}>
                  Disconnect
                </button>
              </form>
            </div>
            <details className="text-[13px]">
              <summary className="cursor-pointer font-medium text-ink">Change the Google client or property</summary>
              <div className="pt-4">{form}</div>
            </details>
          </>
        ) : (
          <>
            <ol className="list-decimal space-y-1.5 pl-5 text-[13px] leading-5 text-ink">
              <li>
                In{" "}
                <a href="https://console.cloud.google.com/apis/library/analyticsdata.googleapis.com" target="_blank" rel="noopener noreferrer" className="underline">
                  Google Cloud
                </a>
                , make a project (the one used for Google Ads works too) and enable the <strong>Google Analytics Data API</strong>.
              </li>
              <li>
                Set up the consent screen as <strong>External</strong> and publish the app (&quot;In production&quot;). While it is in testing,
                Google ends the sign-in after 7 days.
              </li>
              <li>
                Create an <strong>OAuth client ID</strong> of type <strong>Web application</strong> with this authorised redirect URI:
                <code className="mt-1 block w-fit max-w-full rounded bg-surface px-2 py-1 text-xs break-all select-all">{`${site}/admin/google-analytics/callback`}</code>
              </li>
              <li>
                Copy the <strong>property ID</strong> from Google Analytics, under Admin, Property details.
                {measurementId && ` It is the property whose web stream has the ID ${measurementId}.`}
              </li>
              <li>
                Paste the three values below, save, and press Connect with a Google account that can open that property. Google may warn that the
                app is not verified, as it is your own app.
              </li>
            </ol>
            {form}
            {ready && connectButton}
          </>
        )}
      </div>
    </Card>
  );
}

export default async function GoogleAnalyticsPage(props: PageProps<"/admin/google-analytics">) {
  await connection();

  const params = await props.searchParams;
  const requested = Number(firstParam(params.days));
  const days = RANGES.some((range) => range.days === requested) ? requested : 30;
  const [overview, seo, user] = await Promise.all([
    getGoogleAnalytics(days, firstParam(params.refresh) === "1"),
    getSeo(),
    getCurrentAdmin(),
  ]);
  const { report, realtime, connection: link } = overview;
  const error = firstParam(params.error);

  return (
    <>
      <PageHeader
        title="Google Analytics"
        description="Visitors, where they come from and what they read, as Google Analytics counts them."
        actions={
          <>
            {report && (
              <>
                <nav aria-label="Period" className="flex flex-wrap gap-1 rounded-md border border-line bg-white p-1">
                  {RANGES.map((range) => (
                    <Link
                      key={range.days}
                      href={`/admin/google-analytics?days=${range.days}`}
                      aria-current={range.days === days ? "page" : undefined}
                      className={cn("rounded px-3 py-1.5 text-xs font-medium", range.days === days ? "bg-[#fff6d6] text-ink" : "text-muted hover:text-ink")}
                    >
                      {range.label}
                    </Link>
                  ))}
                </nav>
                {/* A plain form: a full load asks Google again even when the address already says "refresh". */}
                <form action="/admin/google-analytics">
                  <input type="hidden" name="days" value={days} />
                  <input type="hidden" name="refresh" value="1" />
                  <button type="submit" className={secondaryButtonClass()}>
                    Refresh
                  </button>
                </form>
              </>
            )}
            <SecondaryLink
              href={link.propertyId ? `https://analytics.google.com/analytics/web/#/p${link.propertyId}/reports/intelligenthome` : "https://analytics.google.com"}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open Google Analytics
            </SecondaryLink>
          </>
        }
      />

      {firstParam(params.connected) && <Flash>Google Analytics is connected.</Flash>}
      {firstParam(params.disconnected) && <Flash>Google Analytics is disconnected.</Flash>}
      {error && <Problem>{error.slice(0, 300)}</Problem>}
      {overview.error && <Problem>{overview.error}</Problem>}
      {report && report.problems.length > 0 && <Problem>Some figures are missing. {report.problems.join(" ")}</Problem>}

      {report && <Report report={report} realtime={realtime} days={days} />}

      <Connection overview={overview} site={resolveSiteUrl(seo)} canEdit={canEditSettings(user)} />

      <p className="mt-4 text-xs leading-[18px] text-muted">
        {report &&
          `Dates are in the property's time zone (${report.timeZone}). Figures are read at most every 10 minutes, and Google can take up to 48 hours to settle a day. `}
        The <Link href="/admin/analytics" className="text-ink underline">Analytics</Link> page counts visits on its own, without cookies, so the two
        differ. Search words and positions are in{" "}
        <a href="https://search.google.com/search-console" target="_blank" rel="noopener noreferrer" className="text-ink underline">
          Google Search Console
        </a>
        .
      </p>
    </>
  );
}
