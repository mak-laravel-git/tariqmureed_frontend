import { AuthorLink } from "@/components/news/AuthorLink";
import Link from "@/components/ui/Link";
import { Photo } from "@/components/ui/Photo";
import { TimeAgo } from "@/components/ui/TimeAgo";
import type { Article } from "@/lib/api/types";

export function CategoryLabel({ children }: { children: string }) {
  return (
    <p className="text-xs leading-[15px] font-black tracking-[1.6px] text-brand capitalize">{children}</p>
  );
}

/** Image-led story tile used in the news grid and the "Related stories" sidebar. */
export function NewsCard({ article, compact = false }: { article: Article; compact?: boolean }) {
  return (
    // Compact tiles are a small square thumbnail beside the text on phones, where a wide picture would take up the
    // whole screen, and a wide picture above the text in the narrow sidebar of wide screens.
    <article className={compact ? "group flex items-start gap-3 lg:block" : "group"}>
      <Link
        href={`/news/${article.slug}`}
        aria-label={article.title}
        className={`relative block overflow-hidden rounded-[4px] bg-[#e4e4e7] ${compact ? "size-20 shrink-0 lg:aspect-[240/84] lg:size-auto" : "aspect-[419/270]"}`}
      >
        <Photo
          src={article.image}
          alt={article.imageAlt || article.title}
          sizes={compact ? "(min-width: 1024px) 260px, 80px" : "(min-width: 1320px) 480px, (min-width: 768px) 45vw, 100vw"}
          className="transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </Link>

      <div className={compact ? "min-w-0 flex-1 lg:mt-3" : "mt-4"}>
        <CategoryLabel>{article.category}</CategoryLabel>
        <h3
          className={
            compact
              ? "mt-1 text-sm leading-[17.5px] font-extrabold text-[#09090b] lg:mt-2"
              : "mt-2 text-lg leading-[22.5px] font-extrabold text-[#09090b]"
          }
        >
          <Link href={`/news/${article.slug}`} className="hover:underline">
            {article.title}
          </Link>
        </h3>
        <p
          className={compact ? "mt-2 text-xs leading-4 text-[#71717b] lg:mt-3" : "mt-3 text-xs leading-4 text-[#71717b]"}
        >
          <TimeAgo iso={article.publishedAt} /> · By <AuthorLink author={article.author} />
        </p>
      </div>
    </article>
  );
}
