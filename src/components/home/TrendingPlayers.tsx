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
        tag={
          <Tag tone="muted" className="px-2 py-1 text-[11px] tracking-[0.3px]">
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
          <div key={stat.label} className="flex flex-col items-center py-3">
            <dd className="order-first text-[15px] leading-[22px] font-bold text-ink">{stat.value}</dd>
            <dt className="text-[11px] leading-4 font-semibold tracking-[0.8px] text-muted uppercase">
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

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {players.map((player) => (
            <PlayerCard key={player.id} player={player} />
          ))}
        </div>
      </div>
    </Section>
  );
}
