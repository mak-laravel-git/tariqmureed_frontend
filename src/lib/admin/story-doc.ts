/*
 * Between the story as it is saved (the plain text the API reads, see ArticleBody there) and the document of the
 * dashboard's visual editor. The text is split into blocks exactly as the API splits it.
 */

import type { JSONContent } from "@tiptap/core";

import { type InlineRun, inlineRuns, writeInline } from "../inline";
import { parseMediaLine, type StoryMedia, writeMedia } from "./article-media";

function textNodes(line: string): JSONContent[] {
  return inlineRuns(line).map((run) => {
    const marks: NonNullable<JSONContent["marks"]> = [
      ...(run.bold ? [{ type: "bold" }] : []),
      ...(run.italic ? [{ type: "italic" }] : []),
      ...(run.underline ? [{ type: "underline" }] : []),
      ...(run.href ? [{ type: "link", attrs: { href: run.href } }] : []),
    ];

    return marks.length > 0 ? { type: "text", text: run.text, marks } : { type: "text", text: run.text };
  });
}

const block = (type: string, line: string, attrs?: JSONContent["attrs"]): JSONContent => {
  const content = textNodes(line.trim());

  return { type, ...(attrs && { attrs }), ...(content.length > 0 && { content }) };
};

const list = (type: string, lines: string[], marker: RegExp): JSONContent => ({
  type,
  content: lines.map((line) => ({ type: "listItem", content: [block("paragraph", line.trim().replace(marker, ""))] })),
});

const SEPARATOR = /^\|[\s:|-]+\|$/;

/** The first row of a table is its heading row, as on the website. */
function table(lines: string[]): JSONContent | null {
  const rows = lines
    .map((line) => line.trim())
    .filter((line) => !SEPARATOR.test(line))
    // A "|" with a backslash before it belongs to the cell.
    .map((line) => line.replace(/^\|+|(?<!\\)\|+$/g, "").split(/(?<!\\)\|/));
  const width = Math.max(0, ...rows.map((row) => row.length));

  if (width === 0) {
    return null;
  }

  return {
    type: "table",
    content: rows.map((row, index) => ({
      type: "tableRow",
      content: Array.from({ length: width }, (_, cell) => ({ type: index === 0 ? "tableHeader" : "tableCell", content: [block("paragraph", row[cell] ?? "")] })),
    })),
  };
}

function parseBlock(chunk: string): JSONContent {
  const lines = chunk.split("\n");
  const joined = (parts: string[]) => parts.map((line) => line.trim()).join(" ");
  const every = (pattern: RegExp) => lines.every((line) => pattern.test(line.trim()));
  const heading = /^(#{1,3}) /.exec(chunk);

  if (heading) {
    return block("heading", joined(chunk.slice(heading[0].length).split("\n")), { level: heading[1].length });
  }

  if (chunk.startsWith("> ")) {
    return { type: "blockquote", content: [block("paragraph", joined(lines.map((line) => line.replace(/^\s*> ?/, ""))))] };
  }

  if (every(/^[-*] /)) {
    return list("bulletList", lines, /^[-*] /);
  }

  if (every(/^\d+[.)] /)) {
    return list("orderedList", lines, /^\d+[.)] /);
  }

  const media = parseMediaLine(chunk);

  if (media) {
    return { type: "media", attrs: { ...media } };
  }

  return (every(/^\|.*\|$/) ? table(lines) : null) ?? block("paragraph", joined(lines));
}

/** The saved story as the editor's document. */
export function parseStory(body: string): JSONContent {
  const blocks = body
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map(parseBlock);

  return { type: "doc", content: blocks.length > 0 ? blocks : [{ type: "paragraph" }] };
}

/** One line of text with its formatting. */
function line(node: JSONContent | undefined): string {
  const runs: InlineRun[] = (node?.content ?? [])
    .filter((child) => child.type === "text")
    .map((child) => {
      const run: InlineRun = { text: (child.text ?? "").replace(/\n/g, " ") };

      for (const mark of child.marks ?? []) {
        if (mark.type === "bold" || mark.type === "italic" || mark.type === "underline") {
          run[mark.type] = true;
        } else if (mark.type === "link" && /^(https?:\/\/|\/)/i.test(String(mark.attrs?.href ?? ""))) {
          // The website only links addresses of this kind; other links stay as plain text.
          run.href = String(mark.attrs?.href);
        }
      }

      return run;
    });

  return writeInline(runs).trim();
}

/** A paragraph that happens to begin like a heading, list, quote or table keeps being a paragraph. */
function asParagraph(text: string): string {
  if (/^(#{1,3} |> |[-*] )/.test(text) || /^\|.*\|$/.test(text) || (text.startsWith("!") && parseMediaLine(text))) {
    return `\\${text}`;
  }

  return text.replace(/^(\d+)([.)] )/, "$1\\$2");
}

function writeTable(node: JSONContent): string {
  const rows = (node.content ?? [])
    .map((row) => (row.content ?? []).map((cell) => line(cell.content?.[0]).replace(/\|/g, "\\|")))
    .filter((cells) => cells.some(Boolean))
    .map((cells) => {
      const text = `| ${cells.join(" | ")} |`;

      // A row of nothing but dashes would be read as the line under the headings.
      return SEPARATOR.test(text) ? text.replace(/-/g, "\\-") : text;
    });

  if (rows.length === 0) {
    return "";
  }

  const columns = Math.max(...(node.content ?? []).map((row) => row.content?.length ?? 0));

  return [rows[0], `|${" --- |".repeat(columns)}`, ...rows.slice(1)].join("\n");
}

function writeBlock(node: JSONContent): string[] {
  switch (node.type) {
    case "heading": {
      const text = line(node);

      return text ? [`${"#".repeat(Number(node.attrs?.level ?? 2))} ${text}`] : [];
    }
    case "blockquote":
      return (node.content ?? []).map((paragraph) => line(paragraph)).filter(Boolean).map((text) => `> ${text}`);
    case "bulletList":
    case "orderedList": {
      const items = (node.content ?? []).map((item) => line(item.content?.[0])).filter(Boolean);

      return items.length > 0 ? [items.map((text, index) => `${node.type === "orderedList" ? `${index + 1}.` : "-"} ${text}`).join("\n")] : [];
    }
    case "media":
      return [writeMedia(node.attrs as StoryMedia)];
    case "table":
      return [writeTable(node)].filter(Boolean);
    default: {
      const text = line(node);

      return text ? [asParagraph(text)] : [];
    }
  }
}

/** The editor's document as the story to save. Empty lines in the editor are left out. */
export function serializeStory(doc: JSONContent): string {
  return (doc.content ?? []).flatMap(writeBlock).join("\n\n");
}
