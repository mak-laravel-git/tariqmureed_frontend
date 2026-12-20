import { sitemapIndexXml, xmlResponse } from "@/lib/sitemaps";

/** /sitemap.xml: the main index that lists the other sitemap files. */
export async function GET(): Promise<Response> {
  return xmlResponse(await sitemapIndexXml());
}
