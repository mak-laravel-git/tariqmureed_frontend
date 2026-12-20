import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Page not found" };

/**
 * The page a missing story, match, player, team, series or writer is answered with (see proxy.ts). It is built in advance, so unlike a story page that finds
 * out while loading, it is sent with the status 404.
 */
export default function MissingStoryPage(): never {
  notFound();
}
