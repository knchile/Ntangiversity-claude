"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Keeps a server-rendered page's data current without a hard page reload —
 * a plain `<meta httpEquiv="refresh">` reloads the whole document, which
 * resets scroll position and wipes any in-progress form input (e.g. a
 * half-typed chat reply). `router.refresh()` re-fetches the server
 * component tree in place instead.
 */
export function AutoRefresh({ intervalMs }: { intervalMs: number }) {
  const router = useRouter();

  useEffect(() => {
    const id = setInterval(() => router.refresh(), intervalMs);
    return () => clearInterval(id);
  }, [router, intervalMs]);

  return null;
}
