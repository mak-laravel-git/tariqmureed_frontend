import { sitemapXml, xmlResponse } from "@/lib/sitemaps";

/** /news-sitemap.xml */
export async function GET(): Promise<Response> {
  return xmlResponse(await sitemapXml("news"), 5);
}
