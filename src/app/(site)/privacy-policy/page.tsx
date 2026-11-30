import type { Metadata } from "next";
import { Suspense } from "react";

import { LegalPageView } from "@/components/legal/LegalPageView";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/privacy-policy", {
    title: "Privacy Policy and Your Data",
    description: "Read how TMN Sport collects and uses information, which cookies and advertising services the website uses, and the privacy choices you have.",
  });
}

export default function PrivacyPolicyPage() {
  return (
    <Suspense fallback={<div role="status" aria-label="Loading" className="min-h-[640px]" />}>
      <LegalPageView slug="privacy-policy" />
    </Suspense>
  );
}
