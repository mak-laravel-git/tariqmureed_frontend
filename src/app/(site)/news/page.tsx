import type { Metadata } from "next";
import { Suspense } from "react";

import { FeaturedNewsCard } from "@/components/news/FeaturedNewsCard";
import { NewsCard } from "@/components/news/NewsCard";
import { NewsletterForm } from "@/components/news/NewsletterForm";
import { AdSlot } from "@/components/ui/AdSlot";
import { Container } from "@/components/ui/Container";
import Link from "@/components/ui/Link";
import { PageIntro } from "@/components/ui/PageIntro";
import { headingBar } from "@/components/ui/headingBar";
import { getNewsPage } from "@/lib/api/endpoints";
import { firstParam, pageHref, type SearchParams } from "@/lib/url";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/cn";

const PAGE_SIZE = 8;

export async function generateMetadata(props: PageProps<"/news">): Promise<Metadata> {
  const category = firstParam((await props.searchParams).category);
  // A category with nothing in it yet is an empty page: search engines are asked to leave it until it has a story.
  const empty = category
    ? await getNewsPage(category, PAGE_SIZE).then(
        (page) => !page.featured && page.articles.length === 0,
        () => false,
      )
    : false;

  return pageMetadata("/news", {
    title: "Latest Cricket News and Analysis",
    description: "Latest cricket news from TMN Sport: breaking stories, match reports, sharp analysis and original reporting from across the world of cricket.",
    noindex: empty,
  });
}

async function NewsBody({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  // No filter buttons are shown here; the footer's category links still use this.
  const category = firstParam(params.category);
  const requestedLimit = Number(firstParam(params.limit));
  const limit = Number.isFinite(requestedLimit) && requestedLimit >= PAGE_SIZE ? Math.min(requestedLimit, 96) : PAGE_SIZE;

  const page = await getNewsPage(category, limit);
  const hasMore = page.total > page.articles.length;
  const hasStories = page.featured !== null || page.articles.length > 0;

  return (
    <Container className="pt-6 pb-10 md:pb-[74px]">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div>
          {page.featured && <FeaturedNewsCard article={page.featured} />}

          <div className={cn("grid grid-cols-1 gap-8 sm:grid-cols-2", page.featured && "mt-10")}>
            {page.articles.map((article) => (
              <NewsCard key={article.id} article={article} />
            ))}
          </div>

          {!hasStories && (
            <p className="rounded-[4px] border border-line bg-white px-5 py-14 text-center text-sm text-muted">
              {category ? "No stories in this category yet." : "No stories yet."}
            </p>
          )}

          {hasMore && (
            <Link
              href={pageHref(params, { limit: String(limit + PAGE_SIZE) }, undefined, "/news")}
              replace
              scroll={false}
              className="mt-7 flex h-[52px] w-full items-center justify-center rounded-lg border border-[#09090b] text-xs leading-4 font-black tracking-[0.6px] text-[#09090b] uppercase transition-colors hover:bg-[#09090b] hover:text-white"
            >
              Load more stories
            </Link>
          )}
        </div>

        <aside aria-label="Sidebar" className="flex flex-col gap-6 lg:self-start">
          {/* AdSense does not allow advertisements on a page without content. */}
          {hasStories && <AdSlot placement="news-sidebar" />}

          <section className="rounded-lg bg-[#f4f4f5] p-6">
            <h2 className={cn(headingBar, "text-lg leading-7 font-black text-[#09090b]")}>Get Daily Briefing</h2>
            <p className="mt-2 text-sm leading-6 text-[#71717b]">The essential stories, delivered every morning.</p>
            <NewsletterForm />
          </section>
        </aside>
      </div>
    </Container>
  );
}

export default function NewsPage(props: PageProps<"/news">) {
  return (
    <>
      <PageIntro
        title="Latest News"
        description="Breaking stories, sharp analysis and original reporting from across the world of cricket."
      />
      <Suspense fallback={<div role="status" aria-label="Loading news" className="min-h-[900px]" />}>
        <NewsBody searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
