"use client";

import { useEffect, useRef } from "react";
import { afterMorph } from "@/components/motion/afterMorph";
import { EDGE, createEdgeGl, type EdgeGl } from "@/components/home/rail/edgeGl";

/* A picture that runs off one side of the window and bends there, the way the case row on
   the home page bends at the screen edges: towards the window edge it's pulled wider, flares
   taller, blurs, splits its colours a little and picks up the soft coloured rim. The whole
   picture always stays flat and readable: it ends where the bend starts, and only its last
   pixels are dragged out through the bend to the window edge. It's the home row's own engine (rail/edgeGl) with one
   card in it, drawn where the picture really is, so only the side that touches the window
   bends. The bent part shows the live picture: a playing video plays there too, and the
   light/dark switch follows. Scrolling fast pulls the edge a little harder. */

const TALL = 1.6; // the drawing is this many pictures tall, so the flare has room above and below
const FLARE = 0.26; // a whole picture flares less than the home row's cards, so it stays beside its words

export function EdgeMedia({ side, children }: { side: "left" | "right"; children: React.ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // (the WebGL starts once any page transition has finished: compiling it mid-morph stalls the morph)
    let undo: (() => void) | void;
    const unwait = afterMorph(() => (undo = setup()));
    return () => {
      unwait();
      undo?.();
    };

    function setup() {
    const el = wrap.current, b = box.current, h = host.current;
    if (!el || !b || !h) return;

    // what's showing in the picture right now: the video once it has a frame (its poster
    // until then), otherwise the image that's visible (light or dark)
    const poster = new Image();
    const live = () => {
      // a picture that hands over its own (the light/dark switch, mid-circle)
      const own = b.querySelector<HTMLElement & { edgeLive?: () => TexImageSource | null }>("[data-edge-live]");
      if (own?.edgeLive) return own.edgeLive();
      const v = b.querySelector("video");
      if (v) {
        if (v.readyState >= 2) return v;
        if (v.poster && poster.src !== new URL(v.poster, location.href).href) poster.src = v.poster;
        return poster.complete && poster.naturalWidth ? poster : null;
      }
      const imgs = Array.from(b.querySelectorAll("img")).filter((i) => i.complete && i.naturalWidth && getComputedStyle(i).opacity !== "0");
      return imgs[imgs.length - 1] ?? null;
    };

    // on narrow screens the picture runs the full width under its words: no bend there
    if (window.innerWidth < 860) return;
    let gl: EdgeGl | null = null;
    try {
      // the picture's share of the box (the rest is its edge, dragged out), anchored on its inner side
      gl = createEdgeGl(h, [live], () => off(), { flare: FLARE, span: () => span, anchor: side === "left" ? "right" : "left" });
    } catch {
      return; // no WebGL2: the plain picture
    }
    const off = () => {
      gl?.dispose();
      gl = null;
      b.style.maskImage = "";
      cancelAnimationFrame(raf);
    };

    let W = 0, bw = 0, bh = 0, left = 0, span = 1;
    const measure = () => {
      if (!gl) return;
      W = document.documentElement.clientWidth;
      bw = b.offsetWidth;
      bh = b.offsetHeight;
      // the drawing spans the whole window width, from its left edge, centred on the picture
      h.style.left = `${-el.getBoundingClientRect().left}px`;
      h.style.width = `${W}px`;
      h.style.height = `${bh * TALL}px`;
      left = b.getBoundingClientRect().left; // the picture's place across the window
      // the picture itself ends where the bend starts, so all of it stays flat; past that only
      // its last pixels are dragged out to the window edge
      const a = (EDGE.zone * W) / 2, s = EDGE.seamPx;
      const flat = side === "right" ? W / 2 + a - left : left + bw - (W / 2 - a);
      span = Math.min(1, Math.max(0.2, flat / bw));
      b.style.setProperty("--span", span.toFixed(4));
      el.style.setProperty("--span", span.toFixed(4)); // the glow behind the picture (CSS) uses it too
      bh = b.offsetHeight;
      h.style.height = `${bh * TALL}px`;
      gl.resize({ width: W, height: bh * TALL, cardW: bw, cardH: bh });
      // the real picture shows up to where the bend starts, fading into the drawn one over the seam
      b.style.maskImage = `linear-gradient(to right, transparent ${W / 2 - a - left}px, #000 ${W / 2 - a + s - left}px, #000 ${W / 2 + a - s - left}px, transparent ${W / 2 + a - left}px)`;
    };

    // scrolling fast pulls the edge a little harder, then it eases back
    let speed = 0, lastY = window.scrollY, lastT = performance.now();
    let raf = 0, seen = false;
    const tick = (now: number) => {
      const dt = Math.max(1, now - lastT) / 1000;
      const v = Math.abs(window.scrollY - lastY) / dt;
      lastY = window.scrollY;
      lastT = now;
      speed += (Math.min(1, v / 2600) - speed) * Math.min(1, dt * 6);
      if (speed < 0.002) speed = 0;
      gl?.render({ centres: [left + bw / 2], zone: EDGE.zone, speed: +speed.toFixed(3), now });
      raf = seen && gl ? requestAnimationFrame(tick) : 0;
    };

    const ro = new ResizeObserver(measure);
    ro.observe(b);
    window.addEventListener("resize", measure);
    const io = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting;
        if (seen && !raf && gl) {
          lastY = window.scrollY;
          raf = requestAnimationFrame(tick);
        }
      },
      { rootMargin: "20% 0px" },
    );
    io.observe(el);
    measure();

    return () => {
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("resize", measure);
      off();
    };
    }
  }, [side]);

  return (
    <div ref={wrap} className="edge-media" data-side={side}>
      <div ref={box} className="edge-media-box">
        {children}
      </div>
      <div ref={host} className="edge-media-gl" aria-hidden="true" />
    </div>
  );
}
