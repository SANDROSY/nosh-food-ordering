"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Fades and slides its content up the first time it scrolls into view.
 * Styling lives in globals.css ([data-reveal]); reduced-motion users see it immediately.
 */
export function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const show = () => {
      el.dataset.visible = "";
    };

    // Already on screen (or no observer support): show right away, don't wait for a scroll.
    const top = el.getBoundingClientRect().top;
    if (typeof IntersectionObserver === "undefined" || top < window.innerHeight) {
      requestAnimationFrame(show); // next frame, so the transition still plays
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          show();
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-reveal=""
      className={className}
      style={{ "--reveal-delay": `${delay}ms` } as React.CSSProperties}
    >
      {children}
    </div>
  );
}
