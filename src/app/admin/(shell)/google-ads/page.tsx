import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import type { ReactNode } from "react";

import { connectAdsenseAction, disconnectAdsenseAction, saveAdsenseClientAction } from "@/app/admin/actions";
import { DefaultAdSlotForm, SampleAdsForm } from "@/components/admin/AdsenseClientForm";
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
import { number, Problem } from "@/components/admin/ReportParts";
import { canEditSettings } from "@/lib/admin/access";
import { type AdCheck, ownSite, runAdChecks, siteStates } from "@/lib/admin/adChecks";
import { getCurrentAdmin, getGoogleAds } from "@/lib/admin/data";
import type { AdSenseFigures, AdSenseReading, GoogleAdsOverview } from "@/lib/admin/types";
import { pausedPlacements } from "@/lib/ads";
import { getPublicSettings, getSeo } from "@/lib/api/endpoints";
import { cn } from "@/lib/cn";
import { resolveSiteUrl } from "@/lib/seo";
import { firstParam } from "@/lib/url";

export const metadata: Metadata = { title: "Google Ads" };

/** Private, request-time page: allowed to block during navigation. */
export const instant = false;

/** Money in the currency of the AdSense account. */
function money(value: number, currency: string): string {
  return currency ? new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value) : value.toFixed(2);
}

/** "2026-11-30" (or a full date and time) as "30 Nov 2026". */
const day = (date: string): string =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(date));

const periods: { key: keyof AdSenseReading["earnings"]; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "last7Days", label: "Last 7 days" },
  { key: "thisMonth", label: "This month" },
  { key: "last30Days", label: "Last 30 days" },
];

const marks: Record<AdCheck["status"], { sign: string; name: string; className: string }> = {
  pass: { sign: "✓", name: "Passed", className: "bg-[#e6f6ec] text-[#1a7f3d]" },
  fail: { sign: "!", name: "Needs attention", className: "bg-[#fde8e7] text-live" },
  info: { sign: "i", name: "For your information", className: "bg-chip text-muted" },
};

const headCell = "px-3 py-3 font-medium first:pl-5 last:pr-5";
const cell = "px-3 py-3 first:pl-5 last:pr-5";

