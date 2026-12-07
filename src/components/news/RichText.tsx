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
