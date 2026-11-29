import { DirectoryCard } from "@/components/directory/DirectoryCard";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getSeriesDirectory } from "@/lib/api/endpoints";

/** Two full rows of the three-column grid. */
const SHOWN = 6;

/** The first series of the Series page, in the order arranged there: those in progress, then the next ones. */
export async function TournamentSpotlight() {
  const directory = await getSeriesDirectory();
  const series = directory.items.filter((entry) => entry.group !== "completed").slice(0, SHOWN);

  return (
    <Section tone="surface" aria-labelledby="tournament-spotlight-title">
      <div className="flex flex-col gap-5">
        <SectionHeading
          id="tournament-spotlight-title"
          title="Tournament Spotlight"
          description="Competitions currently in progress and coming up."
          action={{ href: "/series", label: "View all" }}
        />

        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {series.map((entry) => (
            <li key={entry.slug}>
              <DirectoryCard entry={entry} basePath="/series" />
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
