import { AdSlot } from "@/components/ui/AdSlot";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getBattingLeaders, getMostRead } from "@/lib/api/endpoints";
import { cn } from "@/lib/cn";

import { LeadersTable } from "./LeadersTable";
import { AsideHeading, HeadlineItem } from "./LatestNews";

export async function StatsSection() {
  const [leaders, mostRead] = await Promise.all([getBattingLeaders(), getMostRead()]);
  // When the leaders table is present it sets the row height; Most Read must scroll inside
  // that height or the long article list leaves empty space under the table.
  const lockAsideToLeaders = leaders.rows.length > 0;

  return (
    <Section aria-labelledby="stats-title">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,904fr)_minmax(0,320fr)] lg:items-stretch lg:gap-8">
        <div className="flex min-w-0 flex-col gap-5">
          <SectionHeading
            id="stats-title"
            title="Number Crunching"
            description="Leading run-scorers across the current season."
            action={{ href: "/stats", label: "View all" }}
          />

          {lockAsideToLeaders ? (
            <LeadersTable leaders={leaders} />
          ) : (
            <p className="rounded-lg border border-line bg-white px-4 py-10 text-center text-sm text-muted">
              Season statistics are not available right now.
            </p>
          )}
        </div>

        <aside
          aria-label="Most read"
          className={cn(
            "flex min-w-0 flex-col gap-4",
            lockAsideToLeaders && "lg:h-0 lg:min-h-full lg:overflow-hidden",
          )}
        >
          <AsideHeading>Most Read</AsideHeading>
          <div
            className={cn(
              "mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-1",
              lockAsideToLeaders &&
                "min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-gutter:stable]",
            )}
          >
            {mostRead.map((article) => (
              <HeadlineItem key={article.id} article={article} titleSize="lg" />
            ))}
          </div>

          <AdSlot placement="home-stats" className="shrink-0" />
        </aside>
      </div>
    </Section>
  );
}
