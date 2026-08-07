"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

/**
 * The Meta Pixel's base snippet (in layout.tsx) only fires a PageView on
 * the initial full page load. Next.js App Router navigates between pages
 * client-side without a reload, so without this, every in-app navigation
 * after the first would go completely untracked. Fires one extra PageView
 * per route change, skipping the very first render since the base snippet
 * already covers that one.
 */
export function MetaPixelPageviews() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (typeof window.fbq === "function") {
      window.fbq("track", "PageView");
    }
  }, [pathname, searchParams]);

  return null;
}
