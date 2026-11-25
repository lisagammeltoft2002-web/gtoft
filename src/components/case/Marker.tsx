"use client";

import { useEffect, useRef } from "react";

/* The sunflower highlighter: a stroke of yellow drawn behind a key sentence the first time
   it's well on screen, left to right and line by line, like a marker pen. Black words stay
   black on top (yellow is never the words' colour on the light page). With reduced motion
   it's simply there. One per section at most, so it keeps meaning "this matters". */

export function Marker({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.dataset.on = "true";
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        el.dataset.on = "true";
        io.disconnect();
      },
      { rootMargin: "0px 0px -30% 0px", threshold: 0.9 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <mark ref={ref} className="marker">
      {children}
    </mark>
  );
}
