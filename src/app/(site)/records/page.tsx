import type { Metadata } from "next";

import { RecordsPage } from "@/components/stats/RecordsPage";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/records", {
    title: "Cricket Records: Batting and Bowling",
    description: "Landmark cricket records on TMN Sport, covering batting, bowling, team and tournament performances in Test, ODI, T20I and T20 matches.",
  });
}

export default function CricketRecordsPage(props: PageProps<"/records">) {
  return <RecordsPage searchParams={props.searchParams} />;
}
