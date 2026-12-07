/*
 * The lines of a story that place a picture or a video, as the API reads them:
 * "![alt](url){align=left size=small}" and "[video](url){align=center size=full ratio=16:9 focus=50,30}".
 */

import type { MediaAlign, MediaSize, VideoRatio } from "@/lib/api/types";

export type MediaKind = "image" | "video";

export interface StoryMedia {
  kind: MediaKind;
  src: string;
  /** The caption under the picture or video; for a picture it is also the description for screen readers. */
  alt: string;
  /** Who made the picture or video, shown after the caption. */
  credit: string;
  align: MediaAlign;
  size: MediaSize;
  /** Videos only: the address is another site's player, taken from its embed code. */
  embed: boolean;
  /** Videos only; null keeps the video's own shape. */
  ratio: VideoRatio | null;
  focus: { x: number; y: number };
}

export const emptyMedia = (kind: MediaKind): StoryMedia => ({
  kind,
  src: "",
  alt: "",
  credit: "",
  align: "center",
  size: "full",
  embed: false,
  ratio: null,
  focus: { x: 50, y: 50 },
});

const LINE = /^(?:!\[([^\]]*)\]|(\[video\]))\(((?:https?:\/\/|\/)[^)\s]+)\)(?:\{([^{}\r\n]*)\})?$/i;

const oneOf = <T extends string>(value: string | undefined, allowed: readonly T[]): T | undefined => allowed.find((entry) => entry === value);

/** The picture or video a line of the story places, or null for any other text. */
export function parseMediaLine(line: string): StoryMedia | null {
  const match = LINE.exec(line.trim());

  if (!match) {
    return null;
  }

  const [, alt, video, src, options = ""] = match;
  const values: Record<string, string> = Object.fromEntries([...options.matchAll(/([a-z]+)=(?:"([^"]*)"|(\S+))/g)].map(([, name, quoted, plain]) => [name, quoted ?? plain]));
  const point = /^(\d{1,3}),(\d{1,3})$/.exec(values.focus ?? "");

  return {
    kind: video ? "video" : "image",
    src,
    // A picture's caption stands in the brackets; a video has none there, so it is named among the options.
    alt: video ? (values.caption ?? "").trim() : (alt ?? ""),
    credit: (values.credit ?? "").trim(),
    align: oneOf(values.align, ["left", "center", "right"] as const) ?? "center",
    size: oneOf(values.size, ["small", "medium", "full"] as const) ?? "full",
    embed: Boolean(video) && values.embed === "yes",
    ratio: oneOf(values.ratio, ["16:9", "4:3", "1:1", "9:16"] as const) ?? null,
    focus: point ? { x: Math.min(Number(point[1]), 100), y: Math.min(Number(point[2]), 100) } : { x: 50, y: 50 },
  };
}

/** An address that fits between the brackets of a media line. */
export function mediaAddress(address: string): string {
  return address.trim().replace(/\s/g, "%20").replace(/\(/g, "%28").replace(/\)/g, "%29");
}

/** The line to write into the story. Choices that are the usual ones are left out. */
export function writeMedia(media: StoryMedia): string {
  const description = media.alt.replace(/[[\]\r\n<>]+/g, " ").trim();
  // Inside quotes, a quote or brace would end the value early.
  const quoted = (value: string) => `"${value.replace(/["{}\r\n<>]+/g, " ").trim()}"`;
  const credit = media.credit.replace(/["{}\r\n<>]+/g, " ").trim();
  const options = [
    ...(media.kind === "video" && media.embed ? ["embed=yes"] : []),
    ...(media.align !== "center" || media.size !== "full" ? [`align=${media.align}`, `size=${media.size}`] : []),
    ...(media.kind === "video" && media.ratio ? [`ratio=${media.ratio}`, `focus=${media.focus.x},${media.focus.y}`] : []),
    ...(media.kind === "video" && description ? [`caption=${quoted(description)}`] : []),
    ...(credit ? [`credit=${quoted(credit)}`] : []),
  ];
  const line = media.kind === "image" ? `![${description}](${mediaAddress(media.src)})` : `[video](${mediaAddress(media.src)})`;

  return options.length > 0 ? `${line}{${options.join(" ")}}` : line;
}
