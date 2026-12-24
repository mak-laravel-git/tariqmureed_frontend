"use client";

import { type ChangeEvent, useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";

import { listMediaAction, resolveVideoLinkAction, uploadImageAction } from "@/app/admin/actions";
import { ArticleBlocks } from "@/components/news/ArticleBlocks";
import type { StoryMedia } from "@/lib/admin/article-media";
import type { MediaAsset } from "@/lib/admin/types";
import type { ArticleBlock, MediaAlign, MediaSize, VideoRatio } from "@/lib/api/types";
import { isShortVideoLink, isVideoFile, readVideoInput, videoEmbed, type VideoInput } from "@/lib/video";

import { primaryButtonClass, secondaryButtonClass, SelectInput, TextInput } from "./AdminUi";
import { useImageCrop } from "./ImageField";
import { VideoUpload } from "./VideoUpload";

interface MediaDialogProps {
  /** What is being added (an empty address) or edited. */
  media: StoryMedia;
  onSave: (media: StoryMedia) => void;
  onClose: () => void;
  /** Opened from the "Embed" button: only a pasted link or embed code is asked for, not an upload or a library file. */
  embedOnly?: boolean;
}

const positions: { value: MediaAlign; label: string }[] = [
  { value: "left", label: "Left" },
  { value: "center", label: "Middle" },
  { value: "right", label: "Right" },
];

const sizes: { value: MediaSize; label: string }[] = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "full", label: "Full width" },
];

const ratios: VideoRatio[] = ["16:9", "4:3", "1:1", "9:16"];

/** Stands for the story's text in the window's preview, to show how it runs beside the picture. */
const SAMPLE_TEXT =
  "This sample paragraph stands for the text of your story. It shows where the picture or video sits and how the words run around it on a computer screen. On a phone the picture or video always takes the full width, with the text below it.";

