import { sitemapXml, xmlResponse } from "@/lib/sitemaps";

/** /players-sitemap.xml */
export async function GET(): Promise<Response> {
  return xmlResponse(await sitemapXml("players"), 30);
}
