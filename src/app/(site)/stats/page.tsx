import type { Metadata } from "next";

import { StatsPage } from "@/components/stats/StatsPage";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/stats", {
    title: "Cricket Statistics and Leaderboards",
    description: "Cricket batting and bowling statistics on TMN Sport: leaderboards by player, team and tournament in Test, ODI, T20I and T20 cricket.",
  });
}

export default function StatisticsPage(props: PageProps<"/stats">) {
  return <StatsPage searchParams={props.searchParams} />;
}
