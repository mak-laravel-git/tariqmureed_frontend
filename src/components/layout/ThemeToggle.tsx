"use client";

import { useCallback } from "react";

import { THEME_STORAGE_KEY } from "@/lib/theme";

/** Switches between the light and the dark theme and remembers the choice. Both icons are drawn; the theme shows one. */
export function ThemeToggle({ className }: { className?: string }) {
  const toggle = useCallback(() => {
    const root = document.documentElement;
    const dark = !root.classList.contains("dark");

    root.classList.toggle("dark", dark);

    try {
      localStorage.setItem(THEME_STORAGE_KEY, dark ? "dark" : "light");
    } catch {
      // Private mode: the theme still changes, it is just not remembered.
    }
  }, []);

  return (
    <button type="button" onClick={toggle} aria-label="Switch between light and dark theme" title="Light / dark theme" className={className}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 [html.dark_&]:hidden" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
      </svg>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="hidden size-4 [html.dark_&]:block" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    </button>
  );
}
