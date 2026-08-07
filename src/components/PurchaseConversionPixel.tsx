"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

/**
 * Fires the Meta Pixel's Purchase conversion event once, the moment a
 * visitor lands on a real success page after paying — course enrollment
 * (?justEnrolled=1) or a Pro subscription going active (?proActive=1),
 * both carrying &value=<amount actually charged>. Without this, the pixel
 * only ever reports PageView, which gives Facebook's ad delivery nothing
 * to actually optimize toward.
 *
 * Deliberately does NOT clean the query params off the URL after firing.
 * An earlier version used router.replace()/history.replaceState() for
 * that, but touching browser history here races with Next.js's own
 * server-action-driven redirect that got the visitor to this page in the
 * first place — confirmed to intermittently break navigation outright in
 * local testing. sessionStorage (keyed by the full path + query, so a
 * second distinct purchase later in the same tab still fires) is the
 * dedup mechanism instead: a refresh on this exact URL won't double-count.
 */
export function PurchaseConversionPixel({ triggerParam }: { triggerParam: "justEnrolled" | "proActive" }) {
  const searchParams = useSearchParams();
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return;
    if (searchParams.get(triggerParam) !== "1") return;
    const value = Number(searchParams.get("value") ?? 0);

    const dedupeKey = `ntv_pixel_purchase_${window.location.pathname}${window.location.search}`;
    if (window.sessionStorage.getItem(dedupeKey)) return;

    fired.current = true;
    window.sessionStorage.setItem(dedupeKey, "1");
    if (typeof window.fbq === "function") {
      window.fbq("track", "Purchase", { value, currency: "ZMW" });
    }
  }, [searchParams, triggerParam]);

  return null;
}
