import Link from "@/components/ui/Link";
import { TeamBadge } from "@/components/ui/TeamBadge";
import type { DirectoryItem } from "@/lib/api/types";
import { cn } from "@/lib/cn";

function StatusTag({ status }: { status: string }) {
  const active = status.toLowerCase() === "in progress";

  return (
    <span
      className={cn(
        "rounded-[4px] px-2.5 py-1 text-[10px] leading-[15px] font-black tracking-[1.5px] whitespace-nowrap uppercase",
        active ? "bg-brand text-black" : "bg-black text-white",
      )}
    >
      {status}
    </span>
  );
}

/** The series or team card of the directory pages and the home page. */
export function DirectoryCard({ entry, basePath }: { entry: DirectoryItem; basePath: string }) {
  return (
    <Link
      href={`${basePath}/${entry.slug}`}
      className="flex h-full flex-col rounded-[4px] border border-[#e4e4e7] bg-white p-6 transition-shadow hover:shadow-[0_4px_14px_rgba(17,17,17,0.08)]"
    >
      <span className="flex items-start justify-between gap-3">
        <TeamBadge team={{ name: entry.name, shortName: entry.badge, colors: entry.colors, image: entry.image }} size={64} />
        <StatusTag status={entry.status} />
      </span>
      <span className="pt-7 text-xl leading-7 font-black text-[#09090b]">{entry.name}</span>
      <span className="pt-2 text-sm leading-5 text-[#71717b]">{entry.description}</span>
      <span className="flex items-center gap-1 pt-6 text-xs leading-4 font-black tracking-[0.6px] text-[#09090b] uppercase">
        View profile
        <span aria-hidden="true" className="text-base leading-none">
          ›
        </span>
      </span>
    </Link>
  );
}
