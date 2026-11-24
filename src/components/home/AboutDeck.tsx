"use client";

import { useEffect, useRef, useState } from "react";

/* "A bit about me" as a deck you scroll through. The section holds still while you scroll
   past it: the big title on the left (the hero's type), with a numbered index of the cards;
   on the right the cards lie in a loose stack, a little scattered like a pile of sketches.
   Scrolling lifts the front card up and away (tipping back as it goes) and the next one
   settles to the front, full size, so every card gets its moment, readable. The index shows
   where you are and takes you to any card. With reduced motion the cards simply swap. */

type Item = { id: string; label: string; short: string; node: React.ReactNode };

// how each card lies in the pile behind the front one: a small turn each, alternating
const SCATTER = [0, -2.4, 2.1, -1.6, 2.8, -2];
const STEP = 0.8; // screens of scrolling per card

export function AboutDeck({ items, title, line }: { items: Item[]; title: string; line: string }) {
  const n = items.length;
  const ref = useRef<HTMLElement>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const cards = Array.from(el.querySelectorAll<HTMLElement>(".deck-card"));
    const bar = el.querySelector<HTMLElement>(".deck-progress i");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, shown = -1;
    const paint = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const run = r.height - window.innerHeight;
      const t = Math.min(1, Math.max(0, -r.top / Math.max(1, run)));
      // where the deck is, in cards (0 = the first at the front); with reduced motion, whole cards
      let p = t * (n - 1);
      if (still) p = Math.round(p);
      cards.forEach((c, i) => {
        const d = i - p;
        let y = 0, s = 1, rot = SCATTER[i % SCATTER.length], tilt = 0, o = 1;
        if (d < 0) {
          // leaving: up and away, tipping back, turning a little, fading at the end
          const k = Math.min(1, -d);
          y = -k * 118;
          tilt = k * 26;
          rot = rot * (1 - k) - k * 7;
          s = 1 - k * 0.04;
          o = 1 - Math.max(0, k - 0.55) / 0.45;
        } else {
          // waiting in the pile: a little lower and smaller the further back, its own turn
          const k = Math.min(d, 3);
          y = k * 3.2;
          s = 1 - k * 0.055;
          rot = rot * Math.min(1, d);
          o = d > 3 ? Math.max(0, 1 - (d - 3)) : 1;
        }
        c.style.transform = `translate3d(0, ${y.toFixed(2)}%, 0) rotateX(${tilt.toFixed(2)}deg) rotate(${rot.toFixed(2)}deg) scale(${s.toFixed(4)})`;
        c.style.opacity = o.toFixed(3);
        c.style.zIndex = String(n - i);
        c.style.visibility = o < 0.01 ? "hidden" : "visible";
        c.inert = Math.abs(d) > 0.5;
      });
      if (bar) bar.style.transform = `scaleX(${t.toFixed(4)})`;
      const front = Math.min(n - 1, Math.max(0, Math.round(p)));
      if (front !== shown) {
        shown = front;
        setNow(front);
      }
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
  }, [n]);

  // the index takes you to a card: scroll to where that card is at the front
  const go = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const run = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + (run * i) / (n - 1), behavior: "smooth" });
  };

  return (
    <section ref={ref} id="about" className="deck" aria-labelledby="deck-title" style={{ "--n": n, "--step": STEP } as React.CSSProperties}>
      <div className="deck-sticky">
        <div className="deck-words">
          <h2 id="deck-title" className="deck-title">{title}</h2>
          <p className="deck-line">{line}</p>
          <ol className="deck-index">
            {items.map((it, i) => (
              <li key={it.id}>
                <button type="button" aria-current={i === now ? "true" : undefined} onClick={() => go(i)}>
                  <span className="deck-num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="deck-name">{it.short}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="deck-progress" aria-hidden="true">
            <i />
          </div>
        </div>
        <div className="deck-stage">
          {items.map((it, i) => (
            <article key={it.id} className="deck-card" aria-label={it.label}>
              <div className="about-ring-content deck-content">{it.node}</div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
