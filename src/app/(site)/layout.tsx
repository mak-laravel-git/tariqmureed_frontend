import type { ReactNode } from "react";
import { Suspense } from "react";

import { PageViewTracker } from "@/components/analytics/PageViewTracker";
import { SiteTracking } from "@/components/consent/SiteTracking";
import { AlertTicker, AlertTickerFallback } from "@/components/layout/AlertTicker";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SeriesStrip, SeriesStripFallback } from "@/components/layout/SeriesStrip";
import { TopBar } from "@/components/layout/TopBar";
import { TimezoneSync } from "@/components/matches/TimezoneSync";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <TopBar />
      <Header />
      <Suspense fallback={<SeriesStripFallback />}>
        <SeriesStrip />
      </Suspense>
      <Suspense fallback={<AlertTickerFallback />}>
        <AlertTicker />
      </Suspense>
      <main className="flex-1">{children}</main>
      <Footer />
      {/* Keeps the visitor's time zone in a cookie, so pages that arrange matches by day are built for it. */}
      <TimezoneSync />
      <Suspense fallback={null}>
        <SiteTracking />
      </Suspense>
      <Suspense fallback={null}>
        <PageViewTracker />
      </Suspense>
    </>
  );
}
