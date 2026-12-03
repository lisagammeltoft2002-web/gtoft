"use client";
/* eslint-disable @next/next/no-img-element -- small pictures inside a scaled world, sized by the film */
import { registerFilm, takeFilm } from "./filmClock";
import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";

/* velory.com as a film of Lisa's process, read top to bottom along one line. Nothing fades and
   nothing simply appears: everything grows, out of a dot, out of the line, or out of something
   else, and goes back the same way.

   0.1 s   very close: a thought bubble grows out of her avatar (two small dots rising to it) and
           the question writes itself on one row (each letter drops in softly as it fades in,
           at a calm pace), the camera following the words; it holds a moment to be read, then
           the camera pulls back
   1.65 s  a line grows down out of it, a round tip leading, and splits in two; two voices (a
           headset, a laptop) grow out of it, their sound waves moving: listening
   3.3 s   the two lines meet, and out of the meeting point grows a note: "Pain first."
   5.0 s   the line runs on (the camera riding along) and drops four dots as its tip passes;
           the old site grows out of its end
   8.0 s   the old site spins round to the new one; the four dots fly into it and sink in
   9.75 s  the camera pulls back: the new site on other screens grows in all round it, nearest
           first, and the view keeps breathing out
   12.5 s  everything goes back the way it came: the first frame again

   One GSAP timeline, repeating; every tween a fromTo, so the loop is the same every time. Only
   while on screen. With reduced motion it rests on the screens. */

const W = 640;
const H = 400; // the view at zoom 1 (the world itself is taller)
const IMG = "/images/work/velory-com";

const QUESTION = "How do we sell Velory in the best way?";

/* the path (world px) */
const TOP = 88, SPLIT = 150, MEET = 250, NOTE = { left: 272, top: 262, width: 96, height: 28 };
const CARD = { left: 200, top: 410, width: 240, height: 150 };
const DOTS = [304, 318, 332, 346];
const BAR = 12;
/* where the four dots sink into the new page: spread along its hero */
const INTO = [0, 1, 2, 3].map((i) => ({ left: 266 + i * 36, top: 482 }));
const dotAt = (y: number) => ({ left: 317, top: y - 3, width: 6, height: 6, borderRadius: 3 });
/* the new site on other screens, scattered round it: they grow in as the camera pulls back,
   nearest first (calm captures only) */
const S = `${IMG}/screens`;
const SCREENS = [
  { src: `${S}/p-pain.webp`, left: 455, top: 470, width: 34, height: 74 },
  { src: `${S}/p-one-view.webp`, left: 330, top: 598, width: 34, height: 74 },
  { src: `${S}/d-pains.webp`, left: 40, top: 480, width: 116, height: 73 },
  { src: `${S}/p-ring.webp`, left: 150, top: 388, width: 34, height: 74 },
  { src: `${S}/bp-desktop.webp`, left: 500, top: 478, width: 124, height: 76 },
  { src: `${S}/t-trusted.webp`, left: 165, top: 590, width: 58, height: 84 },
  { src: `${S}/d-features.webp`, left: 400, top: 600, width: 116, height: 73 },
  { src: `${S}/t-ring.webp`, left: 480, top: 370, width: 58, height: 84 },
  { src: `${S}/d-ring.webp`, left: 20, top: 378, width: 116, height: 73 },
  { src: `${S}/bp-phone.webp`, left: 40, top: 580, width: 32, height: 77 },
  { src: `${S}/bp-tablet.webp`, left: 560, top: 598, width: 56, height: 75 },
];

type Cam = { x: number; y: number; z: number };
const C_ASK: Cam = { x: 320, y: 82, z: 2.3 };
const TYPE_Z = 3.2, TYPE_Y = 75; // close on the words while they're written
const C_LISTEN: Cam = { x: 320, y: 200, z: 1.7 };
const C_NOTE: Cam = { x: 320, y: 272, z: 2.0 };
const C_CARD: Cam = { x: 320, y: 485, z: 1.55 };
const C_MAP: Cam = { x: 320, y: 528, z: 1.0 };
const C_DRIFT: Cam = { x: 318, y: 532, z: 0.94 };

