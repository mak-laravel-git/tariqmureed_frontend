"use client";

import { useEffect } from "react";

/** The dashboard has only a light look: takes the site's dark theme off while an admin page is open. */
export function LightThemeOnly() {
  useEffect(() => {
    const root = document.documentElement;
    const wasDark = root.classList.contains("dark");

    root.classList.remove("dark");

    return () => {
      if (wasDark) {
        root.classList.add("dark");
      }
    };
  }, []);

  return null;
}
