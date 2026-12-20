import Image from "next/image";

import { cn } from "@/lib/cn";

const FEED_URL = "https://cdn.sportmonks.com/";

/** The cricket data feed's own "no photo" picture, also used when a player has none at all. */
const PLACEHOLDER_IMAGE = `${FEED_URL}images/cricket/placeholder.png`;

/** Whether the picture shows the player, rather than a stand-in. */
export function hasPlayerPhoto(image: string): boolean {
  return image !== "" && !image.includes("placeholder");
}

const sizes = {
  mini: "size-20 xl:size-24",
  compact: "size-24 sm:size-32",
  card: "size-32",
  profile: "size-36 md:size-44",
};

interface PlayerAvatarProps {
  src: string;
  alt: string;
  size?: keyof typeof sizes;
  priority?: boolean;
}

/**
 * A player's head shot in a round frame no larger than the picture itself. The data feed's head shots are only
 * about 160 to 225 pixels wide, which the image optimizer never enlarges, so they stay sharp; it only re-encodes them
 * as WebP, which takes a team page from about 80 KB a picture down to a few KB.
 */
export function PlayerAvatar({ src, alt, size = "card", priority }: PlayerAvatarProps) {
  const image = src || PLACEHOLDER_IMAGE;

  return (
    <span className={cn("relative block shrink-0 overflow-hidden rounded-full bg-white ring-4 ring-line", sizes[size])}>
      <Image
        src={image}
        alt={alt}
        title={alt}
        fill
        sizes="176px"
        priority={priority}
        className={hasPlayerPhoto(image) ? "object-cover object-top" : "object-contain p-4"}
      />
    </span>
  );
}

const thumbSizes = {
  sm: "size-10",
  md: "size-14",
  lg: "size-16",
};

interface PlayerThumbProps {
  src: string;
  alt: string;
  size?: keyof typeof thumbSizes;
}

/**
 * A small round head shot on a gray background, for lists of players (a team's squad, the player rankings).
 * A player with no photo shows the feed's stand-in picture, never a stretched or empty frame. The frame is at most 64
 * pixels wide, so the picture is resized (and sent as WebP) instead of fetched at full size: a squad page stays light.
 */
export function PlayerThumb({ src, alt, size = "md" }: PlayerThumbProps) {
  const image = src || PLACEHOLDER_IMAGE;

  return (
    <span className={cn("relative block shrink-0 overflow-hidden rounded-full bg-[#e4e4e7]", thumbSizes[size])}>
      <Image
        src={image}
        alt={alt}
        title={alt}
        fill
        sizes="64px"
        className={hasPlayerPhoto(image) ? "object-cover object-top" : "object-contain p-2 opacity-60"}
      />
    </span>
  );
}
