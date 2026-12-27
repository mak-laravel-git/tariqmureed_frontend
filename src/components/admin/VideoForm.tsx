"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";

import { listMediaAction, resolveVideoLinkAction, saveRecordAction } from "@/app/admin/actions";
import type { AdminRecord, FormState, MediaAsset } from "@/lib/admin/types";
import { cropRatios } from "@/lib/admin/crop";
import { isShortVideoLink, isVideoFile, videoEmbed } from "@/lib/video";

import { Card, Field, FormMessage, primaryButtonClass, secondaryButtonClass, SelectInput, TextArea, TextInput } from "./AdminUi";
import { ImageField } from "./ImageField";
import { LocalDateTimeInput } from "./LocalDateTimeInput";
import { VideoUpload } from "./VideoUpload";

const initialState: FormState = { status: "idle", message: "" };

/** The categories on offer; any other name may be typed. */
const CATEGORIES = ["Highlights", "Interviews", "Analysis", "Features", "Match Reports", "Behind the Scenes"];

type Source = "file" | "link";

/** "272" seconds as "4:32", "3725" as "1:02:05". */
function clock(totalSeconds: number): string {
  const whole = Math.round(totalSeconds);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const seconds = String(whole % 60).padStart(2, "0");

  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${minutes}:${seconds}`;
}

/** The length of a video file, read from the file itself; null when the browser cannot tell. */
function readDuration(address: string): Promise<string | null> {
  return new Promise((resolve) => {
    const probe = document.createElement("video");
    const finish = (value: string | null) => {
      probe.removeAttribute("src");
      probe.load();
      resolve(value);
    };

    probe.preload = "metadata";
    probe.onloadedmetadata = () => finish(Number.isFinite(probe.duration) && probe.duration > 0 ? clock(probe.duration) : null);
    probe.onerror = () => finish(null);
    window.setTimeout(() => finish(null), 8000);
    probe.src = address;
  });
}

function Toggle({ name, label, defaultChecked }: { name: string; label: string; defaultChecked: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-[13px] text-charade">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className="relative h-[22px] w-[40px] rounded-full bg-[#e4e4e7] transition-colors peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-ink after:absolute after:top-[2px] after:left-[2px] after:size-[18px] after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-[18px]" />
      {label}
    </label>
  );
}

/** What the visitor will see for the chosen video: the file's own player, or the video site's frame. */
function Preview({ source, url }: { source: Source; url: string }) {
  if (!url) {
    return null;
  }

  if (source === "file") {
    return isVideoFile(url) ? (
      <video src={`${url}#t=0.1`} controls preload="metadata" playsInline className="aspect-video w-full max-w-[480px] rounded-lg bg-black" />
    ) : null;
  }

  const embed = videoEmbed(url);

  return embed ? (
    <iframe
      src={embed.src}
      title="Video preview"
      loading="lazy"
      sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
      allow="fullscreen; picture-in-picture"
      className="aspect-video w-full max-w-[480px] rounded-lg bg-black"
    />
  ) : (
    <p className="text-xs text-muted">This address will be shown as a link: it is not one the website can play inside the page.</p>
  );
}