function Table({ headings, children }: { headings: { label: string; right?: boolean }[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-[13px]">
        <thead className="border-b border-line text-[11px] text-muted uppercase">
          <tr>
            {headings.map((heading) => (
              <th key={heading.label} scope="col" className={cn(headCell, heading.right && "text-right")}>
                {heading.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function Earnings({ google }: { google: AdSenseReading }) {
  const best = Math.max(...google.daily.map((entry) => entry.earnings), 0);
  const figures = (entry: AdSenseFigures | null) =>
    entry
      ? [money(entry.earnings, google.currency), number.format(entry.pageViews), number.format(entry.impressions), number.format(entry.clicks), money(entry.pageRpm, google.currency)]
      : ["—", "—", "—", "—", "—"];

  return (
    <Card className="mt-6">
      <CardHeader
        title="Earnings"
        description={`Google's estimates for account ${google.account.id}${google.account.timeZone ? `, in the ${google.account.timeZone} timezone` : ""}.`}
      />
      <Table
        headings={[
          { label: "Period" },
          { label: "Earnings", right: true },
          { label: "Page views", right: true },
          { label: "Ad impressions", right: true },
          { label: "Clicks", right: true },
          { label: "Per 1,000 views", right: true },
        ]}
      >
        {periods.map((period) => (
          <tr key={period.key} className="border-b border-line last:border-0">
            <th scope="row" className={cn(cell, "font-medium text-ink")}>
              {period.label}
            </th>
            {figures(google.earnings[period.key]).map((value, index) => (
              <td key={index} className={cn(cell, "text-right tabular-nums")}>
                {value}
              </td>
            ))}
          </tr>
        ))}
      </Table>
      {best > 0 && (
        <div className="border-t border-line px-5 py-5">
          <p className="mb-3 text-xs text-muted">Earnings per day, last 30 days. Point at a bar for its figures.</p>
          <div className="flex h-32 items-end gap-px">
            {google.daily.map((entry) => (
              <div
                key={entry.date}
                title={`${day(entry.date)}: ${money(entry.earnings, google.currency)}, ${number.format(entry.clicks)} clicks`}
                className="flex h-full min-w-0 flex-1 items-end"
              >
                <div className="w-full rounded-t-sm bg-brand" style={{ height: `${(entry.earnings / best) * 100}%` }} />
              </div>
            ))}
          </div>
        </div>
      )}
      {google.payments && (
        <p className="border-t border-line px-5 py-3.5 text-xs text-muted">
          Not paid yet: <strong className="text-ink">{google.payments.unpaid ?? "—"}</strong>
          {google.payments.last && (
            <>
              {" "}
              · Last payment: <strong className="text-ink">{google.payments.last.amount}</strong> on {day(google.payments.last.date)}
            </>
          )}
        </p>
      )}
    </Card>
  );
}

function Messages({ google }: { google: AdSenseReading }) {
  const quiet = google.alerts?.length === 0 && google.policyIssues?.length === 0;

  return (
    <Card className="mt-6">
      <CardHeader title="Messages from Google" description="Alerts and policy problems in the AdSense account, and its websites." />
      <ul className="divide-y divide-line text-[13px]">
        {google.alerts?.map((alert, index) => (
          <li key={`alert-${index}`} className="flex gap-3 px-5 py-3">
            <span className={cn("h-fit rounded-full px-2 py-0.5 text-[10.5px] leading-4 font-semibold", alert.severity === "INFO" ? "bg-chip text-muted" : "bg-[#fde8e7] text-live")}>
              {alert.severity === "SEVERE" ? "Urgent" : alert.severity === "WARNING" ? "Warning" : "Notice"}
            </span>
            <span className="text-ink">{alert.message}</span>
          </li>
        ))}
        {google.policyIssues?.map((issue, index) => (
          <li key={`policy-${index}`} className="px-5 py-3">
            <p className="font-medium text-live">Policy problem{issue.where ? ` on ${issue.where}` : ""}</p>
            <p className="mt-0.5 text-xs text-muted">
              {[issue.action.replaceAll("_", " ").toLowerCase(), ...issue.topics.map((topic) => topic.replaceAll("_", " ").toLowerCase())]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </li>
        ))}
        {quiet && <li className="px-5 py-3 text-muted">No alerts and no policy problems.</li>}
        {google.sites?.map((entry) => (
          <li key={entry.domain} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
            <span className="text-ink">{entry.domain}</span>
            <span className="text-xs text-muted">
              {siteStates[entry.state] ?? entry.state} · Auto ads {entry.autoAds ? "on" : "off"}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

interface PlacesProps {
  overview: GoogleAdsOverview;
  publisher: boolean;
  defaultSlot: string;
  samples: boolean;
  autoAds: boolean | undefined;
}

/** Whether a place is kept free of Google and sample ads for now; an image banner still shows there. */
const isPaused = (place: GoogleAdsOverview["website"]["placements"][number]) =>
  place.ad?.type !== "image" && pausedPlacements.some((key) => key === place.key);

function Places({ overview, publisher, defaultSlot, samples, autoAds }: PlacesProps) {
  const google = publisher && defaultSlot !== "";
  const empty = samples
    ? google
      ? "Sample ad until Google sends one"
      : "Sample ad"
    : google
      ? `Google ad (unit ${defaultSlot})`
      : "Nothing";

  return (
    <Card className="mt-6">
      <CardHeader
        title="Ad places"
        description={`What runs in each place now, with the website's own counts of the last ${overview.website.days} days.`}
        action={
          <Link href="/admin/advertisements/performance" className="shrink-0 text-xs font-medium text-ink underline">
            Ad performance
          </Link>
        }
      />
      <Table
        headings={[
          { label: "Place" },
          { label: "Size" },
          { label: "Showing now" },
          { label: "Views", right: true },
          { label: "Clicks", right: true },
          { label: "Manage", right: true },
        ]}
      >
        {overview.website.placements.map((place) => (
          <tr key={place.key} className="border-b border-line last:border-0">
            <td className={cn(cell, "text-ink")}>{place.label}</td>
            <td className={cn(cell, "whitespace-nowrap text-muted")}>{place.size}</td>
            <td className={cn(cell, !isPaused(place) && (place.ad || google || samples) ? "text-ink" : "text-muted")}>
              {isPaused(place)
                ? "Paused for the AdSense review"
                : place.ad
                  ? place.ad.type === "adsense"
                    ? `AdSense unit ${place.ad.slot}${publisher ? "" : " (needs the publisher ID)"}`
                    : `Banner: ${place.ad.name}`
                  : empty}
            </td>
            <td className={cn(cell, "text-right tabular-nums")}>{number.format(place.views)}</td>
            {/* Clicks on AdSense units happen inside Google's frame: only AdSense counts them. */}
            <td className={cn(cell, "text-right tabular-nums")}>{place.ad?.type === "adsense" ? "—" : number.format(place.clicks)}</td>
            <td className={cn(cell, "text-right")}>
              <Link href={place.ad ? `/admin/advertisements/${place.ad.id}` : "/admin/advertisements/new"} className="font-medium whitespace-nowrap text-ink underline">
                {place.ad ? "Open" : "Add ad"}
              </Link>
            </td>
          </tr>
        ))}
      </Table>
      {autoAds && <p className="border-t border-line px-5 py-3.5 text-xs text-muted">Auto ads is also on: Google may add ads in other spots of its own choosing.</p>}
    </Card>
  );
}

function Connection({ overview, site, publisher, canEdit }: { overview: GoogleAdsOverview; site: string; publisher: string; canEdit: boolean }) {
  const { connection: link } = overview;
  const connectButton = (
    <form action={connectAdsenseAction}>
      <button type="submit" className={primaryButtonClass()}>
        {link.connected ? "Connect again" : "Connect Google AdSense"}
      </button>
    </form>
  );

  return (
    <Card className="mt-6">
      <CardHeader
        title="Connection to Google AdSense"
        description={
          link.connected
            ? `Connected${link.connectedAt ? ` since ${day(link.connectedAt)}` : ""}. The dashboard can only read from AdSense.`
            : "Needed once, to show Google's approval, earnings and alerts here. Ads on the website do not depend on it."
        }
      />
      <div className="flex flex-col gap-5 p-5">
        {!canEdit ? (
          <p className="text-[13px] text-muted">Someone whose role may change the website settings can set this up.</p>
        ) : (
          <>
            {!link.connected && (
              <ol className="list-decimal space-y-1.5 pl-5 text-[13px] leading-5 text-ink">
                <li>
                  In{" "}
                  <a href="https://console.cloud.google.com/apis/library/adsense.googleapis.com" target="_blank" rel="noopener noreferrer" className="underline">
                    Google Cloud
                  </a>
                  , make a project and enable the <strong>AdSense Management API</strong>.
                </li>
                <li>
                  Set up the consent screen as <strong>External</strong> and publish the app (&quot;In production&quot;). While it is in testing,
                  Google ends the sign-in after 7 days.
                </li>
                <li>
                  Create an <strong>OAuth client ID</strong> of type <strong>Web application</strong> with this authorised redirect URI:
                  <code className="mt-1 block w-fit max-w-full rounded bg-surface px-2 py-1 text-xs break-all select-all">{`${site}/admin/google-ads/callback`}</code>
                </li>
                <li>
                  Paste the client ID and secret below, save, and press Connect with the Google account that can open the AdSense account
                  {publisher ? ` ${publisher}` : ""}. Google may warn that the app is not verified, as it is your own app.
                </li>
              </ol>
            )}
            {link.connected ? (
              <>
                <div className="flex flex-wrap gap-2.5">
                  {connectButton}
                  <form action={disconnectAdsenseAction}>
                    <button type="submit" className={secondaryButtonClass()}>
                      Disconnect
                    </button>
                  </form>
                </div>
                <details className="text-[13px]">
                  <summary className="cursor-pointer font-medium text-ink">Change the Google client</summary>
                  <div className="pt-4">
                    <GoogleClientForm save={saveAdsenseClientAction} clientId={link.clientId} hasClientSecret={link.hasClientSecret} />
                  </div>
                </details>
              </>
            ) : (
              <>
                <GoogleClientForm save={saveAdsenseClientAction} clientId={link.clientId} hasClientSecret={link.hasClientSecret} />
                {link.clientId && link.hasClientSecret && connectButton}
              </>
            )}
          </>
        )}
      </div>
    </Card>
  );
}

export default async function GoogleAdsPage(props: PageProps<"/admin/google-ads">) {
  await connection();

  const params = await props.searchParams;
  const [overview, settings, seo, user] = await Promise.all([
    getGoogleAds(firstParam(params.refresh) === "1"),
    getPublicSettings(),
    getSeo(),
    getCurrentAdmin(),
  ]);
  const site = resolveSiteUrl(seo);
  const checks = await runAdChecks(site, settings, seo, overview);
  const { google, website } = overview;
  const entry = ownSite(overview, site);
  const judged = checks.filter((check) => check.status !== "info");
  const failing = judged.filter((check) => check.status === "fail").length;
  const today = google?.earnings.today;
  const month = google?.earnings.thisMonth;
  const canEdit = canEditSettings(user);
  const error = firstParam(params.error);

  const tiles = [
    {
      label: "Google approval",
      value: entry ? (siteStates[entry.state] ?? entry.state) : google ? "Not added" : "Not connected",
      hint: google ? "From your AdSense account" : "Connect AdSense below to see it here",
    },
    {
      label: "Earnings today",
      value: google && today ? money(today.earnings, google.currency) : "—",
      hint: google && month ? `${money(month.earnings, google.currency)} this month` : "Shown once AdSense is connected",
    },
    {
      label: "Visitors",
      value: number.format(website.traffic.visitors),
      hint: `${number.format(website.traffic.views)} page views in ${website.days} days`,
    },
    {
      label: "Setup checks",
      value: `${judged.length - failing} of ${judged.length}`,
      hint: failing > 0 ? `${failing} need attention` : "All passed",
    },
  ];

  return (
    <>
      <PageHeader
        title="Google Ads"
        description="Approval, earnings, setup and every ad place in one view."
        actions={
          <>
            {/* A plain form: a full load asks Google again even when the address already says "refresh". */}
            <form action="/admin/google-ads">
              <input type="hidden" name="refresh" value="1" />
              <button type="submit" className={secondaryButtonClass()}>
                Refresh
              </button>
            </form>
            <SecondaryLink href="https://adsense.google.com" target="_blank" rel="noopener noreferrer">
              Open AdSense
            </SecondaryLink>
          </>
        }
      />

      {firstParam(params.connected) && <Flash>Google AdSense is connected.</Flash>}
      {firstParam(params.disconnected) && <Flash>Google AdSense is disconnected.</Flash>}
      {error && <Problem>{error.slice(0, 300)}</Problem>}
      {overview.googleError && <Problem>{overview.googleError}</Problem>}
      {google && google.problems.length > 0 && <Problem>Some figures are missing. {google.problems.join(" ")}</Problem>}

      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((tile) => (
          <Card key={tile.label} className="px-5 py-4">
            <dt className="text-[11px] leading-4 text-charade">{tile.label}</dt>
            <dd className="mt-2 text-xl leading-7 font-medium text-ink">{tile.value}</dd>
            <dd className="mt-1 text-[11px] leading-4 text-muted">{tile.hint}</dd>
          </Card>
        ))}
      </dl>

      <Card className="mt-6">
        <CardHeader title="Ready for Google ads" description="Checked just now on the live website." />
        <ul className="divide-y divide-line">
          {checks.map((check) => (
            <li key={check.label} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3">
              <span aria-hidden="true" className={cn("flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold", marks[check.status].className)}>
                {marks[check.status].sign}
              </span>
              <div className="min-w-0 flex-1 basis-60">
                <p className="text-[13px] leading-5 font-medium text-ink">
                  {check.label}
                  <span className="sr-only">: {marks[check.status].name}</span>
                </p>
                <p className="text-xs leading-[18px] break-words text-muted">{check.detail}</p>
              </div>
              {check.fix && (
                <Link href={check.fix.href} className="text-xs font-medium whitespace-nowrap text-ink underline">
                  {check.fix.label}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </Card>

      {google && <Earnings google={google} />}
      {google && <Messages google={google} />}

      <Card className="mt-6">
        <CardHeader
          title="Google ads in empty places"
          description="Every ad place without an advertisement of yours asks Google for an ad with this ad unit."
        />
        <div className="p-5">
          {canEdit ? (
            <DefaultAdSlotForm slot={settings.adsenseDefaultSlot} units={google?.adUnits ?? []} />
          ) : (
            <p className="text-[13px] text-muted">
              {settings.adsenseDefaultSlot ? `Ad unit ${settings.adsenseDefaultSlot} is in use.` : "No ad unit is saved."} Someone whose role
              may change the website settings can change this.
            </p>
          )}
        </div>
      </Card>

      <Card className="mt-6">
        <CardHeader
          title="Sample ads"
          description="Dummy advertisements that show where ads will appear. Switch them off before asking AdSense to review the website."
        />
        <div className="p-5">
          {canEdit ? (
            <SampleAdsForm show={settings.showSampleAds} />
          ) : (
            <p className="text-[13px] text-muted">
              Sample ads are {settings.showSampleAds ? "on" : "off"}. Someone whose role may change the website settings can change this.
            </p>
          )}
        </div>
      </Card>

      <Places
        overview={overview}
        publisher={settings.adsenseClientId !== ""}
        defaultSlot={settings.adsenseDefaultSlot}
        samples={settings.showSampleAds}
        autoAds={entry?.autoAds}
      />

      {google?.adUnits && google.adUnits.length > 0 && (
        <Card className="mt-6">
          <CardHeader title="Ad units in AdSense" description="To place one yourself, add an advertisement of type AdSense and enter its ID as the slot." />
          <Table headings={[{ label: "Name" }, { label: "Ad unit ID" }, { label: "State", right: true }]}>
            {google.adUnits.map((unit) => (
              <tr key={unit.id} className="border-b border-line last:border-0">
                <td className={cn(cell, "text-ink")}>{unit.name}</td>
                <td className={cn(cell, "tabular-nums select-all")}>{unit.id}</td>
                <td className={cn(cell, "text-right text-muted")}>{unit.active ? "Active" : "Archived"}</td>
              </tr>
            ))}
          </Table>
        </Card>
      )}

      <Connection overview={overview} site={site} publisher={settings.adsenseClientId} canEdit={canEdit} />

      {google && <p className="mt-4 text-xs leading-[18px] text-muted">Google&apos;s figures are read at most every 15 minutes; Refresh reads them now.</p>}
    </>
  );
}
