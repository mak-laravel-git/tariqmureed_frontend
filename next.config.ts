import type { NextConfig } from "next";

/**
 * Remote images served by the Laravel API (e.g. http://localhost:8000/storage/...)
 * are allowed automatically based on the API_URL host. Extra hosts can be listed
 * in IMAGE_HOSTS as a comma separated list (e.g. "cdn.example.com,img.example.com").
 */
function buildRemotePatterns(): NonNullable<NextConfig["images"]>["remotePatterns"] {
  const patterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [];

  const apiUrl = process.env.API_URL;
  if (apiUrl) {
    try {
      const { protocol, hostname, port } = new URL(apiUrl);
      patterns.push({
        protocol: protocol.replace(":", "") as "http" | "https",
        hostname,
        port,
      });
    } catch {
      // Invalid API_URL is reported by the API client at request time.
    }
  }

  // Team, league and player images from the SportMonks cricket data feed.
  patterns.push({ protocol: "https", hostname: "cdn.sportmonks.com" });

  // Uploaded and seeded pictures are saved with the live API address, so a copy of the site that talks to a
  // different API (a local one, for example) must still be allowed to show them.
  patterns.push({ protocol: "https", hostname: "api.tmnsport.com" });

  for (const host of (process.env.IMAGE_HOSTS ?? "").split(",")) {
    const hostname = host.trim();
    if (hostname) {
      patterns.push({ protocol: "https", hostname });
    }
  }

  return patterns;
}

/**
 * Addresses of the earlier WordPress site, which search engines still list. Each is sent permanently to its page on
 * this site, so visitors and search rankings are not lost. The trailing slash is removed by Next.js before these run.
 */
const oldSiteRedirects: { source: string; destination: string }[] = [
  // The old site was also listed from the folder it was built in; the rest of such an address is handled as usual.
  { source: "/website_8a387cd8", destination: "/" },
  { source: "/website_8a387cd8/:path+", destination: "/:path+" },
  { source: "/category/:path*", destination: "/news" },
  { source: "/cricket-news", destination: "/news" },
  { source: "/live-score", destination: "/live-scores" },
  { source: "/cricketer", destination: "/players" },
  { source: "/cricketer_directory", destination: "/players" },
  { source: "/cricketer/:slug", destination: "/players/:slug" },
  { source: "/author/tariqmureed/:path*", destination: "/writers/tariq-mureed" },
  { source: "/author/tmnsportslive/:path*", destination: "/news" },
  { source: "/author/:slug/:path*", destination: "/writers/:slug" },
  { source: "/terms-conditions", destination: "/terms-of-use" },
  { source: "/cookie-policy", destination: "/cookie-preferences" },
  // Old stories lived at the root ("/jay-shah-icc-chair-ipl-expansion-2028"): any root address of four or more
  // hyphenated words is one. A new top-level page must therefore have a shorter name.
  { source: "/:slug([a-z0-9]+(?:-[a-z0-9]+){3,})", destination: "/news/:slug" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  redirects: async () => [
    // One address per page: "www.example.com/x" answers with a permanent redirect to "example.com/x".
    {
      source: "/:path*",
      has: [{ type: "host", value: "www\\.(?<domain>.+)" }],
      destination: "https://:domain/:path*",
      permanent: true,
    },
    ...oldSiteRedirects.map((redirect) => ({ ...redirect, permanent: true })),
  ],
  experimental: {
    // Image uploads from the admin dashboard are sent through a Server Action (default limit: 1 MB).
    // The Laravel API accepts 10 MB per image; the extra room covers the multipart overhead.
    serverActions: { bodySizeLimit: "12mb" },
    proxyClientMaxBodySize: "12mb",
  },
  turbopack: {
    // The Laravel app lives one level up and has its own lockfile; pin the root to this app.
    root: import.meta.dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: buildRemotePatterns(),
    // The local Laravel app runs on localhost, which the image optimizer blocks by default. Production images
    // come from a public hostname, so this stays off there.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
  },
};

export default nextConfig;
