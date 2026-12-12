import { AdSlot } from "@/components/ui/AdSlot";
import { CardCarousel } from "@/components/ui/CardCarousel";
import { MatchCard } from "@/components/ui/MatchCard";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getMatches } from "@/lib/api/endpoints";

/** Upcoming matches in the slider; those beyond one row are reached by sliding, as in the Live Match Center. */
const UPCOMING_LIMIT = 12;

export async function ComingUpNext() {
  const matches = await getMatches("upcoming", UPCOMING_LIMIT);

  return (
    <Section aria-labelledby="coming-up-title">
      <div className="flex flex-col gap-5">
        <SectionHeading
          id="coming-up-title"
          title="Coming Up Next"
          description="The next start times."
          action={{ href: "/schedule", label: "View all" }}
        />

        {matches.length > 0 && (
          <CardCarousel label="Upcoming matches">
            {matches.map((match) => (
              <MatchCard key={match.id} match={match} fill />
            ))}
          </CardCarousel>
        )}

        <AdSlot placement="home-bottom" className="mt-1 max-w-[1260px]" />
      </div>
    </Section>
  );
}
