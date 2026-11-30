import type { Metadata } from "next";
import { Suspense } from "react";

import { LegalPageView } from "@/components/legal/LegalPageView";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/contact-us", {
    title: "Contact Us",
    description: "How to reach TMN Sport about stories, corrections, advertising and privacy.",
  });
}

export default function ContactUsPage() {
  return (
    <Suspense fallback={<div role="status" aria-label="Loading" className="min-h-[640px]" />}>
      <LegalPageView slug="contact-us" />
    </Suspense>
  );
}
