import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Container } from "@/components/ui/Container";
import Link from "@/components/ui/Link";
import { JsonLd } from "@/components/seo/JsonLd";
import { VideoPlayer } from "@/components/news/ArticleBlocks";
import { TimeAgo } from "@/components/ui/TimeAgo";
import { headingBar } from "@/components/ui/headingBar";
import { getVideo } from "@/lib/api/endpoints";
import type { Video } from "@/lib/api/types";
import { isVideoFile, videoEmbed } from "@/lib/video";
import { absoluteUrl, breadcrumbSchema, getSiteUrl, profileMetadata } from "@/lib/seo";
import { cn } from "@/lib/cn";

export async function generateMetadata(props: PageProps<"/videos/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const video = await getVideo(slug);

  if (!video) {
    return {};
  }

  return profileMetadata({
    path: `/videos/${video.slug}`,
    keywords: [video.title, `${video.category} video`, "cricket video"],
    title: video.title,
    description: video.description || `${video.title}. Watch ${video.category.toLowerCase()} video from TMN Sport.`,
    image: video.thumbnail,
  });
}

/** "4:32" as the ISO 8601 length search engines read: PT4M32S. */
function isoDuration(clock: string): string | undefined {
  const parts = clock.split(":").map(Number);

  if (parts.length < 2 || parts.length > 3 || parts.some((part) => !Number.isInteger(part) || part < 0)) {
    return undefined;
  }

  const [hours, minutes, seconds] = parts.length === 3 ? parts : [0, ...parts];

  return `PT${hours ? `${hours}H` : ""}${minutes}M${seconds}S`;
}

/** The VideoObject that lets a search engine list the video in its video results. */
function structuredData(video: Video, site: string): Record<string, unknown> {
  const embed = video.url && !isVideoFile(video.url) ? videoEmbed(video.url) : null;

  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: video.title,
    description: video.description || `${video.title}. ${video.category} video from TMN Sport.`,
    thumbnailUrl: [absoluteUrl(site, video.thumbnail)],
    uploadDate: video.publishedAt,
    duration: isoDuration(video.duration),
    ...(video.url && isVideoFile(video.url) ? { contentUrl: video.url } : {}),
    ...(embed ? { embedUrl: embed.src } : {}),
    url: absoluteUrl(site, `/videos/${video.slug}`),
  };
}

async function VideoView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const video = await getVideo(slug);

  if (!video) {
    notFound();
  }

  const site = await getSiteUrl();
  const player = video.url ? <VideoPlayer block={{ type: "video", text: "", src: video.url, embed: false }} /> : null;

  return (
    <Container className="py-10">
      <Link href="/videos" className="text-xs font-bold tracking-[0.6px] text-[#d08700] uppercase hover:underline">
        ← All videos
      </Link>

      <JsonLd data={structuredData(video, site)} />
      <JsonLd data={breadcrumbSchema(site, [{ name: "Home", path: "/" }, { name: "Videos", path: "/videos" }, { name: video.title, path: `/videos/${video.slug}` }])} />

      <div className="mx-auto mt-6 max-w-[960px]">
        {player ?? (
          <p className="rounded-[4px] border border-[#e4e4e7] bg-white px-5 py-14 text-center text-sm text-[#71717b]">
            {video.url ? (
              <>
                This video cannot be played here.{" "}
                <a href={video.url} target="_blank" rel="noopener noreferrer" className="font-bold text-[#d08700] hover:underline">
                  Watch it on the original site
                </a>
              </>
            ) : (
              "This video is not available right now."
            )}
          </p>
        )}
      </div>

      <div className="max-w-[768px] pt-8">
        <p className="text-[10px] leading-[15px] font-black tracking-[1.5px] text-[#d08700] uppercase">{video.category}</p>
        <h1 className={cn(headingBar, "mt-3 text-[36px] leading-10 font-bold text-[#09090b]")}>{video.title}</h1>
        <p className="pt-3 text-sm leading-5 text-[#71717b]">
          {video.duration} · {video.views} views · Published <TimeAgo iso={video.publishedAt} />
        </p>
        {video.description && <p className="pt-6 text-base leading-7 text-[#52525c]">{video.description}</p>}
      </div>
    </Container>
  );
}

export default function VideoPage(props: PageProps<"/videos/[slug]">) {
  return (
    <Suspense fallback={<div role="status" aria-label="Loading video" className="min-h-[800px]" />}>
      <VideoView params={props.params} />
    </Suspense>
  );
}
