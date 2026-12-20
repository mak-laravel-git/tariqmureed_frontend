import { sitemapXml, xmlResponse } from "@/lib/sitemaps";

/** /teams-sitemap.xml */
export async function GET(): Promise<Response> {
  return xmlResponse(await sitemapXml("teams"), 30);
}
