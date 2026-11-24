"use client";

import { useEffect, useRef } from "react";

/* A result figure (10 or more; a small one like "1 in 3" would only flick) ("+38%", "−24%", "≈ 91 000 €", "1 in 3") that counts up once, the first
   time it comes into view: only its first number moves, the signs and words around it stay.
   Digits are tabular so nothing shifts while it counts. With reduced motion, or a figure
   without a number, it simply shows. */
export function CountUp({ value, className = "" }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    const m = value.match(/\d[\d  ,]*\d|\d/);
    if (!el || !m || parseInt(m[0].replace(/\D/g, ""), 10) < 10 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const raw = m![0];
    const target = parseInt(raw.replace(/\D/g, ""), 10);
    const group = raw.match(/[  ,]/)?.[0]; // keep the figure's own thousands separator
    const fmt = (n: number) => {
      const s = String(n);
      return group ? s.replace(/\B(?=(\d{3})+(?!\d))/g, group) : s;
    };
    const before = value.slice(0, m.index), after = value.slice((m.index ?? 0) + raw.length);
    const show = (n: number) => (el.textContent = before + fmt(n) + after);
    show(0);
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now(), dur = 1400;
        const step = (t: number) => {
          const k = Math.min(1, (t - t0) / dur);
          show(Math.round(target * (1 - Math.pow(2, -10 * k)))); // fast, then settling (expo out)
          if (k < 1) raf = requestAnimationFrame(step);
          else show(target);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value]);

  return (
    <span className={className}>
      <span className="sr-only">{value}</span>
      <span ref={ref} aria-hidden="true">
        {value}
      </span>
    </span>
  );
}
