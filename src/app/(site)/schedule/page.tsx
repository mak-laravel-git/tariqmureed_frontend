import type { Metadata } from "next";

import { MatchdayPage } from "@/components/matches/MatchdayPage";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/schedule", {
    title: "Cricket Match Schedule and Fixtures",
    description: "Upcoming cricket fixtures with start times, venues and tournaments, so you can plan which international and domestic matches to follow.",
  });
}

export default function SchedulePage(props: PageProps<"/schedule">) {
  return (
    <MatchdayPage
      title="Match Schedule"
      description="Plan your week with upcoming fixtures, start times and venue information."
      basePath="/schedule"
      defaultView="today"
      searchParams={props.searchParams}
      teamFilter
      matchCards
      tabs={[
        { key: "yesterday", label: "Yesterday" },
        { key: "today", label: "Today" },
        { key: "tomorrow", label: "Tomorrow" },
        { key: "week", label: "This week" },
        { key: "month", label: "This month" },
        { key: "year", label: "This year" },
      ]}
    />
  );
}
