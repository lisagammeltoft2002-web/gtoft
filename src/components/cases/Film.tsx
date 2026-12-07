"use client";

import { noteFilm, pauseOnClick, registerFilm, takeFilm } from "./filmClock";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState, ViewTransition } from "react";
import gsap from "gsap";
import { TextPlugin } from "gsap/TextPlugin";
import { Arrow } from "../Arrow";
import type { CaseCopy } from "@/content/site";
import { openCase } from "./boardMotion";
import { backHome } from "@/components/case/BackMorph";

gsap.registerPlugin(TextPlugin);

/* The case studies as short product videos. Each one is a small world of real product UI
   (W × H px) filmed by a camera that eases in on what matters and out again, with a cursor
   that moves, hovers and clicks. A film plays only while it's pointed at (or after a tap);
   it holds its last frame, and its yellow arrow starts to pop: the way in. When the pointer
   leaves it fades back to its first frame. */

/** the case page hero keeps the camera this much further back than the home page card */
export const HERO_ZOOM = 0.7;

const W = 600;
const H = 340;
/** the app window every film is drawn in (left, top, right, bottom): the camera never shows past it */
const CONTENT = [20, 14, 580, 326];

export type Q = (selector: string) => Element[];

export interface Kit {
  q: Q;
  tl: gsap.core.Timeline;
  /** where the camera starts: focus point and zoom */
  start: (x: number, y: number, z: number) => void;
  /** move the camera so (x, y) sits in the middle, at zoom z */
  cam: (x: number, y: number, z: number, at: number, dur?: number) => void;
  /** where the cursor waits (hidden) before it first moves */
  cursorStart: (x: number, y: number) => void;
  /** glide the cursor's tip to (x, y); it fades in on its first move */
  cursor: (x: number, y: number, at: number, dur?: number) => void;
  /** hover a button: it darkens / lifts a little */
  hover: (selector: string, at: number, vars?: gsap.TweenVars) => void;
  /** press: the cursor dips, a ring spreads, the target pushes in */
  click: (selector: string | null, at: number) => void;
  /** type text into an element, character by character */
  type: (selector: string, text: string, at: number, dur?: number) => void;
  /** show elements that start hidden */
  show: (selector: string, at: number, vars?: gsap.TweenVars, stagger?: number) => void;
  hide: (selector: string, at: number, dur?: number) => void;
  /** the end of the film: the yellow arrow starts to pop */
  done: (at: number) => void;
}

/* fade a film back to its first frame; returns the fades, so a new play can cancel just them */
function rewind(tl: gsap.core.Timeline, fade: HTMLElement, reset: () => void) {
  const out: gsap.core.Tween[] = [];
  out.push(
    gsap.to(fade, {
      autoAlpha: 0,
      duration: 0.3,
      onComplete() {
        tl.pause(0);
        reset();
        out.push(gsap.to(fade, { autoAlpha: 1, duration: 0.4 }));
      },
    }),
  );
  return out;
}

/* ------------------------------------------------------------------ one film */

/** auto: the case page hero, which opens on the last frame (no replay); otherwise it plays while pointed at.
    stretch: the app window takes the stage's own shape (its height follows the stage), so at
    full view it fits exactly, like a real page in a browser, instead of being cropped at the
    sides; the window's world height is written to --win-h on the frame.
    zoom: below 1 the camera stays further back (the case page hero: its close-ups zoom in
    less, so more of the app fits); it may then pull back a touch past the app window too, so
    the window reads as a white panel on the grey, like on the home page cards. */