export function VeloryFilm({ slug = "velory-com", hero = false }: { slug?: string; hero?: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [s, setS] = useState(0);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e.contentRect.width && setS(Math.max(e.contentRect.width / W, e.contentRect.height / H)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const root = stageRef.current;
    if (!root) return;
    const q = gsap.utils.selector(root);
    const one = (sel: string) => q(sel)[0] as HTMLElement;
    const cam = one("[data-cam]"), ask = one("[data-ask]"), bubble = one("[data-bubble]"), askText = one("[data-ask-text]");
    const puffs = q("[data-puff]") as HTMLElement[];
    const askLine = one("[data-ask-line]"), letters = q("[data-ch]") as HTMLElement[];
    const EACH = 0.04, WRITE = letters.length * EACH; // seconds between letters, and in all
    // where the words end (world px): the bubble's right edge less its padding, with the words
    // all there or none (the row is centred, so it grows both ways; it spans the world from 0)
    const endAt = (full: boolean) => () => {
      const was = askText.style.width;
      askText.style.width = `${full ? askLine.offsetWidth : 0}px`;
      const x = bubble.offsetLeft + bubble.offsetWidth - 4 - 6;
      askText.style.width = was;
      return x;
    };
    const path = (sel: string) => root.querySelector<SVGPathElement>(sel)!;
    const trunk = path("[data-trunk]"), left = path("[data-left]"), right = path("[data-right]"), rest = path("[data-rest]");
    const voices = q("[data-voice]") as HTMLElement[];
    const note = one("[data-note]"), spin = one("[data-spin]");
    const dots = q("[data-dot]") as HTMLElement[];
    const tips = q("[data-tip]") as HTMLElement[];
    const screens = q("[data-screen]") as HTMLElement[];
    const card = one("[data-card]");

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true, repeat: -1, defaults: { immediateRender: false } });
      const go = (el: gsap.TweenTarget, from: gsap.TweenVars, to: gsap.TweenVars, at: number, duration: number, ease = "power3.inOut") =>
        tl.fromTo(el, from, { ...to, duration, ease }, at);
      // writing: each letter drops in and fades in, one after another, while the bubble opens
      // smoothly to make room (and the same, quicker, backwards)
      const write = (at: number) => {
        go(askText, { width: 0 }, { width: () => askLine.offsetWidth }, at - 0.12, WRITE, "none"); // (a step ahead of the letters, so none is ever cut)
        // (best practice for text that should be read: a small drop, about a quarter of the letter's
        // height, with a soft blur that clears to sharp, on a quick ease-out; a steady rhythm)
        tl.fromTo(letters, { opacity: 0, top: -1.6, filter: "blur(1.6px)" }, { opacity: 1, top: 0, filter: "blur(0px)", duration: 0.5, ease: "expo.out", stagger: EACH }, at);
      };
      const unwrite = (at: number) => {
        tl.fromTo(letters, { opacity: 1, top: 0, filter: "blur(0px)" }, { opacity: 0, top: 1.2, filter: "blur(1.2px)", duration: 0.24, ease: "power2.in", stagger: { each: 0.01, from: "end" } }, at);
        go(askText, { width: () => askLine.offsetWidth }, { width: 0 }, at + 0.05, letters.length * 0.01 + 0.18, "power2.in");
      };

      /* the camera: the world point (x, y) in the middle of the view, at zoom z */
      const view = { ...C_ASK };
      const look = () => gsap.set(cam, { x: W / 2 - view.x * view.z, y: H / 2 - view.y * view.z, scale: view.z, transformOrigin: "0 0" });
      const shot = (from: Cam, to: Cam, at: number, duration: number) =>
        tl.fromTo(view, { ...from }, { ...to, duration, ease: "power2.inOut", onUpdate: look }, at);
      /* a line growing (or shrinking back): its round tip leads the way. Paths use pathLength
         1, so the dash offset runs 1 (none of it) .. 0 (all of it) */
      const draw = (path: SVGPathElement, tip: HTMLElement, at: number, duration: number, back = false, ease = "power1.inOut") => {
        const len = path.getTotalLength(), o = { p: 0 };
        tl.fromTo(o, { p: 0 }, {
          p: 1, duration, ease,
          onUpdate: () => {
            const k = back ? 1 - o.p : o.p, pt = path.getPointAtLength(k * len);
            path.style.strokeDashoffset = String(1 - k);
            gsap.set(tip, { x: pt.x, y: pt.y });
          },
        }, at);
        // the tip pops up as it sets off and sinks in as it arrives
        go(tip, { scale: 0 }, { scale: 1 }, at, 0.18, "back.out(2)");
        go(tip, { scale: 1 }, { scale: 0 }, at + duration - 0.16, 0.16, "power2.in");
      };
      // something growing out of a dot on the line (and back into it)
      const grow = (el: gsap.TweenTarget, at: number, back = false, duration = 0.5) =>
        go(el, { scale: back ? 1 : 0 }, { scale: back ? 0 : 1 }, at, duration, back ? "back.in(1.6)" : "back.out(1.7)");

      const first = () => {
        Object.assign(view, { x: 320, y: TYPE_Y, z: TYPE_Z });
        look();
        gsap.set(askText, { width: 0 });
        gsap.set(letters, { opacity: 0, top: -1.6, filter: "blur(1.6px)" }); // (top, not a transform: the letters stay in the text's own layout, evenly spaced)
        gsap.set(ask, { scale: 1 });
        gsap.set([bubble, ...puffs], { scale: 0 });
        gsap.set(card, { scale: 0 });
        gsap.set([trunk, left, right, rest], { strokeDashoffset: 1 });
        gsap.set([...voices, note], { scale: 0 });
        dots.forEach((d, i) => gsap.set(d, { ...dotAt(DOTS[i]), scale: 0 }));
        gsap.set(tips, { scale: 0, xPercent: -50, yPercent: -50 });
        gsap.set(spin, { rotationY: 0 });
        gsap.set(screens, { scale: 0 });
      };
      first();
      tl.call(first, [], 0);

      /* 1. the thought: two small dots rise from her avatar and the bubble grows out of them;
         the question types itself, the camera following the words, then pulls back */
      grow(puffs[0], 0.08, false, 0.3);
      grow(puffs[1], 0.16, false, 0.3);
      grow(bubble, 0.24, false, 0.45);
      write(0.5);
      tl.fromTo(view, { x: endAt(false), y: TYPE_Y, z: TYPE_Z }, { x: endAt(true), duration: WRITE + 0.1, ease: "sine.inOut", onUpdate: look }, 0.5); // (eased at both ends, so the view never jerks into motion)
      tl.fromTo(view, { x: endAt(true), y: TYPE_Y, z: TYPE_Z }, { ...C_ASK, duration: 0.6, ease: "power2.inOut", onUpdate: look }, 1.55);

      /* 2. the line grows down out of the bubble; it splits, and two voices grow out of it */
      const [tTrunk, tLeft, tRight, tRest] = tips;
      draw(trunk, tTrunk, 1.8, 0.45, false, "power1.in");
      shot(C_ASK, C_LISTEN, 2.15, 1.2);
      draw(left, tLeft, 2.15, 1.15, false, "power1.out");
      draw(right, tRight, 2.15, 1.15, false, "power1.out");
      grow(voices[0], 2.5);
      grow(voices[1], 2.6);

      /* 3. they meet: the note grows out of the meeting point */
      shot(C_LISTEN, C_NOTE, 3.5, 1.1);
      grow(note, 3.3, false, 0.65);

      /* 4. on down (the camera rides along): four dots drop off as the tip passes, and the old
         site grows out of the line's end */
      const RUN = 5.0, RUN_S = 2.0;
      draw(rest, tRest, RUN, RUN_S, false, "power1.inOut");
      tl.fromTo(view, { ...C_NOTE }, { ...C_CARD, duration: RUN_S + 0.35, ease: "power1.inOut", onUpdate: look }, RUN);
      // when the tip reaches each dot (inverting the line's ease, a quadratic in-out)
      const passes = (y: number) => {
        const f = (y - (NOTE.top + NOTE.height)) / (CARD.top - NOTE.top - NOTE.height);
        return RUN + RUN_S * (f < 0.5 ? Math.sqrt(f / 2) : 1 - Math.sqrt((1 - f) / 2));
      };
      dots.forEach((d, i) => grow(d, passes(DOTS[i]) - 0.04, false, 0.4));
      grow(card, RUN + RUN_S - 0.1, false, 0.75);

      /* 5. the old site spins round to the new one; the dots fly into it and sink in */
      go(spin, { rotationY: 0 }, { rotationY: 180 }, 8.0, 1.15, "power3.inOut");
      dots.forEach((d, i) => go(d, { left: dotAt(DOTS[i]).left, top: dotAt(DOTS[i]).top }, INTO[i], 8.75 + i * 0.08, 0.7, "power2.inOut"));
      dots.forEach((d, i) => go(d, { scale: 1 }, { scale: 0 }, 9.3 + i * 0.08, 0.3, "back.in(1.6)"));

      /* 6. out: the new site on other screens grows in all round it, nearest first, and the
         view keeps breathing out a little */
      shot(C_CARD, C_MAP, 9.75, 1.9);
      screens.forEach((el, i) => grow(el, 9.9 + i * 0.1, false, 0.65));
      tl.fromTo(view, { ...C_MAP }, { ...C_DRIFT, duration: 1.2, ease: "sine.inOut", onUpdate: look }, 11.65);

      /* 7. back the way it came */
      screens.forEach((el, i) => grow(el, 12.5 + (screens.length - 1 - i) * 0.045, true, 0.35));
      shot(C_DRIFT, C_CARD, 12.85, 1.15);
      dots.forEach((d, i) => go(d, { scale: 0 }, { scale: 1 }, 13.25 + (3 - i) * 0.07, 0.3, "back.out(2)"));
      dots.forEach((d, i) => go(d, INTO[i], { left: dotAt(DOTS[i]).left, top: dotAt(DOTS[i]).top }, 13.4 + (3 - i) * 0.07, 0.75, "power3.inOut"));
      go(spin, { rotationY: 180 }, { rotationY: 360 }, 13.55, 1.0, "power3.inOut");
      // the site sinks back into the line, which shrinks back up behind the camera
      grow(card, 14.5, true, 0.4);
      draw(rest, tRest, 14.75, 0.8, true, "power1.in");
      tl.fromTo(view, { ...C_CARD }, { ...C_ASK, duration: 1.75, ease: "power2.inOut", onUpdate: look }, 14.7);
      dots.forEach((d, i) => grow(d, 14.8 + (3 - i) * 0.07, true, 0.28));
      grow(note, 15.25, true, 0.35);
      grow([voices[0], voices[1]], 15.45, true, 0.35);
      draw(left, tLeft, 15.5, 0.45, true);
      draw(right, tRight, 15.5, 0.45, true);
      draw(trunk, tTrunk, 15.9, 0.3, true);
      unwrite(16.15);
      grow(bubble, 16.55, true, 0.3);
      grow(puffs[1], 16.7, true, 0.25);
      grow(puffs[0], 16.78, true, 0.25);
      tl.fromTo(view, { ...C_ASK }, { x: endAt(false), y: TYPE_Y, z: TYPE_Z, duration: 0.6, ease: "power2.inOut", onUpdate: look }, 16.45);
      tl.set({}, {}, 17.1);
      // everything after the writing waits until it's done and has been read a moment
      const SHIFT = 0.5 + WRITE + 0.85 - 1.55; // (0.85 s to read it, once it's all there)
      tl.shiftChildren(SHIFT, false, 1.52);

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        tl.time(11.6 + SHIFT);
        return;
      }
      // the case page continues the film from where its home card was; the card tells where it is
      const from = hero ? takeFilm(slug) : null;
      if (from !== null) tl.time(from % tl.duration());
      if (!hero) registerFilm(slug, { time: () => tl.time(), playing: () => tl.isActive(), tl });
      const io = new IntersectionObserver(([e]) => (e.isIntersecting ? tl.play() : tl.pause()));
      io.observe(root);
      return () => {
        io.disconnect();
        if (!hero) registerFilm(slug, null);
      };
    }, root);
    return () => ctx.revert();
  }, [hero, slug]);

  const mid = 320;
  return (
    <div ref={stageRef} className="film-stage vx-stage" data-stage="">
      <div className="vx-world" style={{ width: W, height: H, transform: `translate(-50%, -50%) scale(${s})` }}>
        <div className="vx-cam" data-cam="">
          {/* the line */}
          <svg className="vx-line" width={W} height={620} viewBox={`0 0 ${W} 620`} aria-hidden="true">
            <path data-trunk="" pathLength={1} d={`M${mid} ${TOP}V${SPLIT}`} />
            <path data-left="" pathLength={1} d={`M${mid} ${SPLIT}C${mid} 176 270 174 270 200S${mid} 224 ${mid} ${MEET}V${NOTE.top}`} />
            <path data-right="" pathLength={1} d={`M${mid} ${SPLIT}C${mid} 176 370 174 370 200S${mid} 224 ${mid} ${MEET}V${NOTE.top}`} />
            <path data-rest="" pathLength={1} d={`M${mid} ${NOTE.top + NOTE.height}V${CARD.top}`} />
          </svg>

          {/* the line's growing tips */}
          {[0, 1, 2, 3].map((i) => (
            <span key={i} data-tip="" className="vx-tip" />
          ))}

          {/* the question */}
          <div data-ask="" className="vx-ask">
            <span className="vx-avatar">L</span>
            <span data-puff="" className="vx-puff vx-puff-1" style={{ transform: "scale(0)" }} />
            <span data-puff="" className="vx-puff vx-puff-2" style={{ transform: "scale(0)" }} />
            <p data-bubble="" className="vx-bubble" style={{ transform: "scale(0)" }}>
              <span data-ask-text="" className="vx-words">
                <span data-ask-line="" className="sx-line">
                  {[...QUESTION].map((ch, i) => (
                    <span key={i} data-ch="" className="sx-ch">
                      {ch}
                    </span>
                  ))}
                </span>
              </span>
            </p>
          </div>

          {/* two voices: sales and IT admins */}
          <div data-voice="" className="vx-voice" style={{ left: 270 - 27, top: 200 - 10 }}>
            <Headset />
            <Wave />
          </div>
          <div data-voice="" className="vx-voice" style={{ left: 370 - 27, top: 200 - 10 }}>
            <Laptop />
            <Wave />
          </div>

          {/* the insight */}
          <p data-note="" className="vx-note" style={NOTE}>
            Pain first.
          </p>

          {/* the new site on other screens, waiting as points */}
          {SCREENS.map((sc) => (
            <div key={sc.src} data-screen="" className="vx-screen" style={{ left: sc.left, top: sc.top, width: sc.width, height: sc.height }}>
              <img src={sc.src} alt="" />
            </div>
          ))}

          {/* the site: old on the front, the new page's frame on the back */}
          <div data-card="" className="vx-card" style={{ ...CARD, transform: "scale(0)" }}>
            <div data-spin="" className="vx-spin">
              <div className="vx-face">
                <Bar />
                <img src={`${IMG}/before-hero.webp`} alt="" style={{ top: BAR, height: CARD.height - BAR }} />
              </div>
              <div className="vx-face vx-back">
                <Bar />
                <img src={`${IMG}/after-hero.webp`} alt="" style={{ top: BAR, height: CARD.height - BAR }} />
              </div>
            </div>
          </div>

          {/* four dots on the line, which become the new page's four blocks */}
          {DOTS.map((y) => (
            <div key={y} data-dot="" className="vx-dot" style={dotAt(y)}>
              <i />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Bar() {
  return (
    <div className="vx-bar" style={{ height: BAR }}>
      <i />
      <i />
      <i />
    </div>
  );
}

function Wave() {
  return (
    <span className="vx-wave" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <i key={i} style={{ animationDelay: `${-i * 0.17}s` }} />
      ))}
    </span>
  );
}

function Headset() {
  return (
    <svg width="9" height="9" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2 7V6a4 4 0 0 1 8 0v1" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <rect x="1.2" y="6.4" width="2.4" height="3.6" rx="1" fill="currentColor" />
      <rect x="8.4" y="6.4" width="2.4" height="3.6" rx="1" fill="currentColor" />
    </svg>
  );
}

function Laptop() {
  return (
    <svg width="10" height="9" viewBox="0 0 13 12" aria-hidden="true">
      <rect x="2.2" y="2.5" width="8.6" height="5.8" rx="0.9" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M1 10h11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}
