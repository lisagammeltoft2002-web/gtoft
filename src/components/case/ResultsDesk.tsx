"use client";

import { useRef } from "react";
import { CountUp } from "./CountUp";
import { passed } from "./Reveal";
import { gsap, reducedMotion, useGSAP } from "@/components/motion/gsap";

/* The results, laid on the desk like the about-me cards on the home page: big white cards,
   each a little turned. When they come into view they're tossed down one after another,
   landing with a small settle; then, while you scroll, each drifts at its own depth, so the
   desk has a little air between the cards. They're there to be read, so nothing opens. */

// where each card lies: turn (deg), how far up or down (share of its height), and its depth
// (how much it drifts with the scroll)
const LIE = [
  { r: -4, y: 0.06, d: 1 },
  { r: 3, y: -0.04, d: -0.6 },
  { r: -2, y: 0.1, d: 0.5 },
  { r: 5, y: 0, d: -1 },
  { r: -3, y: 0.05, d: 0.8 },
];

export type DeskCard = { value: string; label: string };

export function ResultsDesk({ cards }: { cards: DeskCard[] }) {
  const ref = useRef<HTMLUListElement>(null);
  useGSAP(
    () => {
      const el = ref.current;
      if (!el || reducedMotion()) return;
      const items = gsap.utils.toArray<HTMLElement>(".desk-card", el);
      // tossed down: from above, turned further, a touch bigger (nearer to you)
      if (!passed(el)) gsap.from(items, {
        y: -160,
        rotation: (i) => LIE[i % LIE.length].r * -3,
        scale: 1.12,
        autoAlpha: 0,
        duration: 1.3,
        ease: "back.out(1.25)",
        stagger: 0.13,
        scrollTrigger: { trigger: el, start: "top 80%", once: true },
      });
      // then each drifts at its own depth with the scroll
      items.forEach((card, i) =>
        gsap.to(card, {
          yPercent: LIE[i % LIE.length].d * -9,
          ease: "none",
          scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true },
        }),
      );
    },
    { scope: ref },
  );

  return (
    <ul ref={ref} className="desk" style={{ "--n": cards.length } as React.CSSProperties}>
      {cards.map((c, i) => {
        const lie = LIE[i % LIE.length];
        return (
          <li key={c.label} className="desk-card" style={{ "--i": i, "--r": `${lie.r}deg`, "--y": lie.y } as React.CSSProperties}>
            <CountUp className="desk-figure" value={c.value} />
            <span className="desk-label">{c.label}</span>
          </li>
        );
      })}
    </ul>
  );
}
