/*
 * The formatting inside a line of a story: **bold**, *italic*, __underline__ and [label](address), which may sit
 * inside one another. A backslash keeps the sign after it as plain text. The website draws stories with this and
 * the dashboard's editor reads and writes them with it, so both always agree.
 */

export interface InlineRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  href?: string;
}

export type InlineNode =
  | { type: "text"; text: string }
  | { type: "bold" | "italic" | "underline"; children: InlineNode[] }
  | { type: "link"; href: string; label: string; children: InlineNode[] };

// In order: an escaped sign, bold (which may hold italic), underline, italic, link.
const TOKEN =
  /\\([!-/:-@[-`{-~])|\*\*((?:\\.|\*(?:\\.|[^*\\])+\*|[^*\\])+)\*\*|__((?:\\.|_(?!_)|[^_\\])+)__|\*((?!\s)(?:\\.|[^*\\])+)\*|\[((?:\\.|[^\]\\])+)\]\(((?:https?:\/\/|\/)[^)\s]+)\)/g;

export function parseInline(text: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  let plain = "";
  let from = 0;

  const flush = () => {
    if (plain) {
      nodes.push({ type: "text", text: plain });
      plain = "";
    }
  };

  for (const match of text.matchAll(TOKEN)) {
    const [token, escaped, bold, underline, italic, label, href] = match;

    plain += text.slice(from, match.index);
    from = match.index + token.length;

    if (escaped !== undefined) {
      plain += escaped;
      continue;
    }

    flush();

    if (bold !== undefined) {
      nodes.push({ type: "bold", children: parseInline(bold) });
    } else if (underline !== undefined) {
      nodes.push({ type: "underline", children: parseInline(underline) });
    } else if (italic !== undefined) {
      nodes.push({ type: "italic", children: parseInline(italic) });
    } else {
      nodes.push({ type: "link", href, label, children: parseInline(label) });
    }
  }

  plain += text.slice(from);
  flush();

  return nodes;
}

/** The same line as stretches of text, each with all of its formatting. */
export function inlineRuns(text: string): InlineRun[] {
  const walk = (nodes: InlineNode[], marks: Omit<InlineRun, "text">): InlineRun[] =>
    nodes.flatMap((node) => {
      if (node.type === "text") {
        return [{ ...marks, text: node.text }];
      }

      return walk(node.children, node.type === "link" ? { ...marks, href: node.href } : { ...marks, [node.type]: true });
    });

  return walk(parseInline(text), {});
}

/** The order the signs are nested in, outermost first. */
const ORDER = ["href", "underline", "bold", "italic"] as const;

function write(runs: InlineRun[], level: number, escape: boolean): string {
  if (level === ORDER.length) {
    return runs.map((run) => (escape ? run.text.replace(/[\\*_[\]]/g, "\\$&") : run.text)).join("");
  }

  const key = ORDER[level];
  let written = "";

  for (let start = 0, end = 0; start < runs.length; start = end) {
    const value = runs[start][key];

    while (end < runs.length && runs[end][key] === value) {
      end++;
    }

    const inner = write(runs.slice(start, end), level + 1, escape);

    if (!value) {
      written += inner;
      continue;
    }

    // Spaces at the edges stay outside the signs.
    const [, before, core, after] = /^(\s*)([\s\S]*?)(\s*)$/.exec(inner) as RegExpExecArray;
    const wrapped =
      core === ""
        ? ""
        : key === "href"
          ? `[${core}](${String(value).replace(/\s/g, "%20").replace(/\(/g, "%28").replace(/\)/g, "%29")})`
          : key === "underline"
            ? `__${core}__`
            : key === "bold"
              ? `**${core}**`
              : `*${core}*`;

    written += `${before}${wrapped}${after}`;
  }

  return written;
}

/** What a reader sees: the text, and the formatting of every sign that is not a space. */
function seen(runs: InlineRun[]): string {
  return runs
    .flatMap((run) => [...run.text].map((sign) => (/\s/.test(sign) ? sign : `${sign}${run.bold ? "b" : ""}${run.italic ? "i" : ""}${run.underline ? "u" : ""}${run.href ? "a" : ""}`)))
    .join("\u0000");
}

/** Writes formatted text as one line of a story. Backslashes are only added where a sign would otherwise be read as formatting. */
export function writeInline(runs: InlineRun[]): string {
  const plain = write(runs, 0, false);

  return seen(inlineRuns(plain)) === seen(runs) ? plain : write(runs, 0, true);
}
