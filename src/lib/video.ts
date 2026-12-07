/*
 * Videos in stories: files the browser plays itself, links of the video sites, and other sites' embed codes.
 */

import type { VideoRatio } from "@/lib/api/types";

/** How a video site's player is framed. */
export interface VideoEmbed {
  src: string;
  /** The shape of the player unless the story chooses another. */
  ratio: VideoRatio;
  /** Posts whose height depends on their words; the player says how tall it is. */
  post?: "instagram" | "x";
}

/** A video taken from what was typed into the "link or embed code" box. */
export interface VideoInput {
  src: string;
  /** True for another site's own player address, shown in a frame as it is. */
  embed: boolean;
  ratio: VideoRatio | null;
}

/** A video file the browser can play itself, as opposed to a page such as a YouTube link. */
export function isVideoFile(address: string): boolean {
  return /\.(mp4|webm|mov|m4v)([?#].*)?$/i.test(address);
}

/** A short or "share" link of Facebook or TikTok, which has to be looked up before it can be played. */
export function isShortVideoLink(address: string): boolean {
  return /^https:\/\/(fb\.watch\/|((www|m|web)\.)?facebook\.com\/share\/|(vm|vt)\.tiktok\.com\/|((www|m)\.)?tiktok\.com\/t\/)[^/]/i.test(address);
}

/** "90", "90s" or "1h2m3s" as seconds. */
function seconds(value: string | null): number {
  const parts = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(value ?? "");

  return parts ? Number(parts[1] ?? 0) * 3600 + Number(parts[2] ?? 0) * 60 + Number(parts[3] ?? 0) : 0;
}

function youtube(url: URL, host: string): VideoEmbed | null {
  const [first = "", second = ""] = url.pathname.split("/").filter(Boolean);
  const list = url.searchParams.get("list");
  let id = "";

  if (host === "youtu.be") {
    id = first;
  } else if (first === "watch") {
    id = url.searchParams.get("v") ?? "";
  } else if (["shorts", "live", "embed", "v"].includes(first)) {
    id = second;
  }

  const player = new URL("https://www.youtube-nocookie.com/embed/");

  if (/^[\w-]{4,}$/.test(id) && id !== "videoseries") {
    player.pathname += id;
  } else if (list && (first === "playlist" || id === "videoseries")) {
    player.pathname += "videoseries";
    player.searchParams.set("list", list);
  } else {
    return null;
  }

  const start = seconds(url.searchParams.get("start") ?? url.searchParams.get("t"));

  if (start > 0) {
    player.searchParams.set("start", String(start));
  }

  // A clip's embed code names the part to play.
  for (const name of ["clip", "clipt"]) {
    const value = url.searchParams.get(name);

    if (value) {
      player.searchParams.set(name, value);
    }
  }

  return { src: player.toString(), ratio: first === "shorts" ? "9:16" : "16:9" };
}

function vimeo(url: URL): VideoEmbed | null {
  const match = /^\/(?:(?:video|channels\/[^/]+|groups\/[^/]+\/videos|(?:showcase|album)\/\d+\/video)\/)?(\d+)(?:\/([\da-f]+))?\/?$/i.exec(url.pathname);

  if (!match) {
    return null;
  }

  // An unlisted video can only be played with its key.
  const key = match[2] ?? url.searchParams.get("h");

  return { src: `https://player.vimeo.com/video/${match[1]}${key ? `?h=${encodeURIComponent(key)}` : ""}`, ratio: "16:9" };
}

function facebook(url: URL): VideoEmbed | null {
  const path = url.pathname;

  // The address inside Facebook's own embed code.
  if (path === "/plugins/video.php") {
    const inner = url.searchParams.get("href");

    return inner && !inner.includes("/plugins/") ? videoEmbed(inner) : null;
  }

  const reel = /^\/reel\/\d+/.test(path);
  const watched = /^\/(watch(\/live)?\/?|video\.php)$/.test(path) && url.searchParams.has("v");

  if (!reel && !watched && !/^\/[^/]+\/videos\/./.test(path)) {
    return null;
  }

  const address = `https://www.facebook.com${path}${watched ? `?v=${encodeURIComponent(url.searchParams.get("v") as string)}` : ""}`;

  return { src: `https://www.facebook.com/plugins/video.php?show_text=false&href=${encodeURIComponent(address)}`, ratio: reel ? "9:16" : "16:9" };
}

/** The player for a video site's link, or null for any other address. */
export function videoEmbed(address: string): VideoEmbed | null {
  let url: URL;

  try {
    url = new URL(address);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return null;
  }

  const host = url.hostname.toLowerCase().replace(/^(www|m|mobile|web|music)\./, "");
  const path = url.pathname;
  let match: RegExpExecArray | null;

  switch (host) {
    case "youtube.com":
    case "youtube-nocookie.com":
    case "youtu.be":
      return youtube(url, host);
    case "vimeo.com":
    case "player.vimeo.com":
      return vimeo(url);
    case "facebook.com":
    case "fb.com":
      return facebook(url);
    case "instagram.com":
      match = /^\/(?:[^/]+\/)?(p|reel|reels|tv)\/([\w-]+)/.exec(path);

      return match ? { src: `https://www.instagram.com/${match[1] === "reels" ? "reel" : match[1]}/${match[2]}/embed/`, ratio: "9:16", post: "instagram" } : null;
    case "tiktok.com":
      match = /^\/(?:@[^/]*\/video|player\/v1|embed(?:\/v2)?)\/(\d+)/.exec(path);

      return match ? { src: `https://www.tiktok.com/player/v1/${match[1]}`, ratio: "9:16" } : null;
    case "x.com":
    case "twitter.com":
    case "platform.twitter.com": {
      const id = host === "platform.twitter.com" ? url.searchParams.get("id") : /^\/(?:[^/]+|i\/web)\/status\/(\d+)/.exec(path)?.[1];

      return id && /^\d+$/.test(id) ? { src: `https://platform.twitter.com/embed/Tweet.html?dnt=true&id=${id}`, ratio: "1:1", post: "x" } : null;
    }
    case "dailymotion.com":
    case "geo.dailymotion.com":
    case "dai.ly": {
      const id = host === "dai.ly" ? path.slice(1) : (url.searchParams.get("video") ?? /^\/(?:embed\/)?video\/([a-z\d]+)/i.exec(path)?.[1]);

      return id && /^[a-z\d]+$/i.test(id) ? { src: `https://geo.dailymotion.com/player.html?video=${id}`, ratio: "16:9" } : null;
    }
    case "streamable.com":
      match = /^\/(?:e\/)?([a-z\d]+)\/?$/i.exec(path);

      return match ? { src: `https://streamable.com/e/${match[1]}`, ratio: "16:9" } : null;
    case "drive.google.com": {
      const id = /^\/file\/d\/([\w-]+)/.exec(path)?.[1] ?? (path === "/open" ? url.searchParams.get("id") : null);

      return id && /^[\w-]+$/.test(id) ? { src: `https://drive.google.com/file/d/${id}/preview`, ratio: "16:9" } : null;
    }
    default:
      return null;
  }
}

/** Whether another site's player may be put in a frame: a secure address that is not a page of this website. */
export function isFrameable(address: string, ownHost = ""): boolean {
  try {
    const url = new URL(address);

    return url.protocol === "https:" && url.hostname !== ownHost;
  } catch {
    return false;
  }
}

/** The shape closest to the size written in an embed code. */
function shapeOf(code: string): VideoRatio | null {
  const width = Number(/\swidth\s*=\s*["']?(\d+)(?!\d|%)/i.exec(code)?.[1]);
  const height = Number(/\sheight\s*=\s*["']?(\d+)(?!\d|%)/i.exec(code)?.[1]);

  if (!width || !height) {
    return null;
  }

  const shapes: [VideoRatio, number][] = [["16:9", 16 / 9], ["4:3", 4 / 3], ["1:1", 1], ["9:16", 9 / 16]];

  return shapes.reduce((best, shape) => (Math.abs(shape[1] - width / height) < Math.abs(best[1] - width / height) ? shape : best))[0];
}

const known = (address: string) => videoEmbed(address) !== null || isShortVideoLink(address) || (/^(https?:\/\/|\/)\S+$/i.test(address) && isVideoFile(address));

/**
 * The video meant by a pasted link or embed code, or null when it cannot be played. From an embed code only the
 * address is taken; none of its HTML or scripts is ever used.
 */
export function readVideoInput(input: string, ownHost = ""): VideoInput | null {
  const text = input.trim().replace(/&amp;/g, "&");

  if (!text.includes("<")) {
    // "www.youtube.com/…" typed without its beginning.
    const address = /^[\w-]+(\.[\w-]+)+\//.test(text) ? `https://${text}` : text;

    return known(address) ? { src: address, embed: false, ratio: null } : null;
  }

  const frame = /<iframe\b[^>]*>/i.exec(text)?.[0];

  if (frame) {
    const source = (/\ssrc\s*=\s*["']([^"']+)["']/i.exec(frame)?.[1] ?? "").replace(/^\/\//, "https://");

    if (known(source)) {
      return { src: source, embed: false, ratio: null };
    }

    return isFrameable(source, ownHost) ? { src: source, embed: true, ratio: shapeOf(frame) } : null;
  }

  // Facebook, Instagram, TikTok and X give a quotation with a script; the post's own link is inside it.
  const link = text.match(/https?:\/\/[^\s"'<>]+/g)?.find(known);

  return link ? { src: link, embed: false, ratio: null } : null;
}
