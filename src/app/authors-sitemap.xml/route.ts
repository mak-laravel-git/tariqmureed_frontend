import { sitemapXml, xmlResponse } from "@/lib/sitemaps";

/** /authors-sitemap.xml */
export async function GET(): Promise<Response> {
  return xmlResponse(await sitemapXml("authors"), 30);
}
