import type { Metadata } from "next";

import { DirectoryPage } from "@/components/directory/DirectoryPage";
import { getAllCompetitions } from "@/lib/api/endpoints";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/series", {
    title: "Cricket Series and Tournaments",
    description:
      "Browse every cricket competition on TMN Sport by type: international cricket, franchise T20 leagues, domestic cricket, women's cricket and ICC tournaments, each with fixtures, results and points tables.",
  });
}

export default function SeriesPage(props: PageProps<"/series">) {
  return (
    <DirectoryPage
      title="Series & Tournaments"
      description="Every competition we cover, grouped by type. Pick a group or search by name."
      searchLabel="Search competitions"
      basePath="/series"
      load={getAllCompetitions}
      searchParams={props.searchParams}
    />
  );
}
