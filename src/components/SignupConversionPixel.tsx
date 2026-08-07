"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

const FIRED_KEY = "ntv_pixel_signup_fired";

/**
 * Fires the Meta Pixel's CompleteRegistration event once, right after a
 * fresh signup (signupAction redirects to /interests?newSignup=1).
 *
 * Deliberately does NOT touch the URL/history to strip the query flag. An
 * earlier version called router.replace()/history.replaceState() here, but
 * that mutates browser history at almost the same moment the interests
 * form's own server-action redirect does — the two raced, and intermittently
 * broke the "continue to dashboard" step outright (confirmed by a 2-in-5
 * failure rate in local repro). sessionStorage is the dedup mechanism
 * instead: a genuine page refresh while ?newSignup=1 is still in the URL
 * won't refire, and nothing here ever risks stepping on Next's navigation.
 */
export function SignupConversionPixel() {
  const searchParams = useSearchParams();
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return;
    if (searchParams.get("newSignup") !== "1") return;
    if (window.sessionStorage.getItem(FIRED_KEY)) return;

    fired.current = true;
    window.sessionStorage.setItem(FIRED_KEY, "1");
    if (typeof window.fbq === "function") {
      window.fbq("track", "CompleteRegistration");
    }
  }, [searchParams]);

  return null;
}
