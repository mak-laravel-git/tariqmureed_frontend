"use client";

import { useRouter } from "next/navigation";

import { VideoUpload } from "./VideoUpload";

/** Upload on the Media Library's Videos tab: the list is loaded again once the video is saved. */
export function LibraryVideoUpload() {
  const router = useRouter();

  return <VideoUpload onUploaded={() => router.replace("/admin/media?type=video&uploaded=1", { scroll: false })} />;
}
