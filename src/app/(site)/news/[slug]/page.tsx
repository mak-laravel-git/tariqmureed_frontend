import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AuthorLink } from "@/components/news/AuthorLink";
import { NewsCard } from "@/components/news/NewsCard";
import { renderInline, videoEmbedUrl } from "@/components/news/RichText";
import { AdSlot } from "@/components/ui/AdSlot";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Container } from "@/components/ui/Container";
import { CountryName } from "@/components/ui/CountryName";
import Link from "@/components/ui/Link";
import { LoadError } from "@/components/ui/LoadError";
import { Photo } from "@/components/ui/Photo";
import { ShareButton } from "@/components/ui/ShareButton";
import { JsonLd } from "@/components/seo/JsonLd";
import { headingBar } from "@/components/ui/headingBar";
import { getArticle, getSeo } from "@/lib/api/endpoints";
import type { ArticleBlock } from "@/lib/api/types";
import { formatPublishedDate } from "@/lib/format";
import { breadcrumbSchema, fitDescription, fitTitle, keywords, resolveSiteUrl, robotsFor, sharingMetadata } from "@/lib/seo";
import { cn } from "@/lib/cn";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function Block({ block, title }: { block: ArticleBlock; title: string }) {
  switch (block.type) {
    case "lead":
      return (
        <p className="text-lg leading-[30px] font-semibold text-[#18181b] md:text-xl md:leading-[33px]">{renderInline(block.text)}</p>
      );
    case "heading":
      return (
        <h2 className={cn(headingBar, "text-2xl leading-9 font-bold text-[#09090b] md:text-[28px] md:leading-[51.8px]")}>{renderInline(block.text)}</h2>
      );
    case "quote":
      return (
        <blockquote className="border-l-4 border-[#facc15] py-2 pl-6 text-xl leading-8 font-extrabold text-[#18181b] md:text-2xl md:leading-[34.8px]">
          {renderInline(block.text)}
        </blockquote>
      );
    case "list": {
      const Tag = block.ordered ? "ol" : "ul";

      return (
        <Tag className={`flex flex-col gap-2 pl-6 text-base leading-[30px] text-[#3f3f46] md:text-[16.8px] ${block.ordered ? "list-decimal" : "list-disc"}`}>
          {(block.items ?? []).map((item, index) => (
            <li key={index}>{renderInline(item)}</li>
          ))}
        </Tag>
      );
    }
    case "image":
      return block.src ? (
        <figure className="flex flex-col gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- editors may link any image host */}
          <img src={block.src} alt={block.text || title} title={block.text || title} className="h-auto w-full rounded-lg" loading="lazy" />
          {block.text && <figcaption className="text-sm text-[#71717b]">{block.text}</figcaption>}
        </figure>
      ) : null;
    case "video": {
      const embed = block.src ? videoEmbedUrl(block.src) : null;

      return embed ? (
        <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
          <iframe src={embed} title="Video" allowFullScreen loading="lazy" className="absolute inset-0 size-full" />
        </div>
      ) : block.src ? (
        <a href={block.src} title="Watch the video" className="font-semibold underline decoration-[#facc15] underline-offset-4">
          Watch the video
        </a>
      ) : null;
    }
    case "table":
      return (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[15px] text-[#3f3f46]">
            <tbody>
              {(block.rows ?? []).map((row, rowIndex) => (
                <tr key={rowIndex} className="border-b border-[#e4e4e7]">
                  {row.map((cell, cellIndex) =>
                    rowIndex === 0 ? (
                      <th key={cellIndex} className="px-3 py-2 font-bold text-[#09090b]">
                        {renderInline(cell)}
                      </th>
                    ) : (
                      <td key={cellIndex} className="px-3 py-2">
                        {renderInline(cell)}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    default:
      return (
        <p className="text-base leading-[30px] text-[#3f3f46] md:text-[16.8px] md:leading-[31.08px]">{renderInline(block.text)}</p>
      );
  }
}

/** More pictures for the story: opens each one full size in a new tab. */
function Gallery({ images, title }: { images: string[]; title: string }) {
  return (
    <section aria-label="Photo gallery" className="mt-10">
      <h2 className={cn(headingBar, "text-sm leading-5 font-black tracking-[0.7px] text-[#09090b] uppercase")}>Photo gallery</h2>
      <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
        {images.map((src, index) => (
          <li key={src} className={images.length % 3 === 1 && index === 0 ? "col-span-2 md:col-span-3" : undefined}>
            <a
              href={src}
              title={`${title}, photo ${index + 1} of ${images.length}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group block overflow-hidden rounded-lg bg-[#f4f4f5]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- editors may link any image host */}
              <img
                src={src}
                alt={`${title}, photo ${index + 1} of ${images.length}`}
                title={`${title}, photo ${index + 1} of ${images.length}`}
                loading="lazy"
                className="aspect-[3/2] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function ArticleContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // undefined: the request failed. null: there is no such story.
  const article = await getArticle(slug).catch(() => undefined);

  if (article === null) {
    notFound();
  }

  if (!article) {
    return <LoadError what="story" back={{ href: "/news", label: "Latest news" }} />;
  }

  return (
    <Container className="pt-8 pb-16">
      <Breadcrumbs
        variant="article"
        items={[
          { label: "News", href: "/news" },
          ...article.breadcrumb.map((label) => ({ label })),
        ]}
      />

      <header className="mt-10">
        <div className="flex pt-[3px]">
          <span className="inline-flex items-center rounded-[4px] bg-brand px-2.5 py-1 text-[10px] leading-[15px] font-black tracking-[1.5px] text-black uppercase">
            <CountryName name={article.category} className="gap-1.5" />
          </span>
        </div>
        <h1 className={cn(headingBar, "mt-5 text-[34px] leading-[1.1] font-bold text-[#09090b] sm:text-5xl lg:text-[60px] lg:leading-[63px]")}>
          {article.title}
        </h1>
        {article.subtitle && <p className="mt-6 text-lg leading-8 text-[#52525c]">{article.subtitle}</p>}

        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-y border-[#e4e4e7] py-4">
          <div className="flex items-center gap-4">
            {/* Decoration only: the name stands beside it. Without a photo the initials stand in. */}
            <span
              aria-hidden="true"
              className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand text-xs leading-4 font-black text-[#09090b]"
            >
              {article.author.avatar ? (
                // Unoptimized: an editor may give the address of a picture on any host.
                <Image src={article.author.avatar} alt={article.author.name} title={article.author.name} fill unoptimized sizes="36px" className="object-cover" />
              ) : (
                initials(article.author.name)
              )}
            </span>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-xs leading-4">
              <AuthorLink author={article.author} className="font-bold text-[#09090b]" />
              <span className="text-[#9f9fa9]">
                Published {formatPublishedDate(article.publishedAt)} · {article.readMinutes} min read
              </span>
            </p>
          </div>
          <ShareButton title={article.title} />
        </div>
      </header>

      <figure className="mt-8">
        <div className="relative aspect-[1320/560] overflow-hidden rounded-lg">
          <Photo
            src={article.image}
            alt={article.imageAlt || article.title}
            priority
            sizes="(min-width: 1320px) 1320px, 100vw"
          />
        </div>
        {article.caption && <figcaption className="text-xs leading-4 text-[#71717b]">{article.caption}</figcaption>}
      </figure>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="min-w-0">
          <div className="flex flex-col [&>*+*]:mt-6 [&>*+blockquote]:mt-10 [&>*+h2]:mt-10 [&>blockquote+*]:mt-10 [&>h2+*]:mt-4">
            {article.blocks.map((block, index) => (
              <Block key={index} block={block} title={article.title} />
            ))}
          </div>

          {article.gallery && article.gallery.length > 0 && <Gallery images={article.gallery} title={article.title} />}

          {article.tags.length > 0 && (
            <ul className="mt-10 flex flex-wrap gap-2" aria-label="Tags">
              {article.tags.map((tag) => (
                <li key={tag}>
                  <Link
                    href={`/search?q=${encodeURIComponent(tag)}`}
                    className="block rounded-[4px] border border-[#e4e4e7] bg-white px-3 py-2 text-xs leading-4 font-bold text-[#3f3f46] transition-colors hover:border-[#09090b] hover:bg-[#09090b] hover:text-white"
                  >
                    {tag}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside aria-label="Related" className="flex min-w-0 flex-col lg:self-start">
          <AdSlot placement="article-sidebar" />

          <section className="pt-8">
            <h2 className={cn(headingBar, "text-sm leading-5 font-black tracking-[0.7px] text-[#09090b] uppercase")}>Related stories</h2>
            <div className="mt-4 flex flex-col">
              {article.related.map((related) => (
                <div key={related.id} className="border-b border-line pt-3 pb-3 first:pt-0 last:border-b-0 last:pb-0">
                  <NewsCard article={related} compact />
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </Container>
  );
}

/** Search and sharing details written in the dashboard's SEO section; the story's own title and summary fill the gaps. */
export async function generateMetadata(props: PageProps<"/news/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const article = await getArticle(slug).catch(() => null);

  if (!article) {
    return {};
  }

  const seo = await getSeo();
  const title = article.seoTitle || article.title;
  const description = fitDescription(
    article.seoDescription || article.subtitle || article.excerpt,
    article.excerpt,
    `Read the full story by ${article.author.name} on TMN Sport.`,
  );
  const image = article.socialImage || article.image;
  const path = `/news/${article.slug}`;
  const share = sharingMetadata(seo, { title, description, image, path, type: "article" });

  return {
    title: fitTitle(seo, [title]),
    description,
    keywords: keywords(...article.tags, article.category, "cricket news"),
    authors: [{ name: article.author.name }],
    alternates: { canonical: path },
    ...share,
    openGraph: {
      ...share.openGraph,
      type: "article",
      publishedTime: article.publishedAt,
      authors: [article.author.name],
      section: article.category,
      tags: article.tags,
    },
    robots: robotsFor(seo, article.noindex),
  };
}

/** NewsArticle structured data: lets Google show the story in Top Stories and rich results. */
async function ArticleJsonLd({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [article, seo] = await Promise.all([getArticle(slug).catch(() => null), getSeo()]);

  if (!article || article.noindex) {
    return null;
  }

  const site = resolveSiteUrl(seo);
  const absolute = (address: string): string => (address.startsWith("http") ? address : `${site}${address}`);

  return (
    <>
    <JsonLd
      data={breadcrumbSchema(site, [
        { name: "Home", path: "/" },
        { name: "News", path: "/news" },
        { name: article.title, path: `/news/${article.slug}` },
      ])}
    />
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "NewsArticle",
        mainEntityOfPage: { "@type": "WebPage", "@id": `${site}/news/${article.slug}` },
        headline: (article.seoTitle || article.title).slice(0, 110),
        description: article.seoDescription || article.subtitle || article.excerpt,
        image: [absolute(article.socialImage || article.image)],
        datePublished: article.publishedAt,
        dateModified: article.updatedAt || article.publishedAt,
        articleSection: article.category,
        keywords: article.tags.join(", "),
        author: {
          "@type": "Person",
          name: article.author.name,
          ...(article.author.hasProfile === false ? {} : { url: `${site}/writers/${article.author.slug}` }),
        },
        publisher: {
          "@type": "Organization",
          name: seo.settings.websiteName || "TMN Sport",
          logo: { "@type": "ImageObject", url: `${site}/images/brand/logo.png` },
        },
      }}
    />
    </>
  );
}

export default function ArticlePage(props: PageProps<"/news/[slug]">) {
  return (
    <Suspense fallback={<div role="status" aria-label="Loading article" className="min-h-[1200px]" />}>
      <ArticleJsonLd params={props.params} />
      <ArticleContent params={props.params} />
    </Suspense>
  );
}
