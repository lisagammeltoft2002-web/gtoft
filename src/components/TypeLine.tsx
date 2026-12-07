"use client";

import { useEffect, useRef, useState } from "react";

/* A line that types itself once, like code being written (no caret). The full text is always in the page (invisible
   underneath), so the line takes its final size from the start and nothing below it moves;
   screen readers read it whole. It types when it first comes into view (or straight away with
   `now`). With reduced motion it shows whole. */

// lines that have typed already: coming back to a page (the router shows it again) they're just there
const typed = new Set<string>();

type Props = { text: string; as?: "h1" | "h2" | "p"; className?: string; id?: string; now?: boolean; speed?: number };

export function TypeLine({ text, as: Tag = "p", className, id, now = false, speed = 42 }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [n, setN] = useState(text.length); // server and first paint: the whole line (no flash of nothing for crawlers)

  useEffect(() => {
    const el = ref.current;
    if (!el || typed.has(text) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0, raf = 0;
    // while the intro plays, the page is hidden: type only once it's in (see Intro)
    const root = document.documentElement;
    const cleanups: (() => void)[] = [];
    const later = (fn: () => void) => {
      if (root.dataset.intro !== "play") return fn();
      const on = () => fn();
      window.addEventListener("intro:done", on, { once: true });
      cleanups.push(() => window.removeEventListener("intro:done", on));
    };
    const run = () => {
      const t0 = performance.now();
      const tick = (t: number) => {
        const k = Math.min(text.length, Math.floor((t - t0) / speed));
        setN(k);
        if (k < text.length) raf = requestAnimationFrame(tick);
        else typed.add(text);
      };
      raf = requestAnimationFrame(tick);
    };
    // hide it (before it's on screen), then type once it's seen
    setN(0);
    if (now) {
      later(() => (timer = window.setTimeout(run, 250)));
      return () => {
        clearTimeout(timer);
        cancelAnimationFrame(raf);
        cleanups.forEach((f) => f());
      };
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        later(() => (timer = window.setTimeout(run, 150)));
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      cleanups.forEach((f) => f());
    };
  }, [text, now, speed]);

  return (
    <Tag ref={ref as never} id={id} className={`type-line ${className ?? ""}`} aria-label={text}>
      <span className="type-line-full" aria-hidden="true">
        {text}
      </span>
      <span className="type-line-typed" aria-hidden="true">
        {text.slice(0, n)}
        {/* the letters still to come hold their places, so a centred line never shifts */}
        <span className="type-line-rest">{text.slice(n)}</span>
      </span>
    </Tag>
  );
}
