"use client";

/* eslint-disable @next/next/no-img-element */
import { registerFilm, takeFilm } from "./filmClock";
import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";

/* Velory Studio as a film.

   0.6 s  very close on a message: one small row with the send button inside, alone on white.
          The prompt types itself, the row grows out to both sides with it, and the camera
          follows the words as they're written. Each letter drops in softly as it fades in,
          at a calm pace, and the whole sentence holds a moment so it can be read
   2.6 s  the camera pulls back to the whole row, and the send button presses itself: it
          squishes, its arrow shoots up out of it and a new one rises in, a ring pulses out
   3.6 s  THE TURN: the message box turns away like a card and fades, and the finished banner
          turns in from the other side and fades up in its place
   5.2 s  the camera pulls back: the other things Studio made (a one-pager, a post, two website
          images) peel out from behind the banner, all light
   7.1 s  DARK MODE: a dark circle grows out of the banner's button over the whole wall, and
          under it every piece is its dark twin. A while later it shrinks back the same way
   10.9 s everything goes back the way it came: the creations slide back in behind the
          banner, the banner turns away and the message box turns back in, the prompt is erased

   One GSAP timeline, repeating; it only runs while the film is on screen. Every tween is a
   fromTo with both ends written out, so the loop is the same every time. With reduced motion
   it rests on the light wall. */

const W = 640;
const H = 400;
const IMG = "/images/work/velory-studio";

const PROMPT = "Make an onboarding banner: “Everything ready for the first day”";

/* world px */
const SLIDE = { left: 192, top: 128, width: 256, height: 144, borderRadius: 4 };
const CAM_TYPE = 3.1, CAM_CLOSE = 2.1, CAM_MID = 1.45, CAM_WALL = 1.0, CAM_DARK = 1.035;

/* the turn: how far each side is turned (and how small) when it can't be seen */
const AWAY = { rotationY: -70, scale: 0.92, opacity: 0 };
const FLAT = { rotationY: 0, scale: 1, opacity: 1 };
const COMING = { rotationY: 70, scale: 0.86, opacity: 0 };

/* the other things Studio made, and where each lands on the wall. Each has a dark twin */
const MADE = [
  { id: "a4", left: 52, top: 62, width: 118, height: 167, borderRadius: 3 },
  { id: "square", left: 74, top: 239, width: 96, height: 96, borderRadius: 3 },
  { id: "wide169", left: 450, top: 70, width: 184, height: 103.5, borderRadius: 0 },
  { id: "it-spend", left: 460, top: 186, width: 168, height: 94.5, borderRadius: 3 },
];
const geo = ({ left, top, width, height, borderRadius }: (typeof MADE)[number]) => ({ left, top, width, height, borderRadius });
const src = (id: string, dark: boolean) => `${IMG}/${id}${id === "it-spend" ? (dark ? "-dark" : "-light") : dark ? "-dark" : ""}.webp`;
/* the dark wall is a layer over the whole world, a little bigger than it so the drift never
   shows its edge; it grows as a circle from the banner's "See how it works" button */
const PAD = 60;
const DARK_AT = `${PAD + 243}px ${PAD + 228}px`;

/* writing: each letter drops in and fades in, one after another, while the row opens smoothly
   to make room for it */
const EACH = 0.038; // seconds between letters

