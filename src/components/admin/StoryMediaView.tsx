"use client";

import { type NodeViewProps, NodeViewWrapper } from "@tiptap/react";
import { createContext, type MouseEvent, useContext } from "react";

import { isVideoFile, placement, VideoPlayer } from "@/components/news/ArticleBlocks";
import { videoEmbedUrl } from "@/components/news/RichText";
import type { StoryMedia } from "@/lib/admin/article-media";
import type { MediaAlign, MediaSize } from "@/lib/api/types";
import { cn } from "@/lib/cn";

/** What the editor does for a chosen picture or video. */
export interface MediaActions {
  /** Whether the text has been clicked into. Until then a picture at its start is not shown as chosen. */
  engaged: boolean;
  /** Opens the media window for the block at this place in the document. */
  edit: (position: number, media: StoryMedia) => void;
  /** Opens the crop window for the picture at this place. */
  crop: (position: number, src: string) => void;
  cropping: boolean;
  /** Why the last picture could not be cropped. */
  notice: string;
}

export const MediaActionsContext = createContext<MediaActions | null>(null);

const positions: { value: MediaAlign; label: string }[] = [
  { value: "left", label: "Left" },
  { value: "center", label: "Middle" },
  { value: "right", label: "Right" },
];

const sizes: { value: MediaSize; label: string }[] = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "full", label: "Full" },
];

/** A button that leaves the picture chosen when pressed. */
function Option({ label, active, className, disabled, onClick }: { label: string; active?: boolean; className?: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(event: MouseEvent) => event.preventDefault()}
      onClick={onClick}
      className={cn("h-6 rounded px-1.5 text-[11px] leading-4 font-semibold disabled:cursor-not-allowed disabled:opacity-40", active ? "bg-gold" : "enabled:hover:bg-surface", className ?? "text-ink")}
    >
      {label}
    </button>
  );
}

/** A picture or video inside the editor, placed as on the website, with its options on top while it is chosen. */
export function StoryMediaView({ node, selected, updateAttributes, deleteNode, getPos }: NodeViewProps) {
  const actions = useContext(MediaActionsContext) as MediaActions;
  const media = node.attrs as StoryMedia;
  const image = media.kind === "image";
  const playable = Boolean(videoEmbedUrl(media.src)) || isVideoFile(media.src);
  const uploadedVideo = !image && isVideoFile(media.src) && !videoEmbedUrl(media.src);

  const chosen = selected && actions.engaged;
  const position = () => getPos() ?? 0;

  const align = (value: MediaAlign) =>
    // Text cannot run beside a full-width picture, so left and right start at half width.
    updateAttributes({ align: value, size: value !== "center" && media.size === "full" ? "medium" : media.size });

  return (
    <NodeViewWrapper className={cn("relative", placement(media))}>
      {chosen && (
        // Stays in view while a tall picture is scrolled past.
        <div contentEditable={false} className="sticky top-1 z-20 h-0">
          <div
            role="toolbar"
            aria-label={`${image ? "Image" : "Video"} options`}
            className={cn(
              "absolute top-1 flex w-max max-w-[min(29rem,calc(100cqw-2.5rem))] flex-wrap items-center gap-x-1.5 gap-y-1 rounded-md border border-line bg-white p-1 shadow-lg",
              media.align === "right" ? "right-1" : media.align === "left" ? "left-1" : "left-1/2 -translate-x-1/2",
            )}
          >
            <div role="group" aria-label="Position" className="flex flex-wrap gap-0.5">
              {positions.map((option) => (
                <Option key={option.value} label={option.label} active={media.align === option.value} onClick={() => align(option.value)} />
              ))}
            </div>
            <div role="group" aria-label="Size" className="flex flex-wrap gap-0.5 border-l border-line pl-1.5">
              {sizes.map((option) => (
                <Option key={option.value} label={option.label} active={media.size === option.value} disabled={option.value === "full" && media.align !== "center"} onClick={() => updateAttributes({ size: option.value })} />
              ))}
            </div>
            <div className="flex flex-wrap gap-0.5 border-l border-line pl-1.5">
              {image && <Option label={actions.cropping ? "Opening…" : "Crop"} disabled={actions.cropping} onClick={() => actions.crop(position(), media.src)} />}
              {/* A video is cropped in the media window. */}
              {uploadedVideo && <Option label="Crop" onClick={() => actions.edit(position(), media)} />}
              <Option label="Edit" onClick={() => actions.edit(position(), media)} />
              <Option label="Remove" className="text-live" onClick={deleteNode} />
            </div>
            {actions.notice && (
              <p role="status" className="w-full px-1 text-[11px] leading-4 text-muted">
                {actions.notice}
              </p>
            )}
          </div>
        </div>
      )}

      <figure data-drag-handle className={cn("flex cursor-pointer flex-col gap-2 rounded-lg", chosen && "outline-3 outline-offset-2 outline-gold")}>
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element -- editors may link any image host
          <img src={media.src} alt={media.alt} draggable={false} className="h-auto w-full rounded-lg" />
        ) : playable ? (
          // A click chooses the video here; it is played in the preview and on the website.
          <div className="pointer-events-none">
            <VideoPlayer block={{ type: "video", text: "", src: media.src, ratio: media.ratio ?? undefined, focus: media.focus }} />
          </div>
        ) : (
          <div className="rounded-lg border border-line bg-surface px-3 py-6 text-center text-xs break-all text-muted">Video link: {media.src}</div>
        )}
        {image && media.alt && <figcaption className="text-sm text-[#71717b]">{media.alt}</figcaption>}
      </figure>
    </NodeViewWrapper>
  );
}
