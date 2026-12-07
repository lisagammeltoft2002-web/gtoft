"use client";

import { useEffect } from "react";
import "./afterMorph"; // (installed first, so it sees every page transition)
import Lenis from "lenis";
import { gsap } from "gsap";

/* Lenis: the wheel glides instead of stepping, which makes every scroll-tied animation on
   the site feel continuous. It runs on GSAP's clock so ScrollTrigger reads the same scroll
   position on the same frame. Touch keeps its own native scroll, sideways gestures pass
   through (the case row and the about desk handle those), and with reduced motion Lenis
   stays out of the way. */

declare global {
  interface Window {
    __lenis?: Lenis;
  }
}

export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.1, anchors: true, stopInertiaOnNavigate: true });
    window.__lenis = lenis;
    // (ScrollTrigger only exists on pages that use it, the case pages; the home page never loads it)
    const registered = (gsap.core as unknown as { globals: () => { ScrollTrigger?: { update: () => void } } }).globals;
    lenis.on("scroll", () => registered().ScrollTrigger?.update());
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      delete window.__lenis;
    };
  }, []);
  return null;
}

/** stop a glide that's still running (before the page scrolls itself somewhere) */
export function stopGlide() {
  const l = typeof window !== "undefined" ? window.__lenis : undefined;
  if (l) l.scrollTo(window.scrollY, { immediate: true, force: true });
}
