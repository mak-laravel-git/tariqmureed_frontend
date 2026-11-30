"use client";

import { usePathname } from "next/navigation";

import Link from "@/components/ui/Link";
import { cn } from "@/lib/cn";
import type { NavItem } from "@/lib/site";

import { LiveDot } from "@/components/ui/LiveDot";

interface NavLinksProps {
  items: NavItem[];
  /** Stacked layout used inside the mobile menu. */
  orientation?: "horizontal" | "vertical";
  onNavigate?: () => void;
}

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLinks({ items, orientation = "horizontal", onNavigate }: NavLinksProps) {
  const pathname = usePathname();

  return (
    <ul
      className={cn(
        "flex gap-0.5",
        orientation === "horizontal" ? "items-center" : "flex-col items-stretch",
      )}
    >
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        const [liveLead, ...liveRest] = item.live ? item.label.split(" ") : [];

        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex items-center gap-1.5 rounded-[6px] px-2.5 py-[7.5px] text-[13.5px] leading-[20.25px] font-bold tracking-[0.338px] uppercase transition-colors",
                active ? "text-ink" : "text-charade hover:text-ink",
              )}
            >
              {item.live ? (
                <>
                  {liveLead}
                  <LiveDot size={6} />
                  {liveRest.join(" ")}
                </>
              ) : (
                item.label
              )}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute right-2.5 -bottom-px left-2.5 h-[3px] rounded-full bg-coal"
                />
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
