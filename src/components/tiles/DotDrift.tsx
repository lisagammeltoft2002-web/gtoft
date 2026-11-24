"use client";

import { useEffect, useRef } from "react";

/* The hobbies' dots, loose: the same tiny sky-blue dots (same size, same softness, nearer
   ones a little bigger and stronger, further ones fainter) gathered into three soft clouds
   that drift slowly round the card, round the words, each one turning in 3D as it goes, like
   the hobbies sculptures turn. Every dot shimmers a little, so nothing is ever still. The
   cursor pushes them aside and a spring brings them back (the hobbies' feel). Dots that pass
   behind the words fade, so the words always read. One canvas; it rests off screen, and with
   reduced motion it's a still picture. */

const CLOUDS = 3;
const PER_CLOUD = 1900;
const COUNT = CLOUDS * PER_CLOUD;
const COLOR = "rgb(91 139 208)"; // --sky, the hobbies' blue
const DOT_PX = 1.1; // the hobbies' dot size, CSS px (nearer bigger, further smaller)
const ALPHA = 0.62, BACK_ALPHA = 0.22; // the hobbies' strength, and how faint the furthest get
const SIGMA = 0.062; // how big a cloud is, share of the card (most dots within 2× this)
const ORBIT = [0.36, 0.37]; // how far from the middle the clouds travel, across and down
const LAP = 80; // seconds for a cloud to go once round the card
const TURN = 0.42; // radians per second each cloud turns (the hobbies' pace)
const PERSP = 4; // in cloud sizes: lower is a stronger 3D look
const SHIMMER = 0.0022; // each dot's own little wobble, share of the card
const HOVER_R = 34, HOVER_PUSH = 200, BACK_K = 25, BACK_D = 9; // the hobbies' hover feel

const gauss = () => {
  const u = 1 - Math.random(), v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

export function DotDrift() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // per dot: its place in its cloud (a soft ball, a little wider than tall), a seed, the push
    const ax = new Float32Array(COUNT), ay = new Float32Array(COUNT), az = new Float32Array(COUNT);
    const seed = new Float32Array(COUNT);
    const ox = new Float32Array(COUNT), oy = new Float32Array(COUNT), vx = new Float32Array(COUNT), vy = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      ax[i] = gauss() * SIGMA * 1.25;
      ay[i] = gauss() * SIGMA * 0.85;
      az[i] = gauss() * SIGMA * 1.25;
      seed[i] = Math.random() * 100;
    }
    // where each dot is on the card this frame (before the push), and how near (0..1)
    const sx = new Float32Array(COUNT), sy = new Float32Array(COUNT), near = new Float32Array(COUNT);

    let w = 0, h = 0;
    const size = () => {
      // clientWidth, not the on-screen box: the card is often scaled down in the ring
      w = cv.clientWidth;
      h = cv.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.max(1, Math.round(w * dpr));
      cv.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    // the cursor, in the card's own px (from its on-screen box: close enough through the tilt)
    let mx = -1e4, my = -1e4;
    const move = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      if (!r.width) return;
      mx = ((e.clientX - r.left) / r.width) * w;
      my = ((e.clientY - r.top) / r.height) * h;
    };

    const place = (t: number) => {
      for (let c = 0; c < CLOUDS; c++) {
        // the cloud's way round the card, each a third of a lap apart
        const a = (t / LAP) * Math.PI * 2 + (c / CLOUDS) * Math.PI * 2 + 0.6;
        const cx = 0.5 + ORBIT[0] * Math.cos(a), cy = 0.48 + ORBIT[1] * Math.sin(a);
        // and its turn, tipped a little towards you so it reads as a ball, not a smear
        const yaw = t * TURN + c * 2.1, cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
        const tip = 0.35, ct = Math.cos(tip), st = Math.sin(tip);
        for (let i = c * PER_CLOUD; i < (c + 1) * PER_CLOUD; i++) {
          const s = seed[i];
          const px = ax[i] + Math.sin(s * 41 + t * 1.7) * SHIMMER;
          const py = ay[i] + Math.sin(s * 37 + t * 1.3) * SHIMMER;
          const pz = az[i] + Math.sin(s * 29 + t * 1.5) * SHIMMER;
          const x1 = px * cyaw + pz * syaw, z1 = -px * syaw + pz * cyaw;
          const y2 = py * ct - z1 * st, z2 = py * st + z1 * ct;
          const k = PERSP / (PERSP - z2 / SIGMA);
          sx[i] = (cx + x1 * k) * w;
          sy[i] = (cy + y2 * k) * w + (cy * h - cy * w); // clouds keep their round shape on any card
          near[i] = Math.min(1, Math.max(0, z2 / (SIGMA * 2.5) * 0.5 + 0.5));
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = COLOR;
      for (let i = 0; i < COUNT; i++) {
        const px = sx[i] + ox[i], py = sy[i] + oy[i];
        // fading where the words are: the middle of the card
        const dx = px / w - 0.5, dy = py / h - 0.47;
        const mid = Math.min(1, Math.hypot(dx * 1.15, dy * 1.6) / 0.4);
        const room = 0.12 + 0.88 * mid * mid;
        const n = near[i];
        ctx.globalAlpha = ALPHA * (BACK_ALPHA + (1 - BACK_ALPHA) * n) * room;
        const d = DOT_PX * (0.7 + 0.65 * n);
        ctx.fillRect(px - d / 2, py - d / 2, d, d);
      }
      ctx.globalAlpha = 1;
    };

    let raf = 0, last = 0, seen = true;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      place(now / 1000);
      for (let i = 0; i < COUNT; i++) {
        // the cursor pushes them aside; a spring brings them home (the hobbies' feel)
        const dx = sx[i] + ox[i] - mx, dy = sy[i] + oy[i] - my;
        if (dx * dx + dy * dy < HOVER_R * HOVER_R) {
          const d = Math.hypot(dx, dy) || 0.01;
          const f = (1 - d / HOVER_R) * HOVER_PUSH * dt * 60;
          vx[i] += (dx / d) * f;
          vy[i] += (dy / d) * f;
        }
        if (ox[i] || oy[i] || vx[i] || vy[i]) {
          vx[i] += (-BACK_K * ox[i] - BACK_D * vx[i]) * dt;
          vy[i] += (-BACK_K * oy[i] - BACK_D * vy[i]) * dt;
          ox[i] += vx[i] * dt;
          oy[i] += vy[i] * dt;
          if (Math.abs(ox[i]) + Math.abs(oy[i]) + Math.abs(vx[i]) + Math.abs(vy[i]) < 0.01) ox[i] = oy[i] = vx[i] = vy[i] = 0;
        }
      }
      draw();
      raf = seen ? requestAnimationFrame(tick) : 0;
    };

    size();
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen && !raf && !still) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    });
    io.observe(cv);
    if (still) {
      place(0);
      draw();
    } else {
      window.addEventListener("pointermove", move, { passive: true });
      raf = requestAnimationFrame(tick);
    }
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", move);
    };
  }, []);

  return <canvas ref={ref} className="dot-drift" aria-hidden="true" />;
}