export function useFilm(
  build: (k: Kit) => (() => void) | void,
  { auto = false, stretch = false, zoom = 1, slug }: { auto?: boolean; stretch?: boolean; zoom?: number; slug?: string } = {},
) {
  const ref = useRef<HTMLElement>(null);
  const ctl = useRef<{ play: () => void; stop: () => void } | null>(null);
  const playing = useRef(false);

  /* a layout effect: when you come back to the page, the film is set up again before the
     transition takes its picture, so nothing jumps when the transition ends */
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    // (set up again when you come back to the page: the film starts from its first frame)
    playing.current = false;
    const q = gsap.utils.selector(root) as Q;
    const camEl = q("[data-cam]")[0] as HTMLElement;
    const cur = q("[data-cursor]")[0] as HTMLElement;
    const art = q("[data-cursor-art]")[0] as HTMLElement;
    const ring = q("[data-ripple]")[0] as HTMLElement;
    const stage = q("[data-stage]")[0] as HTMLElement;
    const cta = root.querySelector<HTMLElement>(".case-cta");
    const ready = (on: boolean) => cta?.classList.toggle("is-ready", on);
    let ro: ResizeObserver | null = null;

    let unclick = () => {};
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });

      /* the camera, as a list of shots: each one eases from wherever the camera is to its
         own point (x, y) and zoom (z). Every shot is fenced inside the content (the app
         window) first, so the screen is always filled and the camera glides along one smooth
         path instead of bumping into an edge. Zoom changes at an even pace (in steps of
         ratio, not size), and the camera is worked out from the film's time, so it is the
         same however the film is played, paused or rewound. The cursor keeps its size. */
      type Shot = { at: number; dur: number; x: number; y: number; z: number };
      const shots: Shot[] = [];
      let first = { x: W / 2, y: H / 2, z: 1 };
      const [L, T, R, B] = CONTENT;
      const camEase = gsap.parseEase("power2.inOut");
      // (quick setters, not a gsap.set per frame: seeking the film steps through many frames)
      gsap.set(camEl, { transformOrigin: "0 0", force3D: false });
      const camX = gsap.quickSetter(camEl, "x", "px"), camY = gsap.quickSetter(camEl, "y", "px");
      const camZx = gsap.quickSetter(camEl, "scaleX"), camZy = gsap.quickSetter(camEl, "scaleY");
      const curZx = gsap.quickSetter(cur, "scaleX"), curZy = gsap.quickSetter(cur, "scaleY");
      const apply = () => {
        const r = stage.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const s0 = Math.max(r.width / W, r.height / H);
        const bottom = stretch ? T + (R - L) * (r.height / r.width) : B;
        if (stretch) root.style.setProperty("--win-h", `${bottom - T}px`);
        root.style.setProperty("--s0", String(s0));
        const fence = (c: { x: number; y: number; z: number }) => {
          // stretched, the window has the stage's shape: zoom 1 is the whole window, edge to edge
          // (a stage narrower than the world would otherwise cut its sides)
          const fit = Math.max(r.width / (s0 * (R - L)), r.height / (s0 * (bottom - T)));
          // zoomed out (hero): at most this far back, a slim grey margin round the window
          const floor = zoom < 1 ? fit * 0.93 : fit;
          const z = stretch ? Math.max(c.z * fit * zoom, floor) : Math.max(c.z * zoom, floor);
          const hw = r.width / (s0 * z) / 2, hh = r.height / (s0 * z) / 2;
          // a view wider (or taller) than the window stays centred on it
          const x = 2 * hw >= R - L ? (L + R) / 2 : Math.min(Math.max(c.x, L + hw), R - hw);
          const y = 2 * hh >= bottom - T ? (T + bottom) / 2 : Math.min(Math.max(c.y, T + hh), bottom - hh);
          return { x, y, z };
        };
        const t = tl.time();
        let c = fence(first);
        for (const sh of shots) {
          if (sh.at >= t) break;
          const e = camEase(Math.min(1, (t - sh.at) / sh.dur)), to = fence(sh);
          c = { x: c.x + (to.x - c.x) * e, y: c.y + (to.y - c.y) * e, z: c.z * Math.pow(to.z / c.z, e) };
        }
        camX(W / 2 - c.x * c.z);
        camY(H / 2 - c.y * c.z);
        camZx(c.z);
        camZy(c.z);
        curZx(1 / c.z);
        curZy(1 / c.z);
      };
      tl.eventCallback("onUpdate", apply);
      ro = new ResizeObserver(apply);
      ro.observe(stage);
      let cursorShown = false;

      const kit: Kit = {
        q,
        tl,
        start: (x, y, z) => {
          first = { x, y, z };
          apply();
        },
        cam: (x, y, z, at, dur = 1.15) => {
          // a touch slower than asked: calm camera moves feel better than quick ones
          shots.push({ at, dur: dur * 1.15, x, y, z });
          shots.sort((a, b) => a.at - b.at);
          tl.set({}, {}, at + dur * 1.15); // the film lasts at least until the shot lands
        },
        cursorStart: (x, y) => gsap.set(cur, { x, y, autoAlpha: 0 }),
        cursor: (x, y, at, dur = 0.85) => {
          if (!cursorShown) {
            cursorShown = true;
            tl.to(cur, { autoAlpha: 1, duration: 0.25, ease: "none" }, at);
          }
          // x and y ease a little differently, so the cursor travels on a soft curve like a hand
          tl.to(cur, { x, duration: dur, ease: "power2.inOut" }, at).to(cur, { y, duration: dur, ease: "sine.inOut" }, at);
        },
        hover: (selector, at, vars) => {
          tl.to(q(selector), { backgroundColor: "var(--f-accent-deep)", duration: 0.2, ease: "none", ...vars }, at);
        },
        click: (selector, at) => {
          tl.to(art, { scale: 0.8, duration: 0.09, ease: "power1.in" }, at)
            .to(art, { scale: 1, duration: 0.25, ease: "back.out(3)" }, at + 0.09)
            .fromTo(ring, { scale: 0.2, autoAlpha: 0.9 }, { scale: 1.6, autoAlpha: 0, duration: 0.55, ease: "power2.out", immediateRender: false }, at);
          if (selector)
            tl.to(q(selector), { scale: 0.92, duration: 0.09, ease: "power1.in" }, at).to(
              q(selector),
              { scale: 1, duration: 0.3, ease: "back.out(3)" },
              at + 0.09,
            );
        },
        type: (selector, text, at, dur) => {
          tl.to(q(selector), { text: { value: text }, duration: dur ?? text.length * 0.045, ease: "none" }, at);
        },
        show: (selector, at, vars, stagger) => {
          tl.fromTo(q(selector), { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger, ...vars }, at);
        },
        hide: (selector, at, dur = 0.25) => {
          tl.to(q(selector), { autoAlpha: 0, duration: dur, ease: "none" }, at);
        },
        done: (at) => {
          tl.call(() => ready(true), undefined, at);
        },
      };

      const extraReset = build(kit) ?? (() => {});
      const reset = () => {
        ready(false);
        apply();
        extraReset();
      };
      apply();

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        tl.progress(1);
        gsap.set(cur, { autoAlpha: 0 });
        return;
      }

      // the hero: if it was just opened from its card, the film carries on from exactly where
      // the card was and plays to its end; otherwise you've watched it on the board, so the
      // page opens on its last frame (its callbacks still run, so anything live at the end,
      // like a playing video, keeps going)
      const from = auto && slug ? takeFilm(slug) : null;
      if (auto && from !== null && from < tl.duration() - 0.05) {
        tl.time(from, false);
        tl.play();
        tl.eventCallback("onComplete", () => gsap.to(cur, { autoAlpha: 0, duration: 0.3 }));
      } else if (auto) {
        tl.progress(1, false);
        gsap.set(cur, { autoAlpha: 0 });
      }
      if (!auto && slug) registerFilm(slug, { time: () => tl.time(), playing: () => tl.isActive(), tl });
      // on the case page, a click pauses it (while it plays) and plays it on again
      if (auto)
        unclick = pauseOnClick(stage, () => {
          if (tl.isActive()) {
            tl.pause();
            return true;
          }
          if (tl.paused() && tl.progress() < 1) tl.play();
          return false;
        });

      let fades: gsap.core.Tween[] = [];
      ctl.current = {
        play: () => {
          fades.forEach((t) => t.kill());
          ready(false);
          gsap.set(stage, { autoAlpha: 1 });
          if (tl.progress() > 0) {
            tl.pause(0);
            reset();
          }
          tl.play(0);
        },
        stop: () => {
          tl.pause();
          ready(false);
          if (tl.progress() > 0) fades = rewind(tl, stage, reset);
        },
      };
    }, root);

    return () => {
      unclick();
      ro?.disconnect();
      ctl.current = null;
      if (!auto && slug) registerFilm(slug, null);
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (on: boolean) => {
    if (playing.current === on) return;
    playing.current = on;
    if (on) ctl.current?.play();
    else ctl.current?.stop();
  };

  const handlers = {
    onPointerEnter: (e: React.PointerEvent) => e.pointerType === "mouse" && set(true),
    onPointerLeave: (e: React.PointerEvent) => e.pointerType === "mouse" && set(false),
    onPointerUp: (e: React.PointerEvent) => e.pointerType !== "mouse" && set(!playing.current),
    // keyboard only: a tap also focuses the tile, and would cancel its own toggle
    onFocus: (e: React.FocusEvent<HTMLElement>) => e.currentTarget.matches(":focus-visible") && set(true),
    onBlur: () => set(false),
    tabIndex: 0,
  };
  return { ref, handlers };
}

