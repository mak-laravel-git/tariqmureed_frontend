import { isValidElement, type ReactNode } from "react";

type Props = Record<string, unknown>;

/** Longest title worth showing: a card link wraps a whole headline, summary and date. */
const LIMIT = 110;

/** The name a component writes itself from what it is handed, such as a country or a team badge. */
function givenName(props: Props): string {
  for (const key of ["name", "alt", "label", "title"]) {
    if (typeof props[key] === "string") {
      return props[key];
    }
  }

  for (const key of ["team", "player", "writer", "article", "video"]) {
    const value = props[key] as { name?: unknown; title?: unknown } | undefined;
    const name = value?.name ?? value?.title;

    if (typeof name === "string") {
      return name;
    }
  }

  return "";
}

/** The words a piece of the page shows. Decorations hidden from screen readers are left out. */
function words(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }

  if (Array.isArray(node)) {
    return node.map(words).join(" ");
  }

  if (!isValidElement<Props>(node) || node.props["aria-hidden"]) {
    return "";
  }

  const inside = words(node.props.children as ReactNode);

  return inside.trim() ? inside : givenName(node.props);
}

/** The headline inside a card link, which names it better than everything the card says. */
function headline(node: ReactNode): string {
  if (Array.isArray(node)) {
    return node.map(headline).find((text) => text !== "") ?? "";
  }

  if (!isValidElement<Props>(node)) {
    return "";
  }

  return typeof node.type === "string" && /^h[1-6]$/.test(node.type)
    ? words(node.props.children as ReactNode).trim()
    : headline(node.props.children as ReactNode);
}

/** A name read from the address, for a link with no words of its own: "/teams/sri-lanka" gives "Sri lanka". */
function fromAddress(address: string): string {
  const [rest, anchor] = address.split("#");
  const [path, query] = rest.split("?");
  const value = query ? new URLSearchParams(query).values().next().value : anchor;
  const name = (value || path.split("/").filter(Boolean).pop() || "home").replace(/-/g, " ");

  return name.charAt(0).toUpperCase() + name.slice(1);
}

/**
 * The title attribute of a link: its spoken label when it has one, else its headline or words, else a name read from
 * the address.
 */
export function linkTitle(address: string, children: ReactNode, label?: string): string {
  const text = (label || headline(children) || words(children)).replace(/\s+/g, " ").trim() || fromAddress(address);

  return text.length <= LIMIT ? text : `${text.slice(0, text.lastIndexOf(" ", LIMIT - 1) || LIMIT - 1)}…`;
}
