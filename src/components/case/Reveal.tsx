"use client";

import { useRef } from "react";
import { EASE, gsap, reducedMotion, SplitText, useGSAP } from "@/components/motion/gsap";
import { marked } from "./marks";

/* How things arrive as you scroll, the way the best-made sites do it (GSAP + ScrollTrigger):
   - Reveal: a block lifts into place and fades up; with `stagger`, its children follow one
     after another. With `fade`, only the opacity moves (pictures that bend at the window
     edge, whose position mustn't shift while they measure themselves).
   - RevealWords: a heading's lines slide up out of an invisible mask, one after another
     (SplitText). A line with a ==key phrase== rises whole instead, and then the phrase
     lights up in the shiny blue while the rest stays grey. It re-splits by itself when the fonts load or the width changes.
   Everything plays once. With reduced motion everything is simply there. Until GSAP takes
   over, CSS keeps them hidden ([data-reveal]), so nothing flashes before it animates. */

const START = "top 88%";

/* already scrolled by (or not laid out, on a page kept hidden)? Then it's simply there. (A
   run-once trigger made after its end kills itself while ScrollTrigger is still refreshing
   the others, which crashes it: "Cannot read properties of undefined (reading 'end')") */
export const passed = (el: HTMLElement) => {
  const r = el.getBoundingClientRect();
  return r.height === 0 || r.bottom < 0;
};

type Tag = "div" | "section" | "figure" | "header" | "ul" | "ol" | "dl" | "nav";

export function Reveal({
  as: As = "div",
  className = "",
  stagger = false,
  fade = false,
  children,
  ...rest
}: { as?: Tag; className?: string; stagger?: boolean; fade?: boolean; children: React.ReactNode } & React.HTMLAttributes<HTMLElement>) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      gsap.set(el, { visibility: "visible" });
      if (reducedMotion() || passed(el)) return;
      const targets = stagger ? Array.from(el.children) : el;
      gsap.from(targets, {
        y: fade ? 0 : 44,
        autoAlpha: 0,
        duration: fade ? 1.4 : 1.2,
        ease: EASE,
        stagger: 0.09,
        scrollTrigger: { trigger: el, start: START, once: true },
      });
    },
    { scope: ref },
  );
  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <As ref={ref as any} data-reveal="" className={className} {...rest}>
      {children}
    </As>
  );
}

export function RevealWords({ text, as: As = "p", className = "" }: { text: string; as?: "p" | "h2" | "h3" | "span"; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      gsap.set(el, { visibility: "visible" });
      if (reducedMotion() || passed(el)) return;
      const marks = el.querySelectorAll(".hl");
      if (marks.length) {
        // a sentence with a key phrase rises as a whole, then the phrase lights up blue
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: START, once: true } });
        tl.from(el, { y: 36, autoAlpha: 0, duration: 1.2, ease: EASE });
        tl.from(marks, { opacity: 0.35, duration: 0.9, ease: "power2.out", stagger: 0.12 }, 0.5);
        return;
      }
      SplitText.create(el, {
        type: "lines",
        mask: "lines",
        linesClass: "split-line",
        autoSplit: true,
        onSplit: (self) => {
          // the lines rise in
          const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: START, once: true } });
          tl.from(self.lines, { yPercent: 110, duration: 1.15, ease: EASE, stagger: 0.085 });
          return tl;
        },
      });
    },
    { scope: ref },
  );
  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <As ref={ref as any} data-reveal="" className={className}>
      {marked(text)}
    </As>
  );
}
