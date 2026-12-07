"use client";
/* eslint-disable @next/next/no-img-element -- small pictures inside a scaled world, sized by the film */
import { afterMorph } from "@/components/motion/afterMorph";
import { pauseOnClick, registerFilm, takeFilm } from "./filmClock";
import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { createWater } from "./waterGl";

/* velory.com as a film: a water drop. The cursor clicks on the old landing and the page ripples
   like water from the click: the first wave runs out across it, and behind it the page is the
   new landing, with a few smaller ripples following and settling until the water is still. Then
   the new page is live (its real hero film plays) and the new site pops up on other screens all
   round it. Back: the water runs backwards, the ripples gather into the click, and the old page
   is back.

   0 s     rest: the old landing
   0.6 s   the cursor glides in and clicks in the middle
   2.0 s   the drop: it dents the water, bounces, and rings run out; the first carries the new
           landing; the water settles
   3.5 s   the new page is live (its film plays)
   4.4 s   the camera pulls back: the new site on other screens pops in all round it
   6.5 s   all of it turns dark (a circle from the page) and back to light
   9.9 s   back: the screens go, the camera comes in, the water runs backwards to the old page

   One GSAP timeline, repeating; every tween a fromTo, so the loop is the same every time. Only
   while on screen. With reduced motion it rests on the new page among the screens. */

const W = 640;
const H = 400; // the view at zoom 1
const IMG = "/images/work/velory-com";
const OLD = `${IMG}/split-old-889.webp`; // (the old landing, as it was)
const NEW = `${IMG}/new-first.webp`; // (the new landing's film, its very first frame)
const FILM = `${IMG}/split-new-889.mp4`;

/* the page (world px) and where the cursor clicks (its middle) */
// (the pictures' own shape, 1440 x 888, so the new page's whole width shows, its beige frame too)
const CARD = { left: 200, top: 410, width: 240, height: 148 };
const CLICK = { x: 320, y: 484 };
const DROP = 1.5; // seconds from the drop to still water (water is quick)

