import type { TeamSummary } from "@/lib/api/types";
import { flagUrl, teamCountryCode } from "@/lib/countries";

interface TeamBadgeProps {
  team: Pick<TeamSummary, "shortName" | "colors" | "name" | "image">;
  /** Diameter in px (design uses 38 for score cards, 48 for the team profile). */
  size?: number;
  /** Shows a national flag in its own rectangular proportions (3:2, as in the match centre); false puts it in a circle. */
  rectangularFlag?: boolean;
  /** Drops the thin outline — used on the Match Centre hero where flags sit on a dark panel. */
  borderless?: boolean;
}

/**
 * Team crest. A national team shows its country's flag in its own proportions; any other team shows its own logo from the data
 * feed, and when it has none it is drawn from its team colours and short code.
 */
export function TeamBadge({ team, size = 38, rectangularFlag = true, borderless = false }: TeamBadgeProps) {
  const flag = teamCountryCode(team.name);
  const frame = borderless ? "" : "shadow-[0_0_0_1px_rgba(0,0,0,0.12)]";

  if (flag) {
    const [single, double] = size >= 64 ? ([160, 160] as const) : size >= 40 ? ([80, 160] as const) : ([40, 80] as const);
    const height = rectangularFlag ? Math.round((size * 2) / 3) : size;

    return (
      <span
        role="img"
        aria-label={team.name}
        className={`relative inline-flex shrink-0 overflow-hidden bg-surface ${frame} ${rectangularFlag ? "rounded-[3px]" : "rounded-full"}`}
        style={{ width: size, height }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny flag from the flag CDN */}
        <img
          src={flagUrl(flag, single)}
          srcSet={`${flagUrl(flag, single)} 1x, ${flagUrl(flag, double)} 2x`}
          alt={`${team.name} flag`}
          title={team.name}
          width={size}
          height={height}
          loading="lazy"
          className="size-full object-cover"
        />
      </span>
    );
  }

  if (team.image) {
    const height = rectangularFlag ? Math.round((size * 2) / 3) : size;

    return (
      <span
        role="img"
        aria-label={team.name}
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-white ${frame} ${rectangularFlag ? "rounded-[3px]" : "rounded-full"}`}
        style={{ width: size, height }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- small team logo from the data feed CDN */}
        <img
          src={team.image}
          alt={`${team.name} logo`}
          title={team.name}
          width={size}
          height={height}
          loading="lazy"
          className="object-contain"
          style={{ width: height * 0.94, height: height * 0.94 }}
        />
      </span>
    );
  }

  const fontSize = size >= 64 ? 12 : size >= 48 ? 14 : Math.round(size * 0.34 * 10) / 10;

  return (
    <span
      role="img"
      aria-label={team.name}
      className={`inline-flex shrink-0 items-center justify-center rounded-full text-white ${borderless ? "" : "shadow-[0_0_0_1px_rgba(0,0,0,0.1)_inset]"} ${size >= 64 ? "font-black" : "font-bold"}`}
      style={{
        width: size,
        height: size,
        fontSize,
        letterSpacing: size * 0.0085,
        backgroundImage: `linear-gradient(145deg, ${team.colors.from} 0%, ${team.colors.to} 100%)`,
      }}
    >
      {team.shortName}
    </span>
  );
}
