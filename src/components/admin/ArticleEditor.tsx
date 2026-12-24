"use client";

import { Selection } from "@tiptap/pm/state";
import { type Editor, EditorContent, ReactNodeViewRenderer, useEditor, useEditorState } from "@tiptap/react";
import { type MouseEvent, useMemo, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";

import { previewArticleAction } from "@/app/admin/actions";
import { ArticleBlocks } from "@/components/news/ArticleBlocks";
import { emptyMedia, mediaAddress, type MediaKind, type StoryMedia } from "@/lib/admin/article-media";
import { parseStory, serializeStory } from "@/lib/admin/story-doc";
import { MediaNode, storyExtensions } from "@/lib/admin/story-schema";
import type { ArticleBlock } from "@/lib/api/types";
import { cn } from "@/lib/cn";

import { primaryButtonClass, secondaryButtonClass, TextInput } from "./AdminUi";
import { useImageCrop } from "./ImageField";
import { MediaDialog } from "./MediaDialog";
import { type MediaActions, MediaActionsContext, StoryMediaView } from "./StoryMediaView";

/** The media window while it is open: for a new picture or video, or for the one at `position`. */
interface OpenMedia {
  media: StoryMedia;
  position?: number;
  /** Opened by the "Embed" button: a link or embed code of a tweet, YouTube video or Instagram post. */
  embedOnly?: boolean;
}

function ToolButton({ label, glyph, active, disabled, onClick }: { label: string; glyph?: string; active?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      // The text keeps its selection when a button is pressed.
      onMouseDown={(event: MouseEvent) => event.preventDefault()}
      onClick={onClick}
      className={cn("flex items-center gap-1.5 rounded px-2 py-1.5 text-xs leading-4 font-semibold text-ink disabled:opacity-40", active ? "bg-gold" : "enabled:hover:bg-white")}
    >
      {glyph && (
        <span aria-hidden="true" className="w-3.5 text-center text-[11px] text-charade">
          {glyph}
        </span>
      )}
      {label}
    </button>
  );
}

/** Puts a new picture or video where the cursor is, as a block of its own, and moves the cursor after it. */
function insertMedia(editor: Editor, media: StoryMedia, atEnd: boolean) {
  const { doc, selection } = editor.state;
  const { $from, $to } = selection;
  let range: number | { from: number; to: number };

  if (atEnd) {
    const last = doc.lastChild;
    // In place of an empty last line.
    range = last?.type.name === "paragraph" && last.content.size === 0 ? { from: doc.content.size - last.nodeSize, to: doc.content.size } : doc.content.size;
  } else if ($from.depth === 0) {
    // A picture or video is chosen: the new one goes after it.
    range = $to.pos;
  } else if ($from.depth > 1) {
    // Inside a list, quote or table: after the whole of it.
    range = $from.after(1);
  } else if ($from.parent.content.size === 0) {
    range = { from: $from.before(1), to: $from.after(1) };
  } else if ($from.parentOffset === 0) {
    range = $from.before(1);
  } else if ($from.parentOffset === $from.parent.content.size) {
    range = $from.after(1);
  } else {
    // In the middle of a paragraph, which is split around it.
    range = $from.pos;
  }

  editor
    .chain()
    .focus()
    .insertContentAt(range, { type: "media", attrs: { ...media } })
    .command(({ tr }) => {
      let after = tr.doc.content.size;

      tr.doc.forEach((node, offset) => {
        if (node.type.name === "media" && node.attrs.src === media.src && offset >= (typeof range === "number" ? range : range.from) - 1) {
          after = Math.min(after, offset + node.nodeSize);
        }
      });

      if (after === tr.doc.content.size) {
        // Somewhere to go on writing.
        tr.insert(after, tr.doc.type.schema.nodes.paragraph.create());
      }

      tr.setSelection(Selection.near(tr.doc.resolve(after), 1));

      return true;
    })
    .scrollIntoView()
    .run();
}

/**
 * The story text, written as it will look: a toolbar that formats it, and pictures and videos that are chosen in
 * the media window and arranged by clicking them. It is saved as the plain text the API reads.
 */
export function ArticleEditor({ initialBody }: { initialBody: string }) {
  const initial = useMemo(() => initialBody.replace(/\r\n/g, "\n"), [initialBody]);
  /** The saved story as the editor would write it: until something changes, the text is kept exactly as it was. */
  const unchanged = useMemo(() => serializeStory(parseStory(initial)), [initial]);
  const [body, setBody] = useState(initial);
  const [view, setView] = useState<"write" | "preview">("write");
  const [open, setOpen] = useState<OpenMedia | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [preview, setPreview] = useState<{ blocks?: ArticleBlock[]; error?: string }>({});
  const [loading, startPreview] = useTransition();
  const cropAt = useRef(0);

  const editor = useEditor({
    // The page is first drawn on the server, where there is no editor.
    immediatelyRender: false,
    extensions: storyExtensions(MediaNode.extend({ addNodeView: () => ReactNodeViewRenderer(StoryMediaView) })),
    content: parseStory(initial),
    editorProps: {
      attributes: { class: "story-editor", role: "textbox", "aria-multiline": "true", "aria-label": "Article Content" },
      // The website has no line breaks inside a paragraph.
      transformPastedHTML: (html) => html.replace(/<br\s*\/?>/gi, " "),
    },
    onUpdate: ({ editor }) => {
      const next = serializeStory(editor.getJSON());
      setBody(next === unchanged ? initial : next);
      setMissing(false);
    },
    onFocus: () => setEngaged(true),
  });

  const state = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor && {
        h1: editor.isActive("heading", { level: 1 }),
        h2: editor.isActive("heading", { level: 2 }),
        bold: editor.isActive("bold"),
        italic: editor.isActive("italic"),
        underline: editor.isActive("underline"),
        bulletList: editor.isActive("bulletList"),
        orderedList: editor.isActive("orderedList"),
        link: editor.isActive("link"),
        quote: editor.isActive("blockquote"),
        table: editor.isActive("table"),
        empty: editor.isEmpty,
        undo: editor.can().undo(),
        redo: editor.can().redo(),
      },
  });

  // A cropped picture is a new file: it takes the place of the one that was cut.
  const crop = useImageCrop((from, to) => {
    editor
      ?.chain()
      .command(({ tr }) => {
        const node = tr.doc.nodeAt(cropAt.current);

        if (node?.type.name !== "media" || node.attrs.src !== from) {
          return false;
        }

        tr.setNodeMarkup(cropAt.current, undefined, { ...node.attrs, src: to });

        return true;
      })
      .setNodeSelection(cropAt.current)
      .run();
  });

  const actions: MediaActions = {
    engaged,
    edit: (position, media) => setOpen({ media, position }),
    crop: (position, src) => {
      cropAt.current = position;
      crop.open(src);
    },
    cropping: crop.opening,
    notice: crop.notice,
  };

  const save = (media: StoryMedia) => {
    if (!editor || !open) {
      return;
    }

    setOpen(null);
    setView("write");
    const { position } = open;

    // After the window has closed, so the editor can take the cursor back.
    requestAnimationFrame(() => {
      if (position === undefined) {
        // Until the text has been clicked into, new media goes to its end.
        insertMedia(editor, media, !engaged);
      } else {
        editor
          .chain()
          .focus()
          .command(({ tr }) => {
            tr.setNodeMarkup(position, undefined, { ...media });

            return true;
          })
          .setNodeSelection(position)
          .run();
      }
    });
  };

  const addMedia = (kind: MediaKind, embedOnly = false) => {
    crop.clearNotice();
    setOpen({ media: emptyMedia(kind), embedOnly });
  };

  const applyAddress = () => {
    const typed = address?.trim();

    if (!editor || !typed) {
      return;
    }

    const href = mediaAddress(/^(https?:\/\/|\/)/i.test(typed) ? typed : `https://${typed}`);

    if (editor.state.selection.empty && !editor.isActive("link")) {
      // Nothing chosen: the address itself becomes the linked words.
      editor.chain().focus().insertContent({ type: "text", text: typed, marks: [{ type: "link", attrs: { href } }] }).run();
    } else {
      editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    }

    setAddress(null);
  };

  const showPreview = () => {
    setView("preview");
    setAddress(null);
    setPreview({});
    startPreview(async () => setPreview(await previewArticleAction(body)));
  };

  const format = () => editor!.chain().focus();
  // The state of the text is only known after its first change; until then no button counts as pressed.
  const off = !editor;

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs leading-4 font-semibold text-ink">Article Content *</span>
        <div role="group" aria-label="Editor view" className="flex gap-1">
          {(["write", "preview"] as const).map((entry) => (
            <button
              key={entry}
              type="button"
              aria-pressed={view === entry}
              onClick={() => (entry === "preview" ? showPreview() : setView("write"))}
              className={cn("rounded-md px-3 py-1.5 text-xs leading-4 font-semibold transition-colors", view === entry ? "bg-ink text-white" : "text-charade hover:bg-surface")}
            >
              {entry === "write" ? "Write" : "Preview"}
            </button>
          ))}
        </div>
      </div>

      <div className={cn("relative rounded-md border focus-within:border-ink", missing ? "border-live" : "border-line")}>
        {view === "write" && (
          <div role="toolbar" aria-label="Formatting" className="rounded-t-md border-b border-line bg-surface px-3 py-2">
            <div className="flex flex-wrap gap-1">
              <ToolButton label="H1" glyph="H₁" active={state?.h1} disabled={off} onClick={() => format().toggleHeading({ level: 1 }).run()} />
              <ToolButton label="H2" glyph="H₂" active={state?.h2} disabled={off} onClick={() => format().toggleHeading({ level: 2 }).run()} />
              <ToolButton label="Bold" glyph="B" active={state?.bold} disabled={off} onClick={() => format().toggleBold().run()} />
              <ToolButton label="Italic" glyph="I" active={state?.italic} disabled={off} onClick={() => format().toggleItalic().run()} />
              <ToolButton label="U" glyph="U" active={state?.underline} disabled={off} onClick={() => format().toggleUnderline().run()} />
              <ToolButton label="List" glyph="•" active={state?.bulletList} disabled={off} onClick={() => format().toggleBulletList().run()} />
              <ToolButton label="Ordered" glyph="1." active={state?.orderedList} disabled={off} onClick={() => format().toggleOrderedList().run()} />
              <ToolButton label="Link" glyph="↗" active={state?.link} disabled={off} onClick={() => setAddress((current) => (current === null ? String(editor?.getAttributes("link").href ?? "") : null))} />
              <ToolButton label="Quote" glyph="“" active={state?.quote} disabled={off} onClick={() => format().toggleBlockquote().run()} />
              <ToolButton label="Image" glyph="▣" disabled={off} onClick={() => addMedia("image")} />
              <ToolButton label="Video" glyph="▶" disabled={off} onClick={() => addMedia("video")} />
              <ToolButton label="Embed" glyph="</>" disabled={off} onClick={() => addMedia("video", true)} />
              <ToolButton label="Table" glyph="▦" disabled={off || state?.table} onClick={() => format().insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run()} />
              <ToolButton label="Undo" glyph="↶" disabled={off || !state?.undo} onClick={() => format().undo().run()} />
              <ToolButton label="Redo" glyph="↷" disabled={off || !state?.redo} onClick={() => format().redo().run()} />
            </div>

            {state?.table && (
              <div role="group" aria-label="Table" className="mt-2 flex flex-wrap items-center gap-1 border-t border-line pt-2">
                <span className="px-2 text-[11px] leading-4 font-bold text-muted uppercase">Table</span>
                <ToolButton label="Add row" onClick={() => format().addRowAfter().run()} />
                <ToolButton label="Add column" onClick={() => format().addColumnAfter().run()} />
                <ToolButton label="Delete row" onClick={() => format().deleteRow().run()} />
                <ToolButton label="Delete column" onClick={() => format().deleteColumn().run()} />
                <ToolButton label="Delete table" onClick={() => format().deleteTable().run()} />
              </div>
            )}

            {address !== null && (
              <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-line pt-2">
                <TextInput
                  type="text"
                  autoFocus
                  aria-label="Link address"
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  // Enter adds the link; it must not save the article.
                  onKeyDown={(event) => event.key === "Enter" && (event.preventDefault(), applyAddress())}
                  placeholder="https://…"
                  className="h-8 min-w-[180px] flex-1 bg-white"
                />
                <button type="button" onClick={applyAddress} disabled={!address.trim()} className={primaryButtonClass("h-8 px-3 text-xs disabled:cursor-not-allowed disabled:opacity-40")}>
                  Add link
                </button>
                {state?.link && (
                  <button
                    type="button"
                    onClick={() => {
                      format().extendMarkRange("link").unsetLink().run();
                      setAddress(null);
                    }}
                    className={secondaryButtonClass("h-8 px-3 text-xs")}
                  >
                    Remove link
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* The editor stays on the page while the preview shows, so nothing is lost. */}
        <div className={cn("@container relative max-h-[70vh] min-h-[330px] cursor-text overflow-y-auto", view === "preview" && "hidden")} onClick={(event) => event.target === event.currentTarget && editor?.commands.focus("end")}>
          {editor && (state ? state.empty : !initial.trim()) && (
            <p aria-hidden="true" className="pointer-events-none absolute inset-x-4 top-4 text-[13px] leading-6 text-muted">
              Write your story here. Use the toolbar to format headings, lists, links, quotes and tables, and to add images, videos and embedded tweets, YouTube videos or Instagram posts.
            </p>
          )}
          {!editor && (
            <p role="status" className="px-4 py-4 text-xs text-muted">
              Loading the editor…
            </p>
          )}
          <MediaActionsContext.Provider value={actions}>
            <EditorContent editor={editor} />
          </MediaActionsContext.Provider>
        </div>

        {view === "preview" && (
          <div className="min-h-[330px] px-4 py-5" aria-live="polite">
            {preview.error ? (
              <p role="alert" className="text-xs text-live">
                {preview.error}
              </p>
            ) : !preview.blocks || loading ? (
              <p role="status" className="text-xs text-muted">
                Making the preview…
              </p>
            ) : preview.blocks.length === 0 ? (
              <p className="text-xs text-muted">Nothing to preview yet.</p>
            ) : (
              <ArticleBlocks blocks={preview.blocks} title="" />
            )}
          </div>
        )}

        {/* Carries the story in the form, and stops an empty one from being sent. */}
        <textarea
          name="body"
          required
          value={body}
          onChange={() => {}}
          tabIndex={-1}
          aria-hidden="true"
          onInvalid={(event) => {
            event.preventDefault();
            setView("write");
            setMissing(true);
            editor?.commands.focus();
          }}
          className="sr-only"
        />
      </div>

      {missing && (
        <p role="alert" className="mt-2 text-xs text-live">
          Write the story before saving it.
        </p>
      )}
      <p className="mt-2 text-[11px] leading-4 text-muted">Click an image or video to move, resize, crop, edit or remove it.</p>

      {open && <MediaDialog media={open.media} embedOnly={open.embedOnly} onSave={save} onClose={() => setOpen(null)} />}
      {crop.dialog && createPortal(crop.dialog, document.body)}
    </div>
  );
}
