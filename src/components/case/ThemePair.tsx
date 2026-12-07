"use client";

import { useEffect, useRef, useState } from "react";
import { afterMorph } from "@/components/motion/afterMorph";
import gsap from "gsap";

/* One scene in both themes, with the switch from velory.com. Switching, the other theme spreads
   out from the switch as a circle (and draws back into it), the way a real theme switch
   feels. Until someone clicks it, it switches by itself every few seconds while it's on
   screen. With a caption it is a page capture, framed like the other screenshots, and the frame
   around it goes dark too.

   The bent edges round the picture (case/EdgeMedia) draw what the picture shows: while the
   circle moves, this hands them the same picture, light with the dark circle on it, frame by
   frame (`edgeLive` on the element with data-edge-live), so the edges and the picture never
   disagree. */

const AUTO_EVERY = 3.4; // seconds between switches it does by itself
const WIPE = 0.85; // seconds for the circle to cover the picture (or draw back)

type Live = HTMLElement & { edgeLive?: () => CanvasImageSource | null };

export function ThemePair({ light, dark, alt, caption, free }: { light: string; dark: string; alt: string; caption?: string; free?: boolean }) {
  const [isDark, setDark] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const touched = useRef(false); // once someone clicks, it only switches when they do
  const wipe = useRef<{ r: number; to: boolean } | null>(null);

  // the circle: from the switch, as big as needed to cover the whole picture
  useEffect(() => {
    // (set up once any page transition has finished: it measures the page)
    let undo: (() => void) | void;
    const unwait = afterMorph(() => (undo = setup()));
    return () => {
      unwait();
      undo?.();
    };
    function setup() {
    const frame = frameRef.current as Live | null, button = buttonRef.current;
    if (!frame || !button) return;
    const imgs = frame.querySelectorAll("img");
    const lightImg = imgs[0], darkImg = imgs[1];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const origin = () => {
      const f = frame.getBoundingClientRect(), b = button.getBoundingClientRect();
      const x = b.left + b.width / 2 - f.left, y = b.top + b.height / 2 - f.top;
      const far = Math.max(Math.hypot(x, y), Math.hypot(f.width - x, y), Math.hypot(x, f.height - y), Math.hypot(f.width - x, f.height - y));
      return { x, y, far, w: f.width, h: f.height };
    };
    const place = (r: number) => {
      const o = origin();
      frame.style.setProperty("--wipe-x", `${o.x}px`);
      frame.style.setProperty("--wipe-y", `${o.y}px`);
      frame.style.setProperty("--wipe-r", `${r}px`);
    };

    // the same picture for the bent edges: light, with the dark circle on it (two canvases in
    // turn, so the edges see a new picture each frame and take it)
    const pads = [document.createElement("canvas"), document.createElement("canvas")];
    let pad = 0;
    const compose = () => {
      const w = wipe.current;
      if (!w || !lightImg.naturalWidth || !darkImg.naturalWidth) return null;
      const o = origin();
      const iw = lightImg.naturalWidth, ih = lightImg.naturalHeight;
      const c = pads[(pad = 1 - pad)];
      const scale = Math.min(1, 1000 / iw);
      c.width = Math.round(iw * scale);
      c.height = Math.round(ih * scale);
      const g = c.getContext("2d");
      if (!g) return null;
      // the frame shows the picture like object-fit: cover, centred
      const k = Math.max(o.w / iw, o.h / ih), dx = (o.w - iw * k) / 2, dy = (o.h - ih * k) / 2;
      g.drawImage(lightImg, 0, 0, c.width, c.height);
      g.save();
      g.beginPath();
      g.arc(((o.x - dx) / k) * scale, ((o.y - dy) / k) * scale, (w.r / k) * scale, 0, Math.PI * 2);
      g.clip();
      g.drawImage(darkImg, 0, 0, c.width, c.height);
      g.restore();
      return c;
    };
    frame.edgeLive = () => {
      if (wipe.current) return compose();
      const shown = frame.classList.contains("is-dark") ? darkImg : lightImg;
      return shown.complete && shown.naturalWidth ? shown : null;
    };

    let tween: gsap.core.Tween | null = null;
    const go = (toDark: boolean) => {
      tween?.kill();
      const o = origin();
      const from = wipe.current?.r ?? (toDark ? 0 : o.far);
      if (reduce) {
        place(toDark ? o.far : 0);
        wipe.current = null;
        return;
      }
      wipe.current = { r: from, to: toDark };
      tween = gsap.to(wipe.current, {
        r: toDark ? o.far : 0,
        duration: WIPE,
        ease: toDark ? "power2.inOut" : "power2.inOut",
        onUpdate: () => place(wipe.current?.r ?? 0),
        onComplete: () => {
          wipe.current = null;
        },
      });
    };
    (frame as Live & { goTheme?: (d: boolean) => void }).goTheme = go;
    place(0);

    // by itself, while on screen, until someone clicks
    let timer = 0, seen = false;
    const loop = () => {
      window.clearTimeout(timer);
      if (reduce || touched.current || !seen) return;
      timer = window.setTimeout(() => {
        if (touched.current || !seen) return;
        setDark((d) => !d);
        loop();
      }, AUTO_EVERY * 1000);
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      loop();
    }, { threshold: 0.35 });
    io.observe(frame);

    return () => {
      io.disconnect();
      window.clearTimeout(timer);
      tween?.kill();
      delete frame.edgeLive;
    };
    }
  }, []);

  // each change of theme runs the circle
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const frame = frameRef.current as (HTMLElement & { goTheme?: (d: boolean) => void }) | null;
    frame?.goTheme?.(isDark);
  }, [isDark]);

  const toggle = (
    <button
      ref={buttonRef}
      type="button"
      className="case-pair-toggle"
      aria-pressed={isDark}
      aria-label="Dark mode"
      onClick={() => {
        touched.current = true;
        setDark((d) => !d);
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" />
      </svg>
      <span>{isDark ? "Dark" : "Light"}</span>
    </button>
  );
  const pictures = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={light} alt={alt} className="case-pair-light" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={dark} alt="" aria-hidden="true" className="case-pair-dark" />
    </>
  );

  // on its own, no card around it (the caption is placed by the page)
  if (free)
    return (
      <div ref={frameRef} data-edge-live="" className={`case-pair-frame case-pair ${isDark ? "is-dark" : ""}`}>
        {pictures}
        {toggle}
      </div>
    );

  if (caption)
    return (
      <figure className={`case-media case-media-shot case-pair ${isDark ? "is-dark" : ""}`}>
        <div ref={frameRef} data-edge-live="" className="case-pair-frame">
          {pictures}
        </div>
        <figcaption className="t-label">{caption}</figcaption>
        {toggle}
      </figure>
    );

  return (
    <div ref={frameRef} data-edge-live="" className={`case-media case-pair ${isDark ? "is-dark" : ""}`}>
      {pictures}
      {toggle}
    </div>
  );
}