/** Create or edit one video: a file from the media library (uploaded here or chosen) or the link of a video site. */
export function VideoForm({ record, cancelHref, media = [] }: { record?: AdminRecord; cancelHref: string; media?: MediaAsset[] }) {
  const [state, action, pending] = useActionState(saveRecordAction.bind(null, "videos", record?.id ?? null), initialState);
  const [source, setSource] = useState<Source>(record?.source === "link" ? "link" : "file");
  const [url, setUrl] = useState(record?.url ?? "");
  const [duration, setDuration] = useState(record?.duration ?? "");
  const [library, setLibrary] = useState<MediaAsset[] | null>(null);
  const [browsing, setBrowsing] = useState(false);
  const [message, setMessage] = useState("");
  const [resolving, setResolving] = useState(false);
  const durationInput = useRef<HTMLInputElement>(null);

  /** A video file was uploaded or chosen: use it, and fill in its length when the field is still empty. */
  const chooseFile = async (asset: MediaAsset) => {
    if (!asset.url) {
      return;
    }

    setUrl(asset.url);
    setBrowsing(false);
    setMessage("");

    if (!durationInput.current?.value) {
      const found = await readDuration(asset.url);

      if (found) {
        setDuration(found);
      }
    }
  };

  const openLibrary = async () => {
    setBrowsing(true);

    if (library === null) {
      const result = await listMediaAction("video");

      if (result.error) {
        setMessage(result.error);
      }

      setLibrary(result.assets ?? []);
    }
  };

  /** Facebook and TikTok share links are short: look up where they lead so the page can play them. */
  const settleLink = async () => {
    const typed = url.trim();

    if (source !== "link" || !isShortVideoLink(typed)) {
      return;
    }

    setResolving(true);
    const result = await resolveVideoLinkAction(typed);
    setResolving(false);

    if (result.url) {
      setUrl(result.url);
      setMessage("");
    } else {
      setMessage(result.error ?? "This link could not be opened. Paste the video's full address.");
    }
  };

  const changeSource = (next: Source) => {
    if (next !== source) {
      setSource(next);
      setUrl("");
      setMessage("");
    }
  };

  const savedStatus = record?.rawStatus ?? record?.status;

  return (
    <Card className="p-5">
      <form action={action} className="flex max-w-[722px] flex-col gap-5">
        <Field label="Title">
          <TextInput name="title" required maxLength={150} defaultValue={record?.title} placeholder="What the video shows" />
        </Field>

        <Field label="Category">
          <TextInput name="subtitle" required maxLength={60} list="video-categories" defaultValue={record?.subtitle ?? "Highlights"} />
          <datalist id="video-categories">
            {CATEGORIES.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </Field>

        <fieldset className="flex flex-col gap-3">
          <legend className="pb-1 text-[13px] font-semibold text-charade">Video</legend>
          <input type="hidden" name="source" value={source} />
          <input type="hidden" name="url" value={url} />

          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Where the video comes from">
            {(
              [
                ["file", "Upload a file"],
                ["link", "Paste a link"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={source === value}
                onClick={() => changeSource(value)}
                className={`rounded-full border px-4 py-1.5 text-xs leading-5 transition-colors ${
                  source === value ? "border-ink bg-ink text-white" : "border-line bg-white text-charade hover:border-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {source === "file" ? (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-start gap-3">
                <VideoUpload onUploaded={(asset) => void chooseFile(asset)} />
                <button type="button" onClick={() => void openLibrary()} className={secondaryButtonClass("h-9 px-3 text-xs")}>
                  Choose from the library
                </button>
              </div>

              {browsing && (
                <div className="max-h-64 overflow-y-auto rounded-lg border border-line bg-white">
                  {library === null ? (
                    <p className="px-4 py-6 text-center text-xs text-muted">Loading…</p>
                  ) : library.length === 0 ? (
                    <p className="px-4 py-6 text-center text-xs text-muted">No videos in the library yet. Upload one above.</p>
                  ) : (
                    <ul>
                      {library.map((asset) => (
                        <li key={asset.id} className="border-b border-line last:border-b-0">
                          <button type="button" onClick={() => void chooseFile(asset)} className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-[13px] hover:bg-surface">
                            <span className="min-w-0 truncate font-semibold text-charade">{asset.title}</span>
                            <span className="shrink-0 text-[11px] text-muted">{asset.meta}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {url ? <p className="text-[11px] leading-4 break-all text-muted">Selected: {decodeURIComponent(url.split("/").pop() ?? url)}</p> : <p className="text-[11px] leading-4 text-muted">No video selected yet.</p>}
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              <TextInput
                type="url"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                onBlur={() => void settleLink()}
                placeholder="https://www.youtube.com/watch?v=…"
                aria-label="Video link"
              />
              <p className="text-[11px] leading-4 text-muted">
                YouTube, Vimeo, Facebook, Instagram, TikTok, X, Dailymotion, Streamable and Google Drive links. {resolving ? "Looking up the link…" : ""}
              </p>
            </div>
          )}

          <Preview source={source} url={url} />
          {message && (
            <p role="alert" className="text-xs text-live">
              {message}
            </p>
          )}
        </fieldset>

        <Field label="Length">
          <TextInput
            ref={durationInput}
            name="duration"
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
            inputMode="numeric"
            pattern="\d{1,2}(:\d{2}){1,2}"
            title="Minutes and seconds, for example 4:32"
            placeholder="4:32"
            className="w-32"
          />
          <p className="pt-1 text-[11px] leading-4 text-muted">Minutes and seconds. Filled in for you when you upload a file; type it for a link.</p>
        </Field>

        <ImageField
          name="image"
          label="Cover picture"
          initial={record?.image}
          media={media}
          cropRatio={cropRatios.category}
          hint="Optional. A YouTube link uses YouTube's own picture when this is empty. Otherwise a general picture is shown."
        />

        <Field label="Description">
          <TextArea name="notes" defaultValue={record?.notes ?? ""} placeholder="A short text about the video. It is shown under the player and in search results." className="min-h-[120px]" maxLength={5000} />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Status">
            <SelectInput name="status" defaultValue={savedStatus ?? "Published"}>
              <option>Published</option>
              <option>Draft</option>
              <option>Archived</option>
            </SelectInput>
          </Field>
          <Field label="Publish at">
            <LocalDateTimeInput name="publishAt" defaultIso={record?.publishAt} />
            <p className="pt-1 text-[11px] leading-4 text-muted">Leave empty to publish now. A later time keeps the video hidden until then.</p>
          </Field>
        </div>

        <Toggle name="featured" label="Feature this video at the top of the Videos page" defaultChecked={record?.featured ?? false} />

        <FormMessage status={state.status} message={state.message} />

        <div className="flex gap-2.5">
          <button type="submit" disabled={pending || !url} className={primaryButtonClass()}>
            {pending ? "Saving…" : "Save video"}
          </button>
          <Link href={cancelHref} className={secondaryButtonClass()}>
            Cancel
          </Link>
        </div>
      </form>
    </Card>
  );
}
