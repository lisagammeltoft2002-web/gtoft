"use client";

import { useEffect } from "react";
import { gsap } from "gsap";

/* The round buttons lean towards the pointer when it comes close, and spring back when it
   leaves: a small physical answer that makes them feel like objects. Any `.case-cta` (but the
   send button inside the email field) or `[data-magnetic]` gets it; only with a mouse, never with reduced motion. */
const PULL = 0.32; // share of the distance from the centre the button follows
const REACH = 1.6; // how far around the button it starts to lean, in button sizes

export function Magnetic() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let held: HTMLElement | null = null;
    const release = (el: HTMLElement) => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1, 0.4)", overwrite: "auto" });
    // (pointer events can come many times a frame: only the latest one is handled, once a frame)
    let raf = 0, latest: PointerEvent | null = null;
    const onMove = (e: PointerEvent) => {
      latest = e;
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0;
        if (latest) move(latest);
      });
    };
    const move = (e: PointerEvent) => {
      const near = [...document.querySelectorAll<HTMLElement>(".case-cta:not(.sun-send), [data-magnetic]")].find((el) => {
        const r = el.getBoundingClientRect();
        if (!r.width) return false;
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        return Math.hypot(e.clientX - cx, e.clientY - cy) < (r.width * REACH) / 1.4 + 8;
      });
      if (held && held !== near) release(held);
      held = near ?? null;
      if (!near) return;
      // measure without our own offset, so the pull doesn't feed back on itself
      const r = near.getBoundingClientRect();
      const ox = Number(gsap.getProperty(near, "x")) || 0, oy = Number(gsap.getProperty(near, "y")) || 0;
      const cx = r.left - ox + r.width / 2, cy = r.top - oy + r.height / 2;
      gsap.to(near, { x: (e.clientX - cx) * PULL, y: (e.clientY - cy) * PULL, duration: 0.5, ease: "power3.out", overwrite: "auto" });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);
  return null;
}
