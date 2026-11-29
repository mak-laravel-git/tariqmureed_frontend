import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { siteWidth } from "@/components/ui/Container";
import { LiveDot } from "@/components/ui/LiveDot";
import { cn } from "@/lib/cn";
import { mainNav } from "@/lib/site";

import { MobileNav } from "./MobileNav";
import { NavLinks } from "./NavLinks";

/** Sticky yellow main navigation bar. */
export function Header() {
  return (
    <header className="sticky top-0 z-40 bg-brand backdrop-blur-[8px]">
      <div className={cn(siteWidth, "relative flex h-[68px] items-center gap-3 sm:h-[72px]")}>
        {/* The picture has a small empty margin of its own, taken back so the letters line up with the page. */}
        <Link href="/" aria-label="TMN Sport home" className="-ml-[3px] shrink-0 sm:-ml-1 xl:-ml-[5px]">
          <Image
            src="/images/brand/logo.png"
            alt="TMN Sport"
            width={196}
            height={65}
            priority
            className="h-[41px] w-[124px] object-contain sm:h-[54px] sm:w-[163px] lg:h-[60px] lg:w-[180px] xl:h-[65px] xl:w-[196px]"
          />
        </Link>

        <nav aria-label="Main navigation" className="hidden pl-6 xl:block">
          <Suspense fallback={<div className="h-[37px] w-[743px]" />}>
            <NavLinks items={mainNav} />
          </Suspense>
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <Link
            href="/search"
            aria-label="Search"
            className="flex size-10 items-center justify-center rounded-[4px] border border-ink text-lg leading-7 text-charade transition-colors hover:bg-ink hover:text-brand"
          >
            <span aria-hidden="true">⌕</span>
          </Link>

          <Link
            href="/live-scores"
            className="flex h-[39.5px] items-center gap-2 rounded-[4px] bg-ink px-3.5 text-[13px] leading-[19.5px] font-bold text-white transition-colors hover:bg-coal"
          >
            <LiveDot size={8} />
            Live
          </Link>

          <MobileNav items={mainNav} />
        </div>
      </div>
    </header>
  );
}
