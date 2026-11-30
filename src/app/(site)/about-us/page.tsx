import type { Metadata } from "next";
import { Suspense } from "react";

import { LegalPageView } from "@/components/legal/LegalPageView";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/about-us", {
    title: "About Us",
    description: "What TMN Sport covers, who writes it and where its scores and figures come from.",
  });
}

export default function AboutUsPage() {
  return (
    <Suspense fallback={<div role="status" aria-label="Loading" className="min-h-[640px]" />}>
      <LegalPageView slug="about-us" />
    </Suspense>
  );
}
