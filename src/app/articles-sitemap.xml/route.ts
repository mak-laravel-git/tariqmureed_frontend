import { sitemapXml, xmlResponse } from "@/lib/sitemaps";

/** /articles-sitemap.xml */
export async function GET(): Promise<Response> {
  return xmlResponse(await sitemapXml("articles"), 30);
}
