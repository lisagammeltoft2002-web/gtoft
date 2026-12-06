"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

/* The intro, once per visit (the head script in introDecide.ts decides before the first
   paint; reduced motion never sees it). The flower is one picture shown twice: the petals,
   and on top only its seed disk (a round mask), so the centre and the petals can move a
   little apart, like a living flower. Calm and soft: slow eases, nothing overshoots.

   0.1 s  BLOOM: the seed disk fades in, then the petals open out from under it, slowly
   0.9 s  BREATH: it swells a little, as if breathing in
   1.0 s  TURN: one slow, smooth turn; the seed disk drifts a touch behind the petals
   2.4 s  GLIDE: it shrinks and glides up to the logo's spot in the menu pill, easing in
   3.8 s  LAND: the real logo takes its place; the pill's black grows softly out from it,
          "G Toft" fades in, the page rises in (and the name starts typing)

   A click, a key or a scroll during it plays the rest quickly. Transforms + opacity only, one
   GSAP timeline. */

const SRC = "/images/home/sunflowers/sf-intro.webp";

const TURN_AT = 1.0, TURN_S = 2.8;
const LAND = TURN_AT + TURN_S; // 3.8 s
const SWELL = 1.04;

export function Intro() {
  const overlay = useRef<HTMLDivElement>(null);
  const flower = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const petals = useRef<HTMLImageElement>(null);
  const disk = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const el = overlay.current, fl = flower.current, bd = body.current, pe = petals.current, dk = disk.current;
    if (!el || !fl || !bd || !pe || !dk || root.dataset.intro !== "play") return;
    const mark = document.querySelector<HTMLElement>(".site-mark");
    const markImg = mark?.querySelector<HTMLElement>("img");
    const pill = document.querySelector<HTMLElement>(".site-pill");
    const bg = document.querySelector<HTMLElement>(".site-pill-bg");
    const logo = document.querySelector<HTMLElement>(".site-logo");

    const done = () => {
      try {
        sessionStorage.setItem("intro-seen", "1");
      } catch {}
      root.dataset.intro = "done";
      window.dispatchEvent(new Event("intro:done"));
    };
    // without the menu to land on, just let the page in
    if (!mark || !markImg || !pill || !bg || !logo) {
      done();
      return;
    }

    const size = () => Math.min(window.innerWidth, window.innerHeight) * 0.9; // as big as fits
    const target = () => {
      const r = mark.getBoundingClientRect();
      return { x: r.left + r.width / 2 - window.innerWidth / 2, y: r.top + r.height / 2 - window.innerHeight / 2, s: r.width / size() };
    };

    let tl: gsap.core.Timeline | null = null;
    const start = () => {
      const S = size();
      gsap.set(fl, { width: S, height: S, xPercent: -50, yPercent: -50, x: 0, y: 0, scale: 1, force3D: true });
      gsap.set([pe, dk], { force3D: true });
      gsap.set([mark, logo], { opacity: 0 });
      // the pill's black starts as a dot the size of the logo, round it
      const pr = pill.getBoundingClientRect(), mr = mark.getBoundingClientRect();
      gsap.set(bg, { transformOrigin: `${mr.left + mr.width / 2 - pr.left}px 50%`, scaleX: (mr.width + 8) / pr.width, scaleY: (mr.height + 8) / pr.height, opacity: 0 });

      tl = gsap.timeline({ defaults: { overwrite: "auto" } });

      // 1. BLOOM: the seed disk fades in, a little small ...
      tl.fromTo(dk, { scale: 0.82, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.0, ease: "power2.out" }, 0.1);
      //    ... and the petals open out from under it, turning open a little
      tl.fromTo(pe, { scale: 0.8, rotation: -14, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 1.3, ease: "power3.out" }, 0.2);

      // 2. BREATH: it swells a little while it starts to turn
      tl.to(bd, { scale: SWELL, duration: 1.4, ease: "sine.inOut" }, 0.9);

      // 3. TURN: one slow turn, soft at both ends; the disk drifts a touch behind the petals
      //    (it lands upright, like the logo)
      tl.to(pe, { rotation: 360, duration: TURN_S, ease: "power2.inOut" }, TURN_AT);
      tl.to(dk, { rotation: 360, duration: TURN_S, ease: "power3.inOut" }, TURN_AT);

      // 4. GLIDE: it shrinks and glides up to the logo, easing softly into place (worked out
      //    when it starts, so a resize before then still lands it right)
      const G = 2.4;
      tl.to(fl, { x: () => target().x, y: () => target().y, duration: LAND - G, ease: "power2.inOut" }, G);
      tl.to(fl, { scale: () => target().s / SWELL, duration: LAND - G, ease: "power2.inOut" }, G);

      // 5. LAND: the real logo takes its place, the pill's black grows softly out from it
      tl.set(fl, { opacity: 0 }, LAND);
      tl.set(mark, { opacity: 1 }, LAND);
      tl.to(bg, { opacity: 1, duration: 0.3, ease: "power1.out" }, LAND);
      tl.to(bg, { scaleX: 1, scaleY: 1, duration: 0.9, ease: "power3.out" }, LAND);
      // 6. the name fades in beside it
      tl.fromTo(logo, { opacity: 0, x: -6 }, { opacity: 1, x: 0, duration: 0.7, ease: "power2.out" }, LAND + 0.2);
      // 7. the page rises in
      tl.call(done, [], LAND + 0.4);
      tl.set(el, { display: "none" }, LAND + 1.4);
      tl.call(() => gsap.set([bg, logo, mark, markImg, fl, bd, pe, dk], { clearProps: "all" }), [], LAND + 1.4);
    };

    // a click, a key or a scroll: play the rest quickly
    const hurry = () => tl?.timeScale(4);
    window.addEventListener("pointerdown", hurry);
    window.addEventListener("keydown", hurry);
    window.addEventListener("wheel", hurry, { passive: true });
    window.addEventListener("touchmove", hurry, { passive: true });

    // start once the picture is ready (but don't wait forever)
    let started = false;
    const go = () => {
      if (started) return;
      started = true;
      start();
    };
    pe.decode?.().then(go, go);
    const t = window.setTimeout(go, 1500);

    return () => {
      clearTimeout(t);
      tl?.kill();
      window.removeEventListener("pointerdown", hurry);
      window.removeEventListener("keydown", hurry);
      window.removeEventListener("wheel", hurry);
      window.removeEventListener("touchmove", hurry);
    };
  }, []);

  // (lazy: while the intro is hidden the browser never fetches the picture; when it plays, the
  // head script has already asked for it)
  return (
    <div ref={overlay} className="intro" aria-hidden="true">
      <div ref={flower} className="intro-flower">
        <div ref={body} className="intro-body">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={petals} className="intro-layer" src={SRC} alt="" decoding="async" loading="lazy" draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={disk} className="intro-layer intro-disk" src={SRC} alt="" decoding="async" loading="lazy" draggable={false} />
        </div>
      </div>
    </div>
  );
}
