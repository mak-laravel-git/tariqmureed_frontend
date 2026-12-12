import { PlayerPanel } from "@/components/players/PlayerPanel";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Tag } from "@/components/ui/Tag";
import { getTrendingPlayers } from "@/lib/api/endpoints";
import type { TrendingPlayer } from "@/lib/api/types";
import { CountryName } from "@/components/ui/CountryName";

function PlayerCard({ player }: { player: TrendingPlayer }) {
  const stats = [
    { label: "Matches", value: String(player.matches) },
    { label: "Runs", value: String(player.runs) },
    { label: "Avg", value: player.average.toFixed(1) },
  ];

  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-line bg-white">
      <PlayerPanel
        slug={player.slug}
        name={player.name}
        image={player.image}
        role={player.role}
        heading="h3"
        mini
        tag={
          <Tag tone="muted" className="px-1.5 py-0.5 text-[10px] tracking-[0.3px]">
            {player.rankLabel}
          </Tag>
        }
      >
        {player.team}
        {player.team && player.country && " · "}
        {player.country && <CountryName name={player.country} className="align-middle" />}
      </PlayerPanel>

      <dl className="grid grid-cols-3 divide-x divide-line">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col items-center py-2.5">
            <dd className="order-first text-sm leading-5 font-bold text-ink">{stat.value}</dd>
            <dt className="text-[10px] leading-4 font-semibold tracking-[0.6px] text-muted uppercase">
              {stat.label}
            </dt>
          </div>
        ))}
      </dl>
    </article>
  );
}

export async function TrendingPlayers() {
  const players = await getTrendingPlayers();

  if (players.length === 0) {
    return null;
  }

  return (
    <Section aria-labelledby="trending-players-title">
      <div className="flex flex-col gap-5">
        <SectionHeading
          id="trending-players-title"
          title="Trending Players"
          description="Profiles, form guides and career records for the players in the news."
          action={{ href: "/players", label: "All players" }}
        />

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          {players.map((player) => (
            <PlayerCard key={player.id} player={player} />
          ))}
        </div>
      </div>
    </Section>
  );
}
