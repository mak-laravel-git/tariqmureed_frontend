import type { Metadata } from "next";

import { DirectoryPage } from "@/components/directory/DirectoryPage";
import { getTeamsDirectory } from "@/lib/api/endpoints";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/teams", {
    title: "Cricket Teams, Squads and Fixtures",
    description: "Browse national cricket teams and domestic clubs on TMN Sport, with their squads, featured players, upcoming fixtures and match results.",
  });
}

export default function TeamsPage(props: PageProps<"/teams">) {
  return (
    <DirectoryPage
      title="Teams"
      description="National sides, domestic clubs, squads, fixtures and results."
      basePath="/teams"
      load={getTeamsDirectory}
      searchParams={props.searchParams}
    />
  );
}
