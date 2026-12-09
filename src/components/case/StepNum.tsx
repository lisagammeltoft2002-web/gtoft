"use client";

import { useEffect, useRef } from "react";

/* A step's number written in the brown middle of a sunflower (the intro's flower; its middle is
   the picture's middle). Just "1", "2": the flower already says it's a step. It unfurls the
   first time its step comes into view (see .step-sun in globals.css). */

// one watcher for every flower on the page
let io: IntersectionObserver | null = null;
const watch = (el: HTMLElement) => {
  io ??= new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        (e.target as HTMLElement).dataset.sun = "in";
        io!.unobserve(e.target);
      }),
    { rootMargin: "0px 0px -12% 0px" },
  );
  io.observe(el);
  return () => io?.unobserve(el);
};

export function StepNum({ n }: { n: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || el.dataset.sun === "in" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.dataset.sun = "wait"; // (only now hidden: without script it simply shows)
    return watch(el);
  }, []);
  return (
    <span ref={ref} className="step-sun" aria-label={`Step ${n}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/home/sunflowers/sf-step.webp" alt="" width={56} height={56} draggable={false} aria-hidden="true" />
      <b aria-hidden="true">{n}</b>
    </span>
  );
}
