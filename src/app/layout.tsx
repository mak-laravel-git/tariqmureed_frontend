import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Inter } from "next/font/google";

import { getPublicSettings, getSeo } from "@/lib/api/endpoints";
import { keywords, resolveSiteUrl, sharingMetadata } from "@/lib/seo";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-barlow",
  display: "swap",
});

/**
 * Title format, description, share previews, indexing switch and verification codes from the admin SEO screen.
 * The AdSense publisher ID from Website Settings is also written as a meta tag: it lets AdSense verify the site
 * without loading any Google script, which this site only does once the visitor has allowed advertising.
 */
export async function generateMetadata(): Promise<Metadata> {
  const [seo, { adsenseClientId }] = await Promise.all([getSeo(), getPublicSettings()]);
  const home = seo.pages["/"];
  const title = home?.title || "TMN Sport — Live cricket scores, news, stats and video";
  const description =
    home?.description ||
    "TMN Sport is an independent cricket media house delivering live scores, news, analysis, statistics and video from every major international and franchise competition.";
  const { settings } = seo;

  return {
    metadataBase: new URL(resolveSiteUrl(seo)),
    applicationName: settings.websiteName || "TMN Sport",
    keywords: keywords("cricket", "live cricket scores", "cricket news"),
    authors: [{ name: settings.websiteName || "TMN Sport" }],
    publisher: settings.websiteName || "TMN Sport",
    title: { default: title, template: settings.seoTitleTemplate || "%s | TMN Sport" },
    description,
    ...sharingMetadata(seo, { title, description, image: home?.image }),
    robots: settings.seoIndexing ? undefined : { index: false, follow: false },
    verification: {
      google: settings.seoGoogleVerification || undefined,
      other: settings.seoBingVerification ? { "msvalidate.01": settings.seoBingVerification } : undefined,
    },
    other: /^ca-pub-\d+$/.test(adsenseClientId) ? { "google-adsense-account": adsenseClientId } : undefined,
  };
}

export const viewport: Viewport = {
  themeColor: "#fed402",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${inter.variable} ${barlowCondensed.variable} h-full`}>
      <body suppressHydrationWarning className="flex min-h-full flex-col font-sans text-ink">{children}</body>
    </html>
  );
}
