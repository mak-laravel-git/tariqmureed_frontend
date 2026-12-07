"use client";

import { type ChangeEvent, useRef, useState } from "react";

import type { MediaAsset } from "@/lib/admin/types";

import { primaryButtonClass } from "./AdminUi";

const MAX_BYTES = 100 * 1024 * 1024;

/** An "Upload video" button with its progress; hands the new library entry to `onUploaded`. */
export function VideoUpload({ onUploaded }: { onUploaded: (asset: MediaAsset) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");

  const upload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    if (file.size > MAX_BYTES) {
      setError("Videos must be 100 MB or smaller.");

      return;
    }

    const form = new FormData();
    form.set("file", file);
    setError("");
    setProgress(0);

    // XMLHttpRequest, because it tells how much has been sent.
    const request = new XMLHttpRequest();
    request.open("POST", "/api/admin/media/video");
    request.responseType = "json";
    request.upload.onprogress = (state) => state.lengthComputable && setProgress(Math.round((state.loaded / state.total) * 100));
    request.onerror = () => {
      setProgress(null);
      setError("The video could not be uploaded. Check your connection and try again.");
    };
    request.onload = () => {
      setProgress(null);
      const body = request.response as { data?: MediaAsset; message?: string } | null;

      if (request.status === 201 && body?.data) {
        onUploaded(body.data);
      } else {
        setError(body?.message ?? "The video could not be uploaded.");
      }
    };
    request.send(form);
  };

  return (
    <div className="flex flex-col items-start gap-2">
      <button type="button" onClick={() => input.current?.click()} disabled={progress !== null} className={primaryButtonClass("h-9 px-3 text-xs")}>
        {progress === null ? "Upload video" : progress < 100 ? `Uploading… ${progress}%` : "Saving…"}
      </button>
      <input ref={input} type="file" accept="video/mp4,video/webm,video/quicktime,video/x-m4v,.mov,.m4v" onChange={upload} className="sr-only" tabIndex={-1} aria-label="Upload a video file" />
      {progress !== null && <progress value={progress} max={100} aria-label="Upload progress" className="h-1.5 w-48 accent-[#fed402]" />}
      <p className="text-[11px] leading-4 text-muted">MP4, WebM, MOV or M4V, 100 MB at most.</p>
      {error && (
        <p role="alert" className="text-xs text-live">
          {error}
        </p>
      )}
    </div>
  );
}
