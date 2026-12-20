import { sitemapXml, xmlResponse } from "@/lib/sitemaps";

/** /matches-sitemap.xml */
export async function GET(): Promise<Response> {
  return xmlResponse(await sitemapXml("matches"), 30);
}
