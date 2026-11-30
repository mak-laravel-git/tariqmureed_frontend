"use client";

import { type ReactNode, useLayoutEffect, useState } from "react";

/**
 * Keeps only the page being read in the document. Next.js otherwise keeps the pages visited before it, hidden, and
 * SEO tools then count their headings, pictures and links as this page's. A page that is left is taken out, and built
 * again when the visitor comes back to it.
 *
 * Used by the template.tsx files: one for every folder whose pages take each other's place.
 */
export default function PageWhileShown({ children }: { children: ReactNode }) {
  const [left, setLeft] = useState(false);

  // The clean-up runs when Next.js hides the page, and the effect again when it shows it.
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- brings a returning page back before it is painted
    setLeft(false);

    return () => setLeft(true);
  }, []);

  return left ? null : children;
}
