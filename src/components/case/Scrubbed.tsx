"use client";

import { useRef } from "react";
import { gsap, reducedMotion, useGSAP } from "@/components/motion/gsap";

/* Motion tied directly to the scroll (scrubbed): it moves exactly as far as you scroll, and
   back again when you scroll back. */

/** The case's film, once you start reading: it settles back a little, its corners rounding,
    as the page moves up over it. Wraps nothing; it finds the hero on its page. */
export function HeroSettle() {
  const ref = useRef<HTMLSpanElement>(null);
  useGSAP(() => {
    if (reducedMotion()) return;
    const stage = ref.current?.closest(".case-page")?.querySelector<HTMLElement>(".case-hero .film-stage");
    if (!stage) return;
    gsap.to(stage, {
      scale: 0.92,
      borderRadius: 36,
      transformOrigin: "50% 100%",
      ease: "none",
      scrollTrigger: { trigger: stage, start: "top top", end: "bottom top", scrub: true },
    });
  });
  return <span ref={ref} hidden />;
}

/** The insight's white surface grows to its full size as it comes up the screen, and the
    sunflower on it turns with the scroll. */
export function InsightMotion({ children, ...rest }: { children: React.ReactNode } & React.HTMLAttributes<HTMLElement>) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const el = ref.current;
      if (!el || reducedMotion()) return;
      gsap.fromTo(el, { scale: 0.9, borderRadius: 64 }, { scale: 1, borderRadius: 28, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "top 30%", scrub: true } });
      const sun = el.querySelector(".case-quote-sun");
      if (sun) gsap.fromTo(sun, { rotation: -140 }, { rotation: 140, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 0.6 } });
    },
    { scope: ref },
  );
  return (
    <figure ref={ref} {...rest}>
      {children}
    </figure>
  );
}