function Choices<T extends string>({ label, options, value, onChange, disabled }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (value: T) => void; disabled?: T[] }) {
  return (
    <div role="group" aria-label={label}>
      <span className="mb-2 block text-xs leading-4 font-semibold text-ink">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            disabled={disabled?.includes(option.value)}
            onClick={() => onChange(option.value)}
            // The chosen one is gold.
            className={(option.value === value ? primaryButtonClass : secondaryButtonClass)("h-8 px-3 text-xs disabled:cursor-not-allowed disabled:opacity-40")}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * The editor's media window: first the picture or video is chosen (from the Media Library, by uploading, or by
 * address), then where it stands, how wide it is and how it is cropped.
 */
export function MediaDialog({ media, onSave, onClose, embedOnly = false }: MediaDialogProps) {
  const image = media.kind === "image";
  const noun = image ? "image" : embedOnly ? "embed" : "video";
  const editing = media.src !== "";
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [item, setItem] = useState(media);
  const [picking, setPicking] = useState(!editing);
  const [assets, setAssets] = useState<MediaAsset[] | null>(null);
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [uploading, startUpload] = useTransition();
  // A cropped picture is a new file: it takes the place of the one that was cut.
  const crop = useImageCrop((from, to) => setItem((current) => (current.src === from ? { ...current, src: to } : current)));

  useEffect(() => {
    const element = dialog.current;

    if (element && !element.open) {
      element.showModal();
    }
  }, []);

  useEffect(() => {
    let current = true;

    listMediaAction(media.kind).then((result) => {
      if (current) {
        // Anything uploaded while the list was loading stays first, and is not listed twice.
        setAssets((added) => [...(added ?? []), ...(result.assets ?? []).filter((asset) => !added?.some((entry) => entry.id === asset.id))]);
        setError(result.error ?? "");
      }
    });

    return () => {
      current = false;
    };
  }, [media.kind]);

  const choose = (src: string, { embed = false, ratio = null }: Partial<Omit<VideoInput, "src">> = {}) => {
    setItem((current) => ({ ...current, src, embed, ratio, focus: { x: 50, y: 50 } }));
    setPicking(false);
    setError("");
    crop.clearNotice();
  };

  const applyLink = () => {
    const address = link.trim();

    if (image) {
      if (/^(https?:\/\/|\/)\S+$/i.test(address)) {
        choose(address);
      } else {
        setError("Paste an address that starts with https://");
      }

      return;
    }

    const video = readVideoInput(address, window.location.hostname);

    if (!video) {
      setError("This cannot be played here. Paste a link from YouTube, Vimeo, Facebook, Instagram, TikTok, X, Dailymotion, Streamable or Google Drive, the address of a video file, or another site's embed code (<iframe …>).");

      return;
    }

    if (!isShortVideoLink(video.src)) {
      choose(video.src, video);

      return;
    }

    setError("");

    // The players cannot open a short link, so the server finds the full address first.
    startUpload(async () => {
      const result = await resolveVideoLinkAction(video.src);
      const full = result.url ? readVideoInput(result.url) : null;

      if (full && !isShortVideoLink(full.src)) {
        choose(full.src, full);
      } else {
        setError(result.error ?? "That link could not be opened. Open it in your browser, then copy the full address from there.");
      }
    });
  };

  const uploadImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    const form = new FormData();
    form.set("file", file);
    setError("");

    startUpload(async () => {
      const result = await uploadImageAction(form);

      if (result.asset?.url) {
        setAssets((current) => [result.asset as MediaAsset, ...(current ?? [])]);
        choose(result.asset.url);
      } else {
        setError(result.error ?? "The image could not be uploaded.");
      }
    });
  };

  const align = (value: MediaAlign) =>
    // Text cannot run beside a full-width picture, so left and right start at half width.
    setItem((current) => ({ ...current, align: value, size: value !== "center" && current.size === "full" ? "medium" : current.size }));

  const block: ArticleBlock = {
    type: item.kind,
    text: image ? item.alt : "Video",
    caption: image ? undefined : item.alt,
    credit: item.credit || undefined,
    src: item.src,
    align: item.align,
    size: item.size,
    embed: item.embed,
    ratio: item.ratio ?? undefined,
    focus: item.focus,
  };
  const usable = (assets ?? []).filter((asset) => asset.url);
  const player = image || item.embed ? null : videoEmbed(item.src);
  const uploadedVideo = !image && !item.embed && !player && isVideoFile(item.src);
  /** What the caption goes under: a tweet or Instagram post is not a "video". */
  const subject = image ? "picture" : embedOnly || player?.post ? "post" : "video";

  return createPortal(
    <>
      <dialog
        ref={dialog}
        aria-label={editing ? `Edit ${noun}` : `Add ${noun}`}
        onCancel={(event) => {
          event.preventDefault();
          onClose();
        }}
        className="m-auto max-h-[94vh] w-[min(94vw,880px)] overflow-y-auto rounded-lg bg-white p-0 text-ink shadow-xl backdrop:bg-black/60"
      >
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[15px] leading-5 font-medium">{picking ? (embedOnly ? "Embed a tweet, YouTube video or Instagram post" : `Choose ${image ? "an image" : "a video"}`) : editing ? `Edit ${noun}` : `Add ${noun}`}</h2>
            <button type="button" onClick={onClose} className={secondaryButtonClass("h-8 px-3 text-xs")}>
              Close
            </button>
          </div>

          {picking ? (
            <>
              <div className="flex flex-wrap items-start gap-3">
                {image ? (
                  <>
                    <button type="button" onClick={() => fileInput.current?.click()} disabled={uploading} className={primaryButtonClass("h-9 px-3 text-xs")}>
                      {uploading ? "Uploading…" : "Upload image"}
                    </button>
                    <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={uploadImage} className="sr-only" tabIndex={-1} aria-label="Upload an image file" />
                  </>
                ) : embedOnly ? null : (
                  <VideoUpload
                    onUploaded={(asset) => {
                      setAssets((current) => [asset, ...(current ?? [])]);

                      if (asset.url) {
                        choose(asset.url);
                      }
                    }}
                  />
                )}
                <div className="flex min-w-[240px] flex-1 gap-2">
                  <TextInput
                    type={image ? "url" : "text"}
                    aria-label={image ? "Image address" : "Video link or embed code"}
                    value={link}
                    autoFocus={embedOnly}
                    onChange={(event) => setLink(event.target.value)}
                    onKeyDown={(event) => event.key === "Enter" && (event.preventDefault(), applyLink())}
                    placeholder={image ? "…or paste an image address (https://…)" : embedOnly ? "Paste the post link or its embed code" : "…or paste a video link or embed code"}
                    className="h-9"
                  />
                  <button type="button" onClick={applyLink} disabled={!link.trim() || uploading} className={secondaryButtonClass("h-9 shrink-0 px-3 text-xs disabled:cursor-not-allowed disabled:opacity-40")}>
                    {uploading && !image ? "Checking…" : "Use link"}
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="text-xs text-live">
                  {error}
                </p>
              )}

              {embedOnly && (
                <div className="rounded-md border border-line bg-surface p-3 text-xs leading-5 text-charade">
                  <p className="mb-1.5 font-semibold text-ink">How to embed</p>
                  <ul className="list-disc space-y-1 pl-4">
                    <li>Tweet (X): on the post choose the ••• menu, then Embed post, or just paste the post&apos;s link.</li>
                    <li>YouTube: paste the video link, or the iframe code from Share, then Embed.</li>
                    <li>Instagram: paste the post or reel link, or the embed code from the ••• menu.</li>
                    <li>Facebook, TikTok, Vimeo and other video links work too. Only the address is used; scripts in embed codes are never added to the page.</li>
                  </ul>
                </div>
              )}

              <div className={embedOnly ? "hidden" : "rounded-md border border-line bg-surface p-3"}>
                <p className="mb-2.5 text-xs leading-4 font-semibold text-ink">Media Library</p>
                {assets === null ? (
                  <p role="status" className="py-8 text-center text-xs text-muted">
                    Loading…
                  </p>
                ) : usable.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted">No {noun}s in the Media Library yet. Upload one{image ? "" : ", or paste a link"}.</p>
                ) : (
                  <ul className="grid max-h-[46vh] grid-cols-2 gap-2.5 overflow-y-auto sm:grid-cols-3 lg:grid-cols-4">
                    {usable.map((asset) => (
                      <li key={asset.id}>
                        <button type="button" onClick={() => choose(asset.url as string)} aria-label={`Use ${asset.title}`} className="block w-full overflow-hidden rounded-md border border-line bg-white text-left transition-colors hover:border-ink">
                          <span className="relative block aspect-[1.65] bg-ink/5">
                            {image ? (
                              // eslint-disable-next-line @next/next/no-img-element -- library pictures may be linked from any host
                              <img src={asset.url as string} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
                            ) : (
                              <video src={`${asset.url}#t=0.1`} muted preload="metadata" playsInline className="absolute inset-0 size-full object-cover" />
                            )}
                          </span>
                          <span className="block truncate px-2 py-1.5 text-[11px] leading-4 font-medium text-ink">{asset.title}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="grid gap-5 md:grid-cols-[280px_minmax(0,1fr)]">
                <div className="flex flex-col gap-4">
                  <label className="block">
                    <span className="mb-2 block text-xs leading-4 font-semibold text-ink">Caption (shown under the {subject})</span>
                    <TextInput value={item.alt} maxLength={250} onChange={(event) => setItem((current) => ({ ...current, alt: event.target.value }))} onKeyDown={(event) => event.key === "Enter" && event.preventDefault()} placeholder={`What is in the ${subject}?`} />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-xs leading-4 font-semibold text-ink">Credit (optional)</span>
                    <TextInput value={item.credit} maxLength={150} onChange={(event) => setItem((current) => ({ ...current, credit: event.target.value }))} onKeyDown={(event) => event.key === "Enter" && event.preventDefault()} placeholder={image ? "Photo: ..." : "Video: ..."} />
                  </label>

                  <Choices label="Position" options={positions} value={item.align} onChange={align} />
                  <Choices label="Size" options={sizes} value={item.size} onChange={(size) => setItem((current) => ({ ...current, size }))} disabled={item.align === "center" ? [] : ["full"]} />

                  {image ? (
                    <div>
                      <span className="mb-2 block text-xs leading-4 font-semibold text-ink">Crop</span>
                      <button type="button" onClick={() => crop.open(item.src)} disabled={crop.opening} className={secondaryButtonClass("h-8 px-3 text-xs")}>
                        {crop.opening ? "Opening…" : "Crop image"}
                      </button>
                      {crop.notice && (
                        <p role="status" className="mt-2 text-xs text-muted">
                          {crop.notice}
                        </p>
                      )}
                    </div>
                  ) : uploadedVideo ? (
                    <div className="flex flex-col gap-3">
                      <label className="block">
                        <span className="mb-2 block text-xs leading-4 font-semibold text-ink">Crop shape</span>
                        <SelectInput value={item.ratio ?? ""} onChange={(event) => setItem((current) => ({ ...current, ratio: (event.target.value || null) as VideoRatio | null }))}>
                          <option value="">Original (no crop)</option>
                          {ratios.map((ratio) => (
                            <option key={ratio} value={ratio}>
                              {ratio}
                            </option>
                          ))}
                        </SelectInput>
                      </label>
                      {item.ratio &&
                        (["x", "y"] as const).map((axis) => (
                          <label key={axis} className="block">
                            <span className="mb-1 block text-xs leading-4 font-semibold text-ink">{axis === "x" ? "Part shown: left to right" : "Part shown: top to bottom"}</span>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={item.focus[axis]}
                              onChange={(event) => setItem((current) => ({ ...current, focus: { ...current.focus, [axis]: Number(event.target.value) } }))}
                              className="w-full accent-[#fed402]"
                            />
                          </label>
                        ))}
                      {item.ratio && <p className="text-[11px] leading-4 text-muted">Only what is shown changes; the video file stays as it is.</p>}
                    </div>
                  ) : player?.post ? (
                    <p className="text-[11px] leading-4 text-muted">The post is shown with its own height.</p>
                  ) : (
                    <label className="block">
                      <span className="mb-2 block text-xs leading-4 font-semibold text-ink">Player shape</span>
                      <SelectInput value={item.ratio ?? ""} onChange={(event) => setItem((current) => ({ ...current, ratio: (event.target.value || null) as VideoRatio | null }))}>
                        <option value="">Automatic ({player?.ratio ?? "16:9"})</option>
                        {ratios.map((ratio) => (
                          <option key={ratio} value={ratio}>
                            {ratio}
                          </option>
                        ))}
                      </SelectInput>
                    </label>
                  )}
                </div>

                <div className="min-w-0 rounded-md border border-line p-3">
                  <p className="mb-3 text-[11px] leading-4 font-bold tracking-[0.08em] text-muted uppercase">Preview</p>
                  <ArticleBlocks blocks={[block, { type: "paragraph", text: SAMPLE_TEXT }]} title={item.alt} />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <button type="button" onClick={() => setPicking(true)} className={secondaryButtonClass()}>
                  Change {noun}
                </button>
                <div className="flex flex-wrap gap-2.5">
                  <button type="button" onClick={onClose} className={secondaryButtonClass()}>
                    Cancel
                  </button>
                  <button type="button" onClick={() => onSave(item)} className={primaryButtonClass()}>
                    {editing ? "Save changes" : "Insert into story"}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </dialog>
      {/* Beside the window, not inside it, so closing the crop window leaves this one open. */}
      {crop.dialog}
    </>,
    document.body,
  );
}
