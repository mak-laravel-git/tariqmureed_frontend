import type { Metadata } from "next";

import { MatchdayPage } from "@/components/matches/MatchdayPage";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/live-scores", {
    title: "Live Cricket Scores and Scorecards",
    description: "Follow live cricket scores on TMN Sport with ball-by-ball updates, full scorecards and match status from international and domestic games.",
  });
}

export default function LiveScoresPage(props: PageProps<"/live-scores">) {
  return (
    <MatchdayPage
      title="Live Scores"
      description="Follow matches live with current scores, key moments and verified status updates."
      basePath="/live-scores"
      defaultView="live"
      searchParams={props.searchParams}
      matchCards
      tabs={[
        { key: "live", label: "Live" },
        { key: "upcoming", label: "Upcoming" },
        { key: "result", label: "Completed" },
      ]}
    />
  );
}
