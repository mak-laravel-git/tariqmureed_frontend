import type { Metadata } from "next";
import { Suspense } from "react";

import { LegalPageView } from "@/components/legal/LegalPageView";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/about-us", {
    title: "About Our Cricket Website",
    description: "Learn what TMN Sport covers, who writes our cricket news and analysis, and where the live scores and statistics on the website come from.",
  });
}

export default function AboutUsPage() {
  return (
    <Suspense fallback={<div role="status" aria-label="Loading" className="min-h-[640px]" />}>
      <LegalPageView slug="about-us" />
    </Suspense>
  );
}
