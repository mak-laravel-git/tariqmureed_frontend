import type { Metadata } from "next";
import { Suspense } from "react";

import { LegalPageView } from "@/components/legal/LegalPageView";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/contact-us", {
    title: "Contact Our Cricket Newsroom",
    description: "Contact TMN Sport about cricket stories, corrections, news tips, advertising on the website or questions about your privacy and your data.",
  });
}

export default function ContactUsPage() {
  return (
    <Suspense fallback={<div role="status" aria-label="Loading" className="min-h-[640px]" />}>
      <LegalPageView slug="contact-us" />
    </Suspense>
  );
}
