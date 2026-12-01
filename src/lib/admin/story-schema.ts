/*
 * What the visual editor's document may hold: only what the website can draw (see story-doc.ts).
 */

import { type Extensions, Node } from "@tiptap/core";
import { Blockquote } from "@tiptap/extension-blockquote";
import { ListItem } from "@tiptap/extension-list";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import StarterKit from "@tiptap/starter-kit";

import { emptyMedia, parseMediaLine, type StoryMedia, writeMedia } from "./article-media";

/** Reads a picture or video back from the page, keeping only values a story line can carry. */
const checked = (media: StoryMedia): StoryMedia | false => (media.src ? (parseMediaLine(writeMedia(media)) ?? false) : false);

/** A picture or video: one block of its own, chosen and moved as a whole. */
export const MediaNode = Node.create({
  name: "media",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    // Kept together in "data-media" (see below), not as attributes of the element.
    return Object.fromEntries(Object.entries(emptyMedia("image")).map(([name, value]) => [name, { default: value, rendered: false }]));
  },

  parseHTML() {
    return [
      {
        // Copied or dragged within the editor.
        tag: "figure[data-media]",
        getAttrs: (element) => {
          try {
            return checked(JSON.parse(element.getAttribute("data-media") ?? "") as StoryMedia);
          } catch {
            return false;
          }
        },
      },
      {
        // A picture pasted from another page.
        tag: "img[src]",
        getAttrs: (element) => checked({ ...emptyMedia("image"), src: element.getAttribute("src") ?? "", alt: element.getAttribute("alt") ?? "" }),
      },
    ];
  },

  renderHTML({ node }) {
    return ["figure", { "data-media": JSON.stringify(node.attrs) }];
  },
});

/** The editor's building blocks; `media` is the picture-and-video block, with the view the editor draws it with. */
export function storyExtensions(media: Node = MediaNode): Extensions {
  return [
    StarterKit.configure({
      // Not drawn by the website.
      code: false,
      codeBlock: false,
      strike: false,
      horizontalRule: false,
      hardBreak: false,
      // Replaced below: lists and quotes hold plain lines only.
      listItem: false,
      blockquote: false,
      heading: { levels: [1, 2, 3] },
      link: { openOnClick: false, defaultProtocol: "https" },
    }),
    ListItem.extend({ content: "paragraph" }),
    Blockquote.extend({ content: "paragraph+" }),
    Table,
    TableRow,
    TableHeader.extend({ content: "paragraph" }),
    TableCell.extend({ content: "paragraph" }),
    media,
  ];
}
