import { sitemapXml, xmlResponse } from "@/lib/sitemaps";

/** /series-sitemap.xml */
export async function GET(): Promise<Response> {
  return xmlResponse(await sitemapXml("series"), 30);
}
