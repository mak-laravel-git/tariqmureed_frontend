import { renderInline, videoEmbedUrl } from "@/components/news/RichText";
import { headingBar } from "@/components/ui/headingBar";
import type { ArticleBlock } from "@/lib/api/types";
import { cn } from "@/lib/cn";

/*
 * The story text of an article, as the website and the editor's preview draw it. Nothing here runs on the server
 * only, so the preview can use it in the browser.
 */

/** A video file the browser can play itself, as opposed to a page such as a YouTube link. */
export function isVideoFile(address: string): boolean {
  return /\.(mp4|webm)(\?.*)?$/i.test(address);
}

/**
 * Where a picture or video stands. Phones always give it the full width; from tablets up, a small or medium one on
 * the left or right lets the text run beside it, and a centred one stands on its own.
 */
export function placement({ align = "center", size = "full" }: Pick<ArticleBlock, "align" | "size">): string {
  if (size === "full") {
    return "clear-both w-full";
  }

  if (align === "center") {
    return cn("clear-both mx-auto w-full", size === "small" ? "sm:w-1/2" : "sm:w-3/4");
  }

  return cn("w-full", align === "left" ? "sm:float-left sm:mr-6 sm:mb-2" : "sm:float-right sm:mb-2 sm:ml-6", size === "small" ? "sm:w-1/3" : "sm:w-1/2");
}

/** The video player for a block: an uploaded file, or a YouTube or Vimeo address. Null for any other address. */
export function VideoPlayer({ block }: { block: ArticleBlock }) {
  const source = block.src ?? "";
  const embed = videoEmbedUrl(source);

  if (embed) {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
        <iframe src={embed} title="Video" allowFullScreen loading="lazy" className="absolute inset-0 size-full" />
      </div>
    );
  }

  if (!isVideoFile(source)) {
    return null;
  }

  // Cropping only changes what is shown: the video fills the chosen shape, with the focus point kept in view.
  const cropped = block.ratio
    ? { aspectRatio: block.ratio.replace(":", " / "), objectFit: "cover" as const, objectPosition: `${block.focus?.x ?? 50}% ${block.focus?.y ?? 50}%` }
    : undefined;

  return (
    // The address keeps the first moment of the video as the still picture shown before it is played.
    <video src={`${source}#t=0.1`} controls preload="metadata" playsInline style={cropped} className="w-full rounded-lg bg-black">
      <a href={source}>Download the video</a>
    </video>
  );
}

/** The words under a picture or video: the caption, then the credit in a lighter colour. */
export function MediaCaption({ caption, credit }: { caption?: string; credit?: string }) {
  if (!caption && !credit) {
    return null;
  }

  return (
    <figcaption className="text-sm text-[#71717b]">
      {caption}
      {credit && <span className={caption ? "pl-1 text-[#a1a1aa]" : undefined}>{credit}</span>}
    </figcaption>
  );
}

function Block({ block, title }: { block: ArticleBlock; title: string }) {
  switch (block.type) {
    case "lead":
      return (
        <p className="text-lg leading-[30px] font-semibold text-[#18181b] md:text-xl md:leading-[33px]">{renderInline(block.text)}</p>
      );
    case "heading":
      return (
        <h2 className={cn(headingBar, "clear-both text-2xl leading-9 font-bold text-[#09090b] md:text-[28px] md:leading-[51.8px]")}>{renderInline(block.text)}</h2>
      );
    case "quote":
      return (
        <blockquote className="clear-both border-l-4 border-[#facc15] py-2 pl-6 text-xl leading-8 font-extrabold text-[#18181b] md:text-2xl md:leading-[34.8px]">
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
        <figure className={cn("flex flex-col gap-2", placement(block))}>
          {/* eslint-disable-next-line @next/next/no-img-element -- editors may link any image host */}
          <img src={block.src} alt={block.text || title} title={block.text || title} className="h-auto w-full rounded-lg" loading="lazy" />
          <MediaCaption caption={block.text} credit={block.credit} />
        </figure>
      ) : null;
    case "video": {
      if (!block.src) {
        return null;
      }

      return videoEmbedUrl(block.src) || isVideoFile(block.src) ? (
        <figure className={cn("flex flex-col gap-2", placement(block))}>
          <VideoPlayer block={block} />
          <MediaCaption caption={block.caption} credit={block.credit} />
        </figure>
      ) : (
        <a href={block.src} title="Watch the video" className="block font-semibold underline decoration-[#facc15] underline-offset-4">
          Watch the video
        </a>
      );
    }
    case "table":
      return (
        <div className="clear-both overflow-x-auto">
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

/** The blocks of a story, one under the other, with the text running beside pictures that stand left or right. */
export function ArticleBlocks({ blocks, title }: { blocks: ArticleBlock[]; title: string }) {
  return (
    // Not a flex column: pictures could not float in one. "flow-root" keeps a last floating picture inside.
    <div className="flow-root [&>*+*]:mt-6 [&>*+blockquote]:mt-10 [&>*+h2]:mt-10 [&>blockquote+*]:mt-10 [&>h2+*]:mt-4">
      {blocks.map((block, index) => (
        <Block key={index} block={block} title={title} />
      ))}
    </div>
  );
}
