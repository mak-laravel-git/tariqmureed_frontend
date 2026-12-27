import { sitemapXml, xmlResponse } from "@/lib/sitemaps";

/** /videos-sitemap.xml */
export async function GET(): Promise<Response> {
  return xmlResponse(await sitemapXml("videos"), 30);
}
