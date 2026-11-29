import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

interface ContainerProps {
  children: ReactNode;
  className?: string;
}

/**
 * The site's centred 1320px column, shared by the header, the footer and every page section so their edges line
 * up. The side padding goes only once the screen leaves room beside the column.
 */
export const siteWidth = "mx-auto w-full max-w-site px-4 sm:px-6 min-[1352px]:px-0";

/** Centred content column used by every page section. */
export function Container({ children, className }: ContainerProps) {
  return <div className={cn(siteWidth, className)}>{children}</div>;
}
