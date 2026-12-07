"use client";

import { useEffect, useRef, useState } from "react";

import type { VideoEmbed } from "@/lib/video";

const players = {
  instagram: { origin: "https://www.instagram.com", height: 620, width: "max-w-[420px]" },
  x: { origin: "https://platform.twitter.com", height: 560, width: "max-w-[550px]" },
};

/** The height an Instagram or X player reports in its message, if this is such a message. */
function reportedHeight(data: unknown): number | undefined {
  try {
    const message = typeof data === "string" ? JSON.parse(data) : data;

    if (message?.type === "MEASURE") {
      return Number(message.details?.height) || undefined;
    }

    return Number(message?.["twttr.embed"]?.method === "twttr.private.resize" && message["twttr.embed"].params?.[0]?.height) || undefined;
  } catch {
    return undefined;
  }
}

/** An Instagram or X post with its video, as tall as the post says it is. */
export function PostFrame({ src, post }: { src: string; post: NonNullable<VideoEmbed["post"]> }) {
  const player = players[post];
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(player.height);

  useEffect(() => {
    const listen = (event: MessageEvent) => {
      if (event.origin !== player.origin || event.source !== frame.current?.contentWindow) {
        return;
      }

      const reported = reportedHeight(event.data);

      if (reported) {
        setHeight(Math.min(Math.ceil(reported), 2000));
      }
    };

    window.addEventListener("message", listen);

    return () => window.removeEventListener("message", listen);
  }, [player.origin]);

  return (
    <iframe
      ref={frame}
      src={src}
      title="Video"
      allowFullScreen
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      loading="lazy"
      // The frame grows to the post's height, as in the sites' own embed codes.
      scrolling="no"
      style={{ height }}
      className={`mx-auto w-full rounded-lg border-0 bg-white ${player.width}`}
    />
  );
}
