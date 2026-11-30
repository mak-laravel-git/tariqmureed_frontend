import type { ReactNode } from "react";

import Link from "@/components/ui/Link";
import { PlayerAvatar } from "@/components/ui/PlayerPhoto";
import { cn } from "@/lib/cn";

/** A pale wash of the brand yellow behind head shots, on the cards and the profile header. */
export const playerBackdrop = "bg-gradient-to-b from-[#ffef9e] to-[#fffcee]";

interface PlayerPanelProps {
  slug: string;
  name: string;
  image: string;
  role: string;
  /** Heading level that suits the page the card is on. */
  heading: "h2" | "h3";
  /** Smaller head shot for cards that sit two to a row on a phone. */
  compact?: boolean;
  /** Label in the top right corner. */
  tag?: ReactNode;
  /** Team or country under the name. */
  children: ReactNode;
}

/** The upper part of a player card: round head shot, role, name and team or country. */
export function PlayerPanel({ slug, name, image, role, heading: Heading, compact, tag, children }: PlayerPanelProps) {
  return (
    // Not prefetched: a page of cards would ask the API for every profile at once.
    <Link
      href={`/players/${slug}`}
      prefetch={false}
      className={cn(
        // flex-1: fills a card that is a column, leaving room for anything under it.
        "group relative flex flex-1 flex-col items-center gap-4 px-3 pb-5 text-center",
        playerBackdrop,
        tag ? "pt-12" : "pt-6",
      )}
    >
      <PlayerAvatar src={image} alt={name} size={compact ? "compact" : "card"} />

      {tag && <span className="absolute top-3 right-3">{tag}</span>}

      <div className="flex w-full flex-col items-center">
        <p className="text-[11px] leading-4 font-bold tracking-[0.8px] text-[#7a5a00] uppercase">{role}</p>
        <Heading className="max-w-full text-base leading-6 font-bold break-words text-ink group-hover:underline sm:text-lg">
          {name}
        </Heading>
        <p className="text-[13px] leading-[19.5px] text-charade/75">{children}</p>
      </div>
    </Link>
  );
}
