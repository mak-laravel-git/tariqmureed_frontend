import type { ReactNode } from "react";

import Link from "@/components/ui/Link";
import { PlayerAvatar } from "@/components/ui/PlayerPhoto";
import { cn } from "@/lib/cn";

/** Section gray behind head shots, on the cards and the profile header. */
export const playerBackdrop = "bg-surface";

interface PlayerPanelProps {
  slug: string;
  name: string;
  image: string;
  role: string;
  /** Heading level that suits the page the card is on. */
  heading: "h2" | "h3";
  /** Smaller head shot for cards that sit two to a row on a phone. */
  compact?: boolean;
  /** Smallest head shot and text, for cards six to a row on wide screens. */
  mini?: boolean;
  /** Label in the top right corner. */
  tag?: ReactNode;
  /** Team or country under the name. */
  children: ReactNode;
}

/** The upper part of a player card: round head shot, role, name and team or country. */
export function PlayerPanel({ slug, name, image, role, heading: Heading, compact, mini, tag, children }: PlayerPanelProps) {
  return (
    // Not prefetched: a page of cards would ask the API for every profile at once.
    <Link
      href={`/players/${slug}`}
      prefetch={false}
      className={cn(
        // flex-1: fills a card that is a column, leaving room for anything under it.
        "group relative flex flex-1 flex-col items-center px-3 text-center",
        mini ? "gap-3 pb-4" : "gap-4 pb-5",
        playerBackdrop,
        tag ? (mini ? "pt-10" : "pt-12") : "pt-6",
      )}
    >
      <PlayerAvatar src={image} alt={name} size={mini ? "mini" : compact ? "compact" : "card"} />

      {tag && <span className="absolute top-3 right-3">{tag}</span>}

      <div className="flex w-full flex-col items-center">
        <p className="text-[11px] leading-4 font-bold tracking-[0.8px] text-muted uppercase">{role}</p>
        <Heading
          className={cn(
            "max-w-full font-bold break-words text-ink group-hover:underline",
            mini ? "text-[15px] leading-5" : "text-base leading-6 sm:text-lg",
          )}
        >
          {name}
        </Heading>
        <p className={cn("text-charade/75", mini ? "text-xs leading-[18px]" : "text-[13px] leading-[19.5px]")}>{children}</p>
      </div>
    </Link>
  );
}
