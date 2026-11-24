"use client";

import { useEffect, useRef } from "react";

/* The wall near the end of a case: rows of screens (desktop, tablet, phone) and Studio
   images, edge to edge with no gaps. Each row is a little wider than the window, every item
   at the same height so the row exactly fills it. As you scroll, the rows slide sideways,
   one one way and the next the other, so the wall feels scattered but stays full. On phones
   the rows are much wider than the screen, so the slide carries you across them. With
   reduced motion they stay still, centred. */

type Item = { src: string; alt: string; kind: "desktop" | "tablet" | "phone" | "studio"; ratio?: number };

// width ÷ height of each kind of picture (Studio images are 16:9 unless they say otherwise)
const RATIO = { desktop: 1.6, tablet: 1100 / 1583, phone: 640 / 1385, studio: 16 / 9 };

export function ScreenWall({ rows }: { rows: Item[][] }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rowEls = Array.from(el.querySelectorAll<HTMLElement>(".wall-row"));
    let raf = 0;
    const paint = () => {
      raf = 0;
      const vh = window.innerHeight, vw = document.documentElement.clientWidth;
      rowEls.forEach((r, i) => {
        const b = r.getBoundingClientRect();
        // -1 as the row comes up from the bottom of the screen, +1 as it leaves at the top
        const p = Math.max(-1, Math.min(1, ((vh + b.height) / 2 - (b.top + b.height / 2)) / ((vh + b.height) / 2)));
        const room = Math.max(0, (b.width - vw) / 2) * 0.92; // how far it can slide without showing an edge
        r.style.transform = `translate3d(${(i % 2 ? -1 : 1) * p * room}px,0,0)`;
      });
    };
    const ask = () => (raf ||= requestAnimationFrame(paint));
    paint();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, []);

  return (
    <div ref={ref} className="wall">
      {rows.map((row, i) => {
        const ratios = row.map((it) => it.ratio ?? RATIO[it.kind]);
        const sum = ratios.reduce((a, b) => a + b, 0);
        return (
          <div key={i} className="wall-row" style={{ "--sum": sum, "--n": row.length } as React.CSSProperties}>
            {row.map((it, j) => (
              <figure key={it.src} className={`wall-item wall-${it.kind}`} style={{ "--r": ratios[j] } as React.CSSProperties}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it.src} alt={it.alt} loading="lazy" decoding="async" />
              </figure>
            ))}
          </div>
        );
      })}
    </div>
  );
}
