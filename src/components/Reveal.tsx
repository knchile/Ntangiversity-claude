"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Fades and slides a section into view the first time it crosses into the
 * viewport, giving the homepage a sense of forward motion as you scroll
 * instead of every section just being present at once. Pure CSS handles the
 * actual transition (`.reveal` / `.reveal.is-visible` in globals.css) — this
 * component only toggles one class via IntersectionObserver, and unobserves
 * immediately once triggered so it never fights the user's scroll again.
 * Respects prefers-reduced-motion via the CSS media query in globals.css.
 */
export function Reveal({
  children,
  delayMs = 0,
  className = "",
}: {
  children: ReactNode;
  delayMs?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          const id = setTimeout(() => el.classList.add("is-visible"), delayMs);
          observer.unobserve(el);
          return () => clearTimeout(id);
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [delayMs]);

  return (
    <div ref={ref} className={`reveal ${className}`}>
      {children}
    </div>
  );
}