export function StudioFilm({ slug = "velory-studio", hero = false }: { slug?: string; hero?: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [s, setS] = useState(0);

  // the world scaled to cover the stage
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
    const cam = one("[data-cam]"), drift = one("[data-drift]"), dark = one("[data-dark]");
    const msg = one("[data-msg]"), banner = one("[data-banner]");
    const words = one("[data-words]"), line = one("[data-line]"), btn = one("[data-btn]"), arrow = one("[data-arrow]"), ring = one("[data-ring]");
    const letters = q("[data-ch]") as HTMLElement[];
    const made = MADE.map((m) => one(`[data-made="${m.id}"]`));
    // the written row's full width, and where its words end (world px) once they're all there:
    // the message is centred, so its right end is half its width right of the middle
    const full = () => line.offsetWidth;
    const end = () => 320 + (4 + 14 + 4 + full()) / 2 - 4 - 14 - 6;
    // the camera's x that puts the end of the words in the middle of the view, at zoom z
    const follow = (z: number) => () => -(end() - 320) * z;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true, repeat: -1, defaults: { immediateRender: false } });
      const go = (el: gsap.TweenTarget, from: gsap.TweenVars, to: gsap.TweenVars, at: number, duration: number, ease = "power3.inOut") =>
        tl.fromTo(el, from, { ...to, duration, ease }, at);
      const WRITE = letters.length * EACH;
      const write = (at: number) => {
        go(words, { width: 0 }, { width: full }, at - 0.12, WRITE, "none"); // (a step ahead of the letters, so none is ever cut)
        // (best practice for text that should be read: a small drop, about a quarter of the letter's
        // height, with a soft blur that clears to sharp, on a quick ease-out; a steady rhythm)
        tl.fromTo(letters, { opacity: 0, top: -1.6, filter: "blur(1.6px)" }, { opacity: 1, top: 0, filter: "blur(0px)", duration: 0.5, ease: "expo.out", stagger: EACH }, at);
      };
      const unwrite = (at: number) => {
        tl.fromTo(letters, { opacity: 1, top: 0, filter: "blur(0px)" }, { opacity: 0, top: 1.2, filter: "blur(1.2px)", duration: 0.24, ease: "power2.in", stagger: { each: 0.01, from: "end" } }, at);
        go(words, { width: full }, { width: 0 }, at + 0.05, letters.length * 0.01 + 0.18, "power2.in");
      };
      const night = (r: number) => `circle(${r}px at ${DARK_AT})`;

      /* the first frame */
      const first = () => {
        gsap.set(msg, { ...FLAT, transformPerspective: 700, transformOrigin: "320px 200px" });
        gsap.set(banner, { ...COMING, transformPerspective: 700, transformOrigin: "50% 50%" });
        gsap.set(btn, { scale: 1 });
        gsap.set(cam, { scale: CAM_TYPE, x: 0 });
        gsap.set(drift, { x: 0, y: 0 });
        gsap.set(dark, { clipPath: night(0) });
        gsap.set(arrow, { y: 0 });
        gsap.set(ring, { scale: 1, opacity: 0 });
        // the creations wait behind the banner, out of sight until it's there
        made.forEach((m) => gsap.set(m, { ...SLIDE, visibility: "hidden" }));
        gsap.set(words, { width: 0 });
        gsap.set(letters, { opacity: 0, top: -1.6, filter: "blur(1.6px)" }); // (top, not a transform: the letters stay in the text's own layout, evenly spaced)
      };
      first();
      tl.call(first, [], 0);

      /* 1. the prompt types itself; the row grows out to both sides with it, and the camera
         keeps the newest words in the middle (the end moves at half the typing's pace, since
         the row grows both ways) */
      write(0.6);
      go(cam, { x: 0 }, { x: follow(CAM_TYPE) }, 0.6, WRITE + 0.1, "sine.inOut"); // (eased at both ends, so the view never jerks into motion)

      /* 2. the camera pulls back to the whole row; the send button presses itself: it
         squishes, its arrow shoots up out of it and a new one rises in, a ring pulses out */
      go(cam, { x: follow(CAM_TYPE), scale: CAM_TYPE }, { x: 0, scale: CAM_CLOSE }, 2.6, 0.75, "power2.inOut");
      tl.fromTo(btn, { scale: 1 }, { scale: 0.82, duration: 0.1, ease: "power2.in" }, 3.25).fromTo(btn, { scale: 0.82 }, { scale: 1, duration: 0.4, ease: "back.out(3)" }, 3.35);
      go(arrow, { y: 0 }, { y: -12 }, 3.3, 0.18, "power2.in");
      go(arrow, { y: 12 }, { y: 0 }, 3.48, 0.3, "back.out(2)");
      go(ring, { scale: 1, opacity: 0.5 }, { scale: 2.4, opacity: 0 }, 3.33, 0.6, "power2.out");

      /* 3. THE TURN: the box turns away and fades, the banner turns in and fades up (and
         later, the same way back) */
      // (the turning is slower than the fading, so the two only overlap for a moment)
      const turn = (at: number, back: boolean) => {
        const [out, inn] = back ? [banner, msg] : [msg, banner];
        const [gone, coming] = back ? [COMING, AWAY] : [AWAY, COMING];
        const { opacity: o0, ...gone3d } = gone, { opacity: o1, ...coming3d } = coming, { opacity: o2, ...flat3d } = FLAT;
        go(out, flat3d, gone3d, at, 0.6, "power2.in");
        go(out, { opacity: o2 }, { opacity: o0 }, at + 0.2, 0.35, "power1.in");
        go(inn, coming3d, flat3d, at + 0.42, 1.0, "power3.out");
        go(inn, { opacity: o1 }, { opacity: o2 }, at + 0.42, 0.4, "power1.out");
      };
      turn(3.65, false);
      go(cam, { scale: CAM_CLOSE }, { scale: CAM_MID }, 3.65, 1.4, "power2.inOut");

      /* 4. out: the other creations peel out from behind the banner, nearest first */
      tl.set(made, { visibility: "visible" }, 5.0);
      go(cam, { scale: CAM_MID }, { scale: CAM_WALL }, 5.2, 1.4, "power2.inOut");
      const order = [2, 0, 3, 1];
      order.forEach((k, i) => go(made[k], SLIDE, geo(MADE[k]), 5.3 + i * 0.1, 1.2, "power3.inOut"));

      /* 5. dark mode grows out of the banner's button over everything, then shrinks back */
      go(dark, { clipPath: night(0) }, { clipPath: night(640) }, 7.1, 1.3, "power2.inOut");
      go(cam, { scale: CAM_WALL }, { scale: CAM_DARK }, 7.0, 1.6, "power2.inOut");
      go(dark, { clipPath: night(640) }, { clipPath: night(0) }, 9.5, 1.2, "power2.inOut");
      go(cam, { scale: CAM_DARK }, { scale: CAM_WALL }, 9.4, 1.5, "power2.inOut");
      // the wall drifts a little, never quite still
      go(drift, { x: 0, y: 0 }, { x: -3, y: 1.5 }, 6.6, 2.6, "sine.inOut");
      go(drift, { x: -3, y: 1.5 }, { x: 0, y: 0 }, 9.2, 2.0, "sine.inOut");

      /* 6. back the way it came */
      [...order].reverse().forEach((k, i) => go(made[k], geo(MADE[k]), SLIDE, 10.9 + i * 0.07, 1.0, "power3.inOut"));
      go(cam, { scale: CAM_WALL }, { scale: CAM_MID }, 11.1, 1.2, "power2.inOut");
      tl.set(made, { visibility: "hidden" }, 12.15);
      turn(12.2, true);
      go(cam, { scale: CAM_MID }, { scale: CAM_CLOSE }, 12.2, 1.4, "power2.inOut");
      // the prompt is erased, the placeholder is back: the first frame
      unwrite(13.8);
      go(cam, { scale: CAM_CLOSE }, { scale: CAM_TYPE }, 14.4, 0.7, "power2.inOut");
      tl.set({}, {}, 15.1);
      // everything after the writing waits until it's done and has been read a moment
      const SHIFT = 0.6 + WRITE + 0.85 - 2.6; // (0.85 s to read it, once it's all there)
      tl.shiftChildren(SHIFT, false, 2.55);

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        tl.time(7.0 + SHIFT);
        return;
      }
      // only while it's on screen
      // the case page continues the film from where its home card was; the card tells where it is
      const from = hero ? takeFilm(slug) : null;
      // (in development, the timeline can be stepped from outside, to record the film)
      if (process.env.NODE_ENV !== "production") (window as unknown as { __sx?: gsap.core.Timeline }).__sx = tl;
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

  return (
    <div ref={stageRef} className="film-stage sx-stage" data-stage="">
      <div className="sx-world" style={{ width: W, height: H, transform: `translate(-50%, -50%) scale(${s})` }}>
        <div className="sx-cam" data-cam="">
          <div className="sx-drift" data-drift="">
            {/* the other things Studio made, waiting behind the banner */}
            {MADE.map((m) => (
              <div key={m.id} data-made={m.id} className="sx-made" style={{ ...SLIDE, visibility: "hidden" }}>
                <Piece m={m} dark={false} />
              </div>
            ))}

            {/* the banner, which turns in where the message box was */}
            <div data-banner="" className="sx-made sx-banner" style={{ ...SLIDE, opacity: 0 }}>
              <img src={`${IMG}/landscape.webp`} alt="" decoding="async" />
            </div>

            {/* the message box, turning away as one card */}
            <div data-msg="" className="sx-msg">
              <div className="sx-pill">
                <div className="sx-pill-in">
                  <span data-words="" className="sx-pill-text">
                    <span data-line="" className="sx-line">
                      {[...PROMPT].map((ch, i) => (
                        <span key={i} data-ch="" className="sx-ch">
                          {ch}
                        </span>
                      ))}
                    </span>
                  </span>
                  <span data-ring="" className="sx-ring" />
                  <div data-btn="" className="sx-btn">
                    <svg data-arrow="" width="7" height="7" viewBox="0 0 12 12" aria-hidden="true">
                      <path d="M6 10V2.2M2.5 5.6 6 2.1l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* dark mode: the same wall with every piece's dark twin, shown through a circle */}
            <div data-dark="" className="sx-dark" style={{ inset: -PAD, clipPath: `circle(0px at ${DARK_AT})` }}>
              <div className="sx-dark-in" style={{ left: PAD, top: PAD }}>
                {[...MADE, { id: "landscape", ...SLIDE }].map((m) => (
                  <div key={m.id} className="sx-made" style={{ left: m.left, top: m.top, width: m.width, height: m.height, borderRadius: m.borderRadius }}>
                    <Piece m={m} dark />
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

/* one piece Studio made, at its full size in the middle of its box, so while the box
   reshapes it only crops */
function Piece({ m, dark }: { m: { id: string; width: number; height: number }; dark: boolean }) {
  return (
    <div className="sx-made-in" style={{ width: m.width, height: m.height }}>
      <img src={src(m.id, dark)} alt="" decoding="async" />
    </div>
  );
}
