import type { ReactNode } from "react";

import { type InlineNode, parseInline } from "@/lib/inline";

function draw(nodes: InlineNode[]): ReactNode[] {
  return nodes.map((node, index) => {
    switch (node.type) {
      case "text":
        return node.text;
      case "bold":
        return <strong key={index}>{draw(node.children)}</strong>;
      case "underline":
        return <u key={index}>{draw(node.children)}</u>;
      case "italic":
        return <em key={index}>{draw(node.children)}</em>;
      case "link":
        return (
          <a key={index} href={node.href} title={node.label.replace(/[\\*_]/g, "")} className="font-semibold text-[#09090b] underline decoration-[#facc15] underline-offset-4 hover:bg-[#fef9c3]">
            {draw(node.children)}
          </a>
        );
    }
  });
}

/** A line of a story with its bold, italic, underlined and linked words. */
export function renderInline(text: string): ReactNode[] {
  return draw(parseInline(text));
}

/** YouTube and Vimeo watch links turned into embeddable players; anything else is shown as a plain link. */
export function videoEmbedUrl(address: string): string | null {
  try {
    const url = new URL(address);
    const host = url.hostname.replace(/^www\./, "");

    if (host === "youtu.be") {
      return `https://www.youtube-nocookie.com/embed/${url.pathname.slice(1)}`;
    }

    if (host === "youtube.com" && url.searchParams.get("v")) {
      return `https://www.youtube-nocookie.com/embed/${url.searchParams.get("v")}`;
    }

    if (host === "vimeo.com" && /^\/\d+$/.test(url.pathname)) {
      return `https://player.vimeo.com/video${url.pathname}`;
    }
  } catch {
    return null;
  }

  return null;
}
