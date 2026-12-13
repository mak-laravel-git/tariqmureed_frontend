import { SeriesStripSlider } from "@/components/layout/SeriesStripSlider";
import { siteWidth } from "@/components/ui/Container";
import { getFeaturedSeries } from "@/lib/api/endpoints";
import { cn } from "@/lib/cn";

/** Quick links to the featured competitions, shown beneath the main navigation. */
export async function SeriesStrip() {
  const series = await getFeaturedSeries();

  return (
    <div className="w-full min-w-0 border-t border-line bg-surface/70">
      <div className={cn(siteWidth, "flex min-w-0 items-center gap-2 py-2")}>
        <span className="shrink-0 pr-1 text-[10.5px] leading-[15.75px] font-bold tracking-[1.89px] whitespace-nowrap text-muted uppercase">
          Series
        </span>
        <SeriesStripSlider series={series} />
      </div>
    </div>
  );
}

export function SeriesStripFallback() {
  return <div aria-hidden="true" className="h-[46px] w-full min-w-0 border-t border-line bg-surface/70" />;
}
