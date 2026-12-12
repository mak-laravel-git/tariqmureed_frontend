import { Suspense } from "react";

import { siteWidth } from "@/components/ui/Container";
import { getPublicSettings } from "@/lib/api/endpoints";
import { cn } from "@/lib/cn";
import { visibleSocialLinks, type SocialKey } from "@/lib/site";

import { ThemeToggle } from "./ThemeToggle";
import { TodayDate } from "./TodayDate";

/** The icons the narrow bar has room for. */
const topBarKeys: SocialKey[] = ["socialX", "socialFacebook", "socialInstagram", "socialYoutube"];

async function SocialNav() {
  const links = visibleSocialLinks(await getPublicSettings()).filter((link) => topBarKeys.includes(link.key));

  if (links.length === 0) {
    return null;
  }

  return (
    <nav aria-label="TMN Sport social media" className="flex items-center gap-5">
      <span aria-hidden="true" className="hidden h-3 w-px bg-white/20 sm:block" />
      <ul className="flex items-center gap-3">
        {links.map((link) => (
          <li key={link.label}>
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={link.label}
              title={link.label}
              className="text-xs leading-[18px] text-white/50 transition-colors hover:text-white"
            >
              {link.label === "Instagram" ? "in" : link.glyph}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Dark utility bar above the header: date and social links. */
export function TopBar() {
  return (
    <div className="border-b border-tuna bg-ink">
      <div className={cn(siteWidth, "flex h-9 items-center justify-between gap-6")}>
        <TodayDate className="text-xs leading-[18px] text-white/50" />

        <div className="flex items-center gap-4">
          <Suspense fallback={null}>
            <SocialNav />
          </Suspense>
          <ThemeToggle className="flex size-6 cursor-pointer items-center justify-center rounded-full text-white/60 transition-colors hover:text-white" />
        </div>
      </div>
    </div>
  );
}
