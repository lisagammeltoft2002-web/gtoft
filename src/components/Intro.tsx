"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

/* The intro, once per visit (the head script in introDecide.ts decides before the first
   paint; reduced motion never sees it):

   0.0 s  the light grey page; Lisa's sunflower fades in at the centre, as big as the screen
          holds (it grows from 92 %)
   0.3 s  it starts to spin clockwise, almost still at first, ever faster; it swells a little
          while it turns slowly
   2.4 s  it shrinks and glides up to the logo's exact spot in the menu pill, spinning fastest
          on the way, then brakes softly to a stop as it lands (two turns: upright)
   4.4 s  it lands; the real logo takes its place, and the pill's black pops out from the
          flower with a soft elastic bounce; "G Toft" slides out from behind it; the page
          rises in (and the name starts typing; see TypeLine)

   A click, a key or a scroll during it plays the rest quickly. It runs on transforms and
   opacity only, on one GSAP timeline. */

const SRC = "/images/home/sunflowers/sf-intro.webp";

/* the spin's speed over its time (0..1): almost nothing at first, rising ever faster (t^2.6)
   to its top speed at 80 %, then a soft cosine brake to a full stop at the end. The ease is
   that speed added up (and scaled so the whole spin is exactly 1) */
const SPIN_S = 4.1; // seconds the spin takes
const PEAK = 0.8;
const SPIN = (() => {
  const N = 600, speed = (t: number) => (t < PEAK ? Math.pow(t / PEAK, 2.6) : 0.5 * (1 + Math.cos((Math.PI * (t - PEAK)) / (1 - PEAK))));
  const sum = new Float64Array(N + 1);
  for (let i = 1; i <= N; i++) sum[i] = sum[i - 1] + (speed((i - 0.5) / N) * 1) / N;
  const total = sum[N];
  return (t: number) => {
    const x = Math.min(1, Math.max(0, t)) * N, i = Math.floor(x);
    return i >= N ? 1 : (sum[i] + (sum[i + 1] - sum[i]) * (x - i)) / total;
  };
})();
const LAND = 0.3 + SPIN_S; // when it lands on the logo

export function Intro() {
  const overlay = useRef<HTMLDivElement>(null);
  const flower = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const el = overlay.current, fl = flower.current;
    if (!el || !fl || root.dataset.intro !== "play") return;
    const mark = document.querySelector<HTMLElement>(".site-mark");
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
    if (!mark || !pill || !bg || !logo) {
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
      gsap.set(fl, { width: S, height: S, xPercent: -50, yPercent: -50, x: 0, y: 0, force3D: true });
      gsap.set([mark, logo], { opacity: 0 });
      // the pill's black starts as a dot the size of the logo, round it
      const pr = pill.getBoundingClientRect(), mr = mark.getBoundingClientRect();
      gsap.set(bg, { transformOrigin: `${mr.left + mr.width / 2 - pr.left}px 50%`, scaleX: (mr.width + 8) / pr.width, scaleY: (mr.height + 8) / pr.height, opacity: 0 });

      tl = gsap.timeline({ defaults: { overwrite: "auto" } });
      // 1. it fades in, opening a little
      tl.fromTo(fl, { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 1.0, ease: "power2.out" }, 0.15);
      // 2. the spin, one long move: it starts almost still and speeds up, fastest while it
      //    shrinks into place, then brakes softly to a stop as it lands (see SPIN). Two turns,
      //    so it lands upright; the top speed stays under the petals' spacing per frame, so
      //    the eye never sees them stand still or run backwards
      tl.fromTo(fl, { rotation: 0 }, { rotation: 720, duration: SPIN_S, ease: SPIN, immediateRender: false }, 0.3);
      //    ... meanwhile it swells a little while it turns slowly ...
      tl.to(fl, { scale: 1.12, duration: 1.45, ease: "sine.inOut" }, 0.95);
      //    ... then shrinks and glides up to the logo, arriving softly with the spin's brake
      //    (worked out when it starts, so a resize before then still lands it right)
      tl.to(fl, { x: () => target().x, y: () => target().y, scale: () => target().s, duration: 2.0, ease: "power2.inOut" }, 0.3 + SPIN_S - 2.0);
      // 3. it lands: the real logo takes over, the pill's black pops out from it
      tl.set(mark, { opacity: 1 }, LAND);
      tl.set(fl, { opacity: 0 }, LAND);
      tl.to(bg, { opacity: 1, duration: 0.12, ease: "none" }, LAND);
      tl.to(bg, { scaleX: 1, scaleY: 1, duration: 0.95, ease: "elastic.out(1, 0.55)" }, LAND);
      // 4. the name slides out from behind the flower
      tl.fromTo(logo, { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.55, ease: "power2.out" }, LAND + 0.25);
      // 5. the page rises in
      tl.call(done, [], LAND + 0.4);
      tl.set(el, { display: "none" }, LAND + 1.4);
      tl.call(() => gsap.set([bg, logo, mark, fl], { clearProps: "all" }), [], LAND + 1.4);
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
    fl.decode?.().then(go, go);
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

  return (
    <div ref={overlay} className="intro" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={flower} className="intro-flower" src={SRC} alt="" decoding="async" draggable={false} />
    </div>
  );
}