/* the water, in the page's own px (240 x 150, y down) */
const vertex = /* glsl */ `
  varying vec2 vP;
  uniform vec2 uSize;
  void main() {
    vP = vec2(uv.x, 1.0 - uv.y) * uSize;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;
const fragment = /* glsl */ `
  uniform sampler2D uOld, uNew;
  uniform vec2 uSize, uC, uFit; // the page's size, the click, a picture's size on the page (cover)
  uniform float uT, uFar;
  varying vec2 vP;

  vec2 fitUv(vec2 p) {
    // object-fit: cover, from the top, like the pictures on the page
    vec2 uv = vec2((p.x - (uSize.x - uFit.x) * 0.5) / uFit.x, p.y / uFit.y);
    return vec2(clamp(uv.x, 0.0, 1.0), 1.0 - clamp(uv.y, 0.0, 1.0));
  }
  // the page under the water at p, old or new, its colours split a hair on steep water
  vec3 under(vec2 p, vec2 split, float isNew) {
    vec3 a = vec3(texture2D(uOld, fitUv(p + split)).r, texture2D(uOld, fitUv(p)).g, texture2D(uOld, fitUv(p - split)).b);
    vec3 b = vec3(texture2D(uNew, fitUv(p + split)).r, texture2D(uNew, fitUv(p)).g, texture2D(uNew, fitUv(p - split)).b);
    return mix(a, b, isNew);
  }
  // how far a ring has travelled, t seconds-ish after it left the drop (fast, then slowing)
  float reach(float t) {
    return (uFar + 40.0) * (1.0 - pow(1.0 - clamp(t, 0.0, 1.0), 1.6)); // (near-steady, like real ripples)
  }

  void main() {
    float t = clamp(uT, 0.0, 1.0);
    vec2 v = vP - uC;
    float d = length(v);
    vec2 dir = v / max(d, 0.001);
    float calm = pow(1.0 - t, 1.1); // (the water calming)
    float far = 1.0 / (1.0 + d / 70.0); // (rings get lower as they spread)

    // the rings: four of them leave the drop one after another; the first one carries the new page
    float h = 0.0, slope = 0.0;
    float k = 6.2831 / 20.0;
    for (int n = 0; n < 4; n++) {
      float fn = float(n);
      float R = reach(t - fn * 0.06) * (1.0 - fn * 0.06);
      if (t - fn * 0.06 <= 0.0) continue;
      float x = d - R;
      float a = 6.5 * calm * far * pow(0.72, fn);
      float env = exp(-x * x / (2.0 * 9.0 * 9.0));
      h += a * sin(x * k + 1.2) * env;
      slope += a * (k * cos(x * k + 1.2) - x / 81.0 * sin(x * k + 1.2)) * env;
    }
    // the drop itself: the water dents where it lands, bounces back up and settles
    float since = t * 1.5;
    float sigma = 7.0 + 26.0 * t;
    float bump = exp(-d * d / (2.0 * sigma * sigma));
    float bounce = -9.0 * cos(since * 11.0) * exp(-since * 3.4);
    h += bounce * bump;
    slope += bounce * bump * (-d / (sigma * sigma));

    // the page seen through the water bends with it
    vec2 q = vP - dir * (slope * 2.4 + h * 0.25);
    float x0 = d - reach(t);
    float isNew = 1.0 - smoothstep(-5.0, 5.0, x0);
    vec3 col = under(q, dir * min(abs(slope), 2.5) * 0.35, isNew);

    // light on the water: crests facing the light shine (sharply), the far sides fall into shade
    float lit = slope * dot(dir, normalize(vec2(-0.55, -0.83)));
    col += vec3(1.0) * pow(max(lit, 0.0) * 0.55, 1.4) * 0.72;
    col -= vec3(0.22, 0.2, 0.16) * max(-lit, 0.0) * 0.32;
    // a fine bright line along the first crest
    col += vec3(0.85, 0.93, 1.0) * exp(-x0 * x0 / 6.0) * 0.18 * calm;
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

/* the new site on other screens, scattered round it: they pop in as the camera pulls back,
   nearest first (calm captures only) */
const S = `${IMG}/film-screens`; // (each with its dark twin, -dark: the same moment, the same place)
const darkOf = (src: string) => src.replace(/\.webp$/, "-dark.webp");
const SITE_DARK = `${IMG}/site-dark.webp`; // (the new page itself, dark)
// (each a different page; the ones that move on the real site are clips here, playing)
const SCREENS: { src: string; left: number; top: number; width: number; height: number; clip?: true }[] = [
  { src: `${S}/home-pains-phone.webp`, left: 455, top: 470, width: 34, height: 74 },
  { src: `${S}/home-global-it-phone.webp`, left: 330, top: 598, width: 34, height: 74 },
  { src: `${S}/blog-desktop.webp`, left: 40, top: 480, width: 116, height: 73 },
  { src: `${S}/home-ring-phone.webp`, left: 150, top: 388, width: 34, height: 74, clip: true },
  { src: `${S}/pricing-desktop.webp`, left: 500, top: 478, width: 124, height: 76 },
  { src: `${S}/home-trusted-tablet.webp`, left: 165, top: 590, width: 58, height: 84, clip: true },
  { src: `${S}/home-features-desktop.webp`, left: 400, top: 600, width: 116, height: 73 },
  { src: `${S}/story-voyado-tablet.webp`, left: 480, top: 370, width: 58, height: 84 },
  { src: `${S}/integrations-desktop.webp`, left: 20, top: 378, width: 116, height: 73 },
  { src: `${S}/workflows-phone.webp`, left: 40, top: 580, width: 32, height: 77, clip: true },
  { src: `${S}/product-tour-tablet.webp`, left: 560, top: 598, width: 56, height: 75 },
];
const clipOf = (src: string) => src.replace(/\.webp$/, ".mp4");

/* how near each screen is (-1 far .. 1 near): the bigger ones are nearer; for the parallax */
const SCREEN_DEPTH = SCREENS.map((sc) => Math.max(-1, Math.min(1, (sc.width * sc.height - 4500) / 4500)) * ((sc.left + sc.width / 2 - 320) < 0 ? 1 : -1));

type Cam = { x: number; y: number; z: number };
const C_REST: Cam = { x: 320, y: 484, z: 2.1 };
const C_MAP: Cam = { x: 320, y: 528, z: 1.0 };
const C_DRIFT: Cam = { x: 318, y: 532, z: 0.95 };

/* the cursor's stops (world px: where its tip is) */
const IN = { x: 490, y: 600 }; // off the view's bottom-right

/* times */
const CLICK_AT = 2.0;
const LIVE = CLICK_AT + DROP; // the water is still: the new page is live
const OUT = 4.4; // the camera pulls back (soon after the new page is live)
const NIGHT = OUT + 2.1; // all of it turns dark, a circle spreading from the page (the film's own white stays)
const DAY = NIGHT + 2.1; // and back to light
const HOME = DAY + 1.35; // the screens go, the camera comes back in
const BACK = HOME + 1.6; // the water runs backwards
const BACK_DONE = BACK + DROP;
const LIVE_FOR = BACK - LIVE;
const END_AT = BACK_DONE + 0.5;

export function VeloryFilm({ slug = "velory-com", hero = false }: { slug?: string; hero?: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [s, setS] = useState(0);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e.contentRect.width && setS(Math.min(e.contentRect.width / W, e.contentRect.height / H)) /* the whole scene always fits its container */);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const root = stageRef.current;
    if (!root) return;
    const q = gsap.utils.selector(root);
    const one = (sel: string) => q(sel)[0] as HTMLElement;
    const cam = one("[data-cam]"), page = one("[data-page]"), live = one("[data-live]"), water = one("[data-water]");
    const film = one("[data-film]") as HTMLVideoElement;
    const cursor = one("[data-cursor]"), press = one("[data-press]");
    const screens = q("[data-screen]") as HTMLElement[];
    const sheets = q("[data-sheet]") as HTMLElement[]; // the page's layers (old, water, live), moving as one

    /* the water, in WebGL, sharp at the camera's closest. (A fresh canvas each time: a WebGL
       canvas can't be handed from one renderer to the next) */
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true"); // (decorative: the film is a picture of the change)
    water.appendChild(canvas);
    const pr = Math.min(4096 / CARD.width, C_REST.z * (root.clientWidth / W || 1) * Math.min(window.devicePixelRatio || 1, 2));
    // (made once any page transition has finished: compiling it mid-morph stalls the morph)
    let gl: ReturnType<typeof createWater> = null;
    let newTex: WebGLTexture | undefined;
    const frameCanvas = document.createElement("canvas");
    let frameTex: WebGLTexture | undefined;
    const fit = CARD.width / 1440; // (fitted to the width: nothing cut at the sides)
    const uniforms = {
      uOld: undefined as unknown as WebGLTexture,
      uNew: undefined as unknown as WebGLTexture,
      uSize: [CARD.width, CARD.height] as [number, number],
      uC: [CLICK.x - CARD.left, CLICK.y - CARD.top] as [number, number],
      uFit: [1440 * fit, 888 * fit] as [number, number],
      uT: 0,
      uFar: Math.hypot(CARD.width / 2, CARD.height / 2),
    };
    const drop = { t: 0 };
    const draw = () => {
      uniforms.uT = drop.t;
      gl?.draw(uniforms);
    };
    const unwait = afterMorph(() => {
      gl = createWater(canvas, CARD.width, CARD.height, pr, vertex, fragment);
      if (!gl) return;
      uniforms.uOld = gl.image(OLD)!;
      newTex = gl.image(NEW)!;
      uniforms.uNew = frameTex ?? newTex;
      draw();
    });
    const show = (el: HTMLElement, on: boolean) => gsap.set(el, { visibility: on ? "visible" : "hidden" });

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true, repeat: -1, defaults: { immediateRender: false } });
      const go = (el: gsap.TweenTarget, from: gsap.TweenVars, to: gsap.TweenVars, at: number, duration: number, ease = "power2.inOut") =>
        tl.fromTo(el, from, { ...to, duration, ease }, at);
      // a pop out of a point (and a quick shrink back into it)
      const pop = (el: gsap.TweenTarget, at: number, back = false, duration = 0.45) =>
        go(el, { scale: back ? 1 : 0 }, { scale: back ? 0 : 1 }, at, duration, back ? "power2.in" : "back.out(1.3)");

      /* the camera: the world point (x, y) in the middle of the view, at zoom z; the cursor
         keeps its size on screen whatever the zoom */
      const view = { ...C_REST };
      // (quick setters: the camera moves every frame, and seeking the film to the card's moment
      // steps through many of them; a gsap.set each time made a tween each time)
      gsap.set(cam, { transformOrigin: "0 0" });
      // ("scale" is a shorthand quick setters don't take: scaleX and scaleY)
      const camX = gsap.quickSetter(cam, "x", "px"), camY = gsap.quickSetter(cam, "y", "px");
      const camZx = gsap.quickSetter(cam, "scaleX"), camZy = gsap.quickSetter(cam, "scaleY");
      const curZx = gsap.quickSetter(cursor, "scaleX"), curZy = gsap.quickSetter(cursor, "scaleY");
      const look = () => {
        camX(W / 2 - view.x * view.z);
        camY(H / 2 - view.y * view.z);
        camZx(view.z);
        camZy(view.z);
        curZx(1 / view.z);
        curZy(1 / view.z);
      };
      const shot = (from: Cam, to: Cam, at: number, duration: number, ease = "power2.inOut") =>
        tl.fromTo(view, { ...from }, { ...to, duration, ease, onUpdate: look }, at);
      const move = (from: { x: number; y: number }, to: { x: number; y: number }, at: number, duration: number, ease: string, ease2: string) => {
        go(cursor, { x: from.x }, { x: to.x }, at, duration, ease);
        go(cursor, { y: from.y }, { y: to.y }, at, duration, ease2);
      };

      /* the new page's film: plays while the timeline plays; stepped frame by frame while it is
         held (to record the film) */
      const sync = (playing: boolean) => {
        const t = tl.time() - LIVE;
        if (t < 0 || t > LIVE_FOR) return film.pause();
        if (Math.abs(film.currentTime - t) > 0.25 || !playing) film.currentTime = t;
        if (playing) void film.play().catch(() => {});
        else film.pause();
      };
      // the screens that are clips play while the film plays; stepped with it while it's held
      const clips = q("[data-screen] video") as HTMLVideoElement[];
      const clipsPlay = (on: boolean) => clips.forEach((v) => (on ? void v.play().catch(() => {}) : v.pause()));
      const clipsTo = () => clips.forEach((v) => {
        if (v.duration) v.currentTime = tl.time() % v.duration;
      });
      const stepClips = { t: 0 };
      tl.fromTo(stepClips, { t: 0 }, { t: 1, duration: HOME - OUT, ease: "none", onUpdate: () => tl.paused() && clipsTo() }, OUT);
      const clock = { t: 0 };
      tl.fromTo(clock, { t: 0 }, { t: LIVE_FOR, duration: LIVE_FOR, ease: "none", onUpdate: () => tl.paused() && sync(false) }, LIVE);

      // which layer shows the page: the old picture, the water, or the live new page
      const layer = (which: "old" | "water" | "live") => {
        show(page, which === "old");
        show(water, which === "water");
        gsap.set(live, { opacity: which === "live" ? 1 : 0 });
      };

      const first = () => {
        Object.assign(view, C_REST);
        look();
        drop.t = 0;
        uniforms.uNew = newTex!;
        draw();
        layer("old");
        film.pause();
        if (film.currentTime) film.currentTime = 0; // (rewound now, long before it's seen)
        gsap.set(cursor, { x: IN.x, y: IN.y });
        show(cursor, true);
        gsap.set(press, { scale: 1 });
        gsap.set(screens, { scale: 0, y: 0 });
        gsap.set(cam, { "--nr": "0px" });
        gsap.set(screens, { x: 0 });
        gsap.set(sheets, { x: 0, y: 0, scale: 1, rotation: 0, transformOrigin: "50% 50%" });
      };
      first();
      tl.call(first, [], 0);

      /* 1. the cursor glides in to the middle of the page and clicks */
      move(IN, CLICK, 0.6, 1.1, "power2.out", "sine.out");
      go(press, { scale: 1 }, { scale: 0.84 }, CLICK_AT - 0.14, 0.14, "power2.out");
      go(press, { scale: 0.84 }, { scale: 1 }, CLICK_AT, 0.4, "back.out(2)");
      // the page is a real thing (2D moves only, so it stays pin sharp): it dips under the press,
      // and takes the drop with a spring and a small wobble that dies away
      go(sheets, { scale: 1 }, { scale: 0.982 }, CLICK_AT - 0.14, 0.14, "power2.out");
      go(sheets, { scale: 0.982 }, { scale: 1 }, CLICK_AT, 1.2, "elastic.out(1, 0.38)");
      go(sheets, { rotation: 0 }, { rotation: 0.35 }, CLICK_AT, 0.12, "power2.out");
      go(sheets, { rotation: 0.35 }, { rotation: 0 }, CLICK_AT + 0.12, 1.1, "elastic.out(1, 0.35)");

      /* 2. the drop: the page turns to water (the same picture), the ripple runs out with the new
         page behind it, and the water settles */
      tl.call(() => layer("water"), [], CLICK_AT);
      tl.call(() => layer("old"), [], CLICK_AT - 0.001);
      tl.fromTo(drop, { t: 0 }, { t: 1, duration: DROP, ease: "none", onUpdate: draw }, CLICK_AT);
      move(CLICK, IN, CLICK_AT + 0.35, 0.9, "power2.in", "sine.in");
      tl.call(() => show(cursor, false), [], CLICK_AT + 1.3); // (gone, it stays gone: the camera will pull back past where it waits)
      tl.call(() => show(cursor, true), [], CLICK_AT + 1.299);

      /* 3. still water: the live new page takes over (the same picture) and plays */
      tl.call(() => { layer("live"); sync(tl.isActive()); }, [], LIVE);
      tl.call(() => layer("water"), [], LIVE - 0.001);

      /* 4. out: the new site on other screens pops in all round it, nearest first, and the view
         keeps breathing out a little */
      shot(C_REST, C_MAP, OUT, 1.6, "power3.inOut");
      screens.forEach((el, i) => pop(el, OUT + 0.5 + i * 0.07, false, 0.6));
      // and they float, each on its own slow beat
      screens.forEach((el, i) => {
        const at = OUT + 0.9 + i * 0.07, lift = 1.6 + (i % 3) * 0.6, beat = 1.3 + (i % 4) * 0.18;
        go(el, { y: 0 }, { y: -lift }, at, beat, "sine.inOut");
        go(el, { y: -lift }, { y: 0 }, at + beat, Math.max(0.4, HOME - at - beat), "sine.inOut");
      });
      // depth: as the view breathes out, the near screens slide a little more than the far ones
      screens.forEach((el, i) => go(el, { x: 0 }, { x: SCREEN_DEPTH[i] * 5 }, OUT + 1.6, HOME - OUT - 1.6, "sine.inOut"));
      screens.forEach((el, i) => go(el, { x: SCREEN_DEPTH[i] * 5 }, { x: 0 }, HOME, 0.35, "power2.in"));
      // the new page, live, lifts a hair, then settles for the pull-back
      go(sheets, { y: 0 }, { y: -0.8 }, LIVE + 0.05, 0.4, "sine.inOut");
      go(sheets, { y: -0.8 }, { y: 0 }, OUT - 0.4, 0.6, "sine.inOut");
      tl.fromTo(view, { ...C_MAP }, { ...C_DRIFT, duration: HOME - OUT - 1.6, ease: "sine.inOut", onUpdate: look }, OUT + 1.6);

      /* the whole site turns dark (every screen and the page itself, from the page out, like a
         theme switch) and light again; only the site, never the film's white */
      const NIGHT_R = Math.max(...SCREENS.flatMap((sc) => [sc.left, sc.left + sc.width].flatMap((x) => [sc.top, sc.top + sc.height].map((y) => Math.hypot(x - CLICK.x, y - CLICK.y))))) + 8;
      go(cam, { "--nr": "0px" }, { "--nr": `${NIGHT_R}px` }, NIGHT, 1.15, "power2.inOut");
      go(cam, { "--nr": `${NIGHT_R}px` }, { "--nr": "0px" }, DAY, 1.05, "power2.inOut");

      /* 5. back: the screens go, the camera comes in, and the water runs backwards: the ripples
         gather into the click and the old page is back. (The water takes the film's frame of
         the moment, so nothing jumps) */
      screens.forEach((el, i) => pop(el, HOME + (screens.length - 1 - i) * 0.035, true, 0.35));
      shot(C_DRIFT, C_REST, HOME + 0.2, 1.2, "power3.inOut");
      tl.call(() => {
        film.pause();
        if (film.videoWidth) {
          frameCanvas.width = film.videoWidth;
          frameCanvas.height = film.videoHeight;
          frameCanvas.getContext("2d")?.drawImage(film, 0, 0);
          frameTex = gl?.canvas(frameCanvas, frameTex);
          if (frameTex) uniforms.uNew = frameTex;
        }
        drop.t = 1;
        draw();
        layer("water");
      }, [], BACK);
      tl.fromTo(drop, { t: 1 }, { t: 0, duration: DROP, ease: "none", onUpdate: draw }, BACK + 0.001);
      // the page takes it the same way, backwards: the wobble gathers, and it lets go as the water
      // closes
      go(sheets, { scale: 1 }, { scale: 0.982 }, BACK_DONE - 1.2, 1.2, "elastic.in(1, 0.38)");
      go(sheets, { scale: 0.982 }, { scale: 1 }, BACK_DONE, 0.45, "back.out(2)");
      tl.call(() => layer("old"), [], BACK_DONE);
      tl.call(() => layer("water"), [], BACK_DONE - 0.001);
      tl.set({}, {}, END_AT);

      // (in development, the timeline can be stepped from outside, to record the film)
      if (process.env.NODE_ENV !== "production") (window as unknown as { __vx?: gsap.core.Timeline }).__vx = tl;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        tl.time(OUT + 1.8);
        return;
      }
      // the case page continues the film from where its home card was; the card tells where it is
      const from = hero ? takeFilm(slug) : null;
      if (from !== null) tl.time(from % tl.duration());
      if (!hero) registerFilm(slug, { time: () => tl.time(), playing: () => tl.isActive(), tl });
      let held = false, seen = false; // (held: paused by a click on the case page)
      const io = new IntersectionObserver(([e]) => {
        seen = e.isIntersecting;
        if (seen && !held) tl.play();
        else tl.pause();
        sync(seen && !held);
        clipsPlay(seen && !held);
      });
      io.observe(root);
      const unclick = hero
        ? pauseOnClick(root, () => {
            held = !held;
            if (held || !seen) tl.pause();
            else tl.play();
            sync(seen && !held);
            clipsPlay(seen && !held);
            return held;
          })
        : () => {};
      return () => {
        unclick();
        io.disconnect();
        film.pause();
        if (!hero) registerFilm(slug, null);
      };
    }, root);
    return () => {
      unwait();
      ctx.revert();
      gl?.dispose();
      canvas.remove();
    };
  }, [hero, slug]);

  return (
    <div ref={stageRef} className="film-stage vx-stage" data-stage="">
      <div className="vx-world" style={{ width: W, height: H, transform: `translate(-50%, -50%) scale(${s})` }}>
        <div className="vx-cam" data-cam="">
          {/* the new site on other screens, waiting as points */}
          {SCREENS.map((sc) => (
            <div key={sc.src} data-screen="" className="vx-screen" style={{ left: sc.left, top: sc.top, width: sc.width, height: sc.height, ["--nx" as string]: `${CLICK.x - sc.left}px`, ["--ny" as string]: `${CLICK.y - sc.top}px` }}>
              {sc.clip ? (
                <>
                  <video src={clipOf(sc.src)} poster={sc.src} muted loop playsInline preload="auto" />
                  <video src={clipOf(darkOf(sc.src))} poster={darkOf(sc.src)} muted loop playsInline preload="auto" className="vx-night" />
                </>
              ) : (
                <>
                  <img src={sc.src} alt="" />
                  <img src={darkOf(sc.src)} alt="" className="vx-night" />
                </>
              )}
            </div>
          ))}

          {/* the old page */}
          <div data-page="" data-sheet="" className="vx-page" style={CARD}>
            <img src={OLD} alt="" />
          </div>

          {/* the page as water (while the drop changes it) */}
          <div data-water="" data-sheet="" className="vx-page vx-water" style={{ ...CARD, visibility: "hidden" }} />

          {/* the new page, live */}
          <div data-live="" data-sheet="" className="vx-page vx-live" style={{ ...CARD, opacity: 0 }}>
            <img src={NEW} alt="" />
            <video data-film="" className="vx-film" src={FILM} muted playsInline preload="auto" />
            <img src={SITE_DARK} alt="" className="vx-night" style={{ ["--nx" as string]: `${CLICK.x - CARD.left}px`, ["--ny" as string]: `${CLICK.y - CARD.top}px` }} />
          </div>

          {/* the designer's hand */}
          <div data-cursor="" className="vx-cursor">
            <span data-press="" className="vx-press">
              <svg width="16" height="16" viewBox="0 0 12 12" aria-hidden="true">
                <path d="M1 1l9.2 4-3.9 1.3L4.9 10.2z" fill="#34322e" stroke="#fff" strokeWidth="0.9" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
