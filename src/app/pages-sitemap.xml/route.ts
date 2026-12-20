import { sitemapXml, xmlResponse } from "@/lib/sitemaps";

/** /pages-sitemap.xml */
export async function GET(): Promise<Response> {
  return xmlResponse(await sitemapXml("pages"), 30);
}