/* ------------------------------------------------------------------ the frame */

/* the world (W × H) scaled to cover its space; inside it the camera, and the cursor on top */
export function FilmStage({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [s, setS] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    // a page kept in the background measures 0 × 0: keep the last real size for when it's back
    const ro = new ResizeObserver(([e]) => e.contentRect.width && setS(Math.min(e.contentRect.width / W, e.contentRect.height / H)) /* the whole scene always fits its container */);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="film-stage" data-stage="">
      <div className="film-world" style={{ width: W, height: H, transform: `translate(-50%, -50%) scale(${s})` }}>
        <div className="film-cam" data-cam="" style={{ width: W, height: H }}>
          {children}
          <Cursor />
        </div>
      </div>
    </div>
  );
}

function Cursor() {
  return (
    <div className="f-cursor" data-cursor="" aria-hidden="true">
      <span className="f-ripple" data-ripple="" />
      <svg data-cursor-art="" width="17" height="22" viewBox="0 0 17 22" style={{ transformOrigin: "1px 1px", display: "block" }}>
        <path
          d="M1.5 1.5v16.2l4.1-3.9 2.9 6.4 2.9-1.3-2.8-6.2h5.7z"
          fill="#34322e"
          stroke="#fff"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

/* the words, bottom left: the name and one line. Bottom right: the yellow way in, which
   starts to pop once the film has played. On the case page (hero) the same words stand in
   the same places: the name is the page's heading, the case's number sits beside the arrow,
   and the arrow points down to the story. The name and the arrow each have their own
   view-transition name, so while the tile grows into the page they glide to their new places
   at the same size. */
/* going in: the tile lifts, then the board is pushed away and the tile opens */
function useOpenCase(slug: string) {
  const router = useRouter();
  const href = `/work/${slug}`;
  const open = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    noteFilm(slug); // its film carries on from here on the case page
    openCase(slug);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    e.currentTarget.closest(".lin-tile")?.classList.add("is-lifting");
    // a short press, so the click is felt, then straight in (the page is already loaded: see warm)
    window.setTimeout(() => router.push(href, { transitionTypes: ["nav-forward"] }), still ? 0 : 90);
  };
  // load the case page as soon as the pointer rests on its card (or it gets focus), so the
  // transition can start the moment it's clicked
  const warm = () => router.prefetch(href);
  return { href, open, warm };
}

export function CaseWords({ copy, slug, hero = false }: { copy: CaseCopy; slug: string; hero?: boolean }) {
  const m = copy.metrics[0];
  const Title = hero ? "h1" : "p";
  const { href, open, warm } = useOpenCase(slug);

  return (
    <div className="lin-words">
      <ViewTransition name={`case-name-${slug}`} share="case-slide" enter={hero ? "case-title-rise" : undefined} default="none">
        <div className="min-w-0">
          <Title className="lin-title">{copy.title}</Title>
          <p className="lin-line">{copy.role}</p>
        </div>
      </ViewTransition>
      <div className="flex items-end gap-4">
        {hero && (
          <p className="lin-metric">
            <span className="lin-figure">{m.figure}</span>
            <span className="lin-line">{m.label}</span>
          </p>
        )}
        {/* the case page's title has no arrow (Lisa 2026-11-29: the page simply scrolls on) */}
        {!hero && (
          <ViewTransition name={`case-cta-${slug}`} share="case-slide" default="none">
            <Link href={href} onClick={open} onPointerEnter={warm} onFocus={warm} className="case-cta" aria-label={`Read the ${copy.title} case`}>
              <Arrow />
            </Link>
          </ViewTransition>
        )}
      </div>
    </div>
  );
}

/* one case, either as its tile on the home page or as the hero of its own page. Both carry
   the same view-transition name, so going in, the tile grows into the hero (and back out),
   its corners squaring as it fills the window. On the board it is also one of the
   rectangles that are pushed away when another case opens (see boardMotion). */
export function CaseFrame({
  slug,
  copy,
  hero,
  frameRef,
  handlers,
  children,
  stage,
  bare = false,
}: {
  slug: string;
  copy: CaseCopy;
  hero?: boolean;
  frameRef?: React.Ref<HTMLElement>;
  handlers?: Record<string, unknown>;
  children?: React.ReactNode;
  /** a film with its own stage (instead of the shared camera world) */
  stage?: React.ReactNode;
  /** on the board: only the film, edge to edge, no words under it; the whole card is the way in */
  bare?: boolean;
}) {
  const plain = bare && !hero;
  const film = stage ?? <FilmStage>{children}</FilmStage>;
  const router = useRouter();
  // on the case page: a click on the grey round the film (not the film, not the words) goes
  // home, the film shrinking back into its card the way it came
  const outside = (e: React.MouseEvent<HTMLElement>) => {
    if (e.button !== 0 || (e.target as Element).closest(".film-stage, .lin-words, a, button")) return;
    if (!backHome()) router.push("/");
  };
  // on the board the whole card grows into the case page; on the case page only its film is
  // the card's other end (the title under it rises in on its own), so the shapes match and
  // nothing is stretched on the way
  if (hero)
    return (
      <article ref={frameRef} className="lin-tile film case-hero" aria-label={`${copy.title}: ${copy.role}`} data-case={slug} onClick={outside}>
        <ViewTransition name={`case-${slug}`} share="case-morph" default="none">
          {film}
        </ViewTransition>
        <CaseWords copy={copy} slug={slug} hero />
      </article>
    );
  return (
    <ViewTransition name={`case-${slug}`} share="case-morph" default="none">
      <article
        ref={frameRef}
        className="lin-tile film"
        aria-label={`${copy.title}: ${copy.role}`}
        data-case={slug}
        data-bare={plain ? "" : undefined}
        data-push=""
        {...handlers}
      >
        {film}
        {plain ? <CaseCover copy={copy} slug={slug} /> : <CaseWords copy={copy} slug={slug} />}
      </article>
    </ViewTransition>
  );
}

function CaseCover({ copy, slug }: { copy: CaseCopy; slug: string }) {
  const { href, open, warm } = useOpenCase(slug);
  return <Link href={href} onClick={open} onPointerEnter={warm} onFocus={warm} className="case-cover" aria-label={`Read the ${copy.title} case`} />;
}

export function Check() {
  return (
    <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true">
      <path d="M2 5.2 4.2 7.4 8.2 2.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
