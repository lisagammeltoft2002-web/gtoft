"use client";

import { useEffect, useRef, useState } from "react";
import { Arrow } from "@/components/cases/Film";

/* The end of the home page: only the way to reach Lisa, in the middle, with sunflowers from
   her own photos gathered on both sides. The flowers are real heads lifted out of the photos
   and cleaned so nothing of the field behind them shows (no leaves, no green between the
   petals), and every one is whole: each sits fully inside the footer with room around it
   (keepInside below nudges any that a screen size would push past an edge). They stand at
   three depths: the ones further back are smaller and a little out of focus, like in the
   photos; the near ones are sharp and cast a soft shadow on the page. As the footer scrolls
   into view they bloom where they stand, the far ones first. Then they sway, and like
   sunflowers turning to the sun, they turn a little to face the cursor (or the form, when
   there's no cursor). With reduced motion they simply stand. */

type Flower = {
  src: string;
  /** centre, % of the footer: desktop then phone / tall screens */
  x: number; y: number; mx: number; my: number;
  /** width in vw: desktop then phone; px cap */
  w: number; mw: number; max: number;
  /** resting turn in degrees, mirrored, how far back (0 near … 1 far) */
  r: number; flip?: boolean; depth: number;
  /** a flower tucked behind this one (centre and width in % of this one's box): the
      sunflower seen from behind, with its stem. The photo ends at one side of it, so that
      side sits behind this flower; they move together, so it stays hidden on every screen */
  tuck?: { src: string; x: number; y: number; w: number; flip?: boolean };
};

const F = "/images/home/sunflowers";
const BACK = `${F}/sf-back.webp`, BIG = `${F}/sf-big.webp`, BIG_FAR = `${F}/sf-big-far.webp`, OPEN = `${F}/sf-open.webp`, SMALL = `${F}/sf-small.webp`;
// far ones first, so the near ones paint on top
const FLOWERS: Flower[] = [
  // left, gathered low
  { src: BIG_FAR, x: 8, y: 28, mx: 22, my: 23, w: 8.5, mw: 15, max: 150, r: 24, depth: 1 },
  { src: SMALL, x: 21, y: 34, mx: 88, my: 77, w: 5, mw: 12, max: 90, r: -8, depth: 1 },
  { src: OPEN, x: 6, y: 89, mx: 10, my: 75, w: 6, mw: 12, max: 100, r: 30, depth: 1 },
  { src: SMALL, x: 27, y: 73, mx: 90, my: 95, w: 4.5, mw: 10, max: 80, r: 12, depth: 0.5 },
  { src: OPEN, x: 24, y: 86, mx: 72, my: 88, w: 10, mw: 28, max: 170, r: 16, depth: 0.45 },
  { src: BIG, x: 13, y: 62, mx: 30, my: 87, w: 20, mw: 44, max: 340, r: -8, depth: 0 },
  // right, gathered high
  { src: SMALL, x: 93, y: 11, mx: 12, my: 13, w: 5, mw: 12, max: 90, r: 10, flip: true, depth: 1 },
  { src: BIG_FAR, x: 92, y: 67, mx: 60, my: 77, w: 8, mw: 14, max: 140, r: -20, flip: true, depth: 1 },
  { src: SMALL, x: 86, y: 86, mx: 50, my: 25, w: 5, mw: 9, max: 90, r: -14, flip: true, depth: 0.9 },
  { src: OPEN, x: 78, y: 58, mx: 90, my: 25, w: 8, mw: 14, max: 140, r: -26, flip: true, depth: 0.5 },
  { src: BIG_FAR, x: 76, y: 14, mx: 33, my: 9, w: 10, mw: 24, max: 170, r: 30, flip: true, depth: 0.5 },
  { src: OPEN, x: 82, y: 33, mx: 60, my: 14, w: 16, mw: 40, max: 290, r: 12, flip: true, depth: 0, tuck: { src: BACK, x: 101, y: 74, w: 80, flip: true } },
];

const LOOK = 16; // most a flower turns towards the cursor, degrees (near ones; far ones less)
const SWAY = 2.4; // degrees of sway (far ones a little more: thinner stems)
const ROOM = 12; // px every flower keeps from the footer's edges

type Status = "idle" | "sending" | "sent" | "error";

/* every flower whole: measure each one as it rests (its turn included, plus a little for the
   sway) and, if it would cross an edge of the footer, move it back inside */
function keepInside(foot: HTMLElement) {
  const W = foot.clientWidth, H = foot.clientHeight;
  foot.querySelectorAll<HTMLElement>(".sf").forEach((it, i) => {
    const img = it.querySelector<HTMLElement>(".sf-main");
    if (!img) return;
    const w = it.offsetWidth, h = img.offsetHeight || w;
    const a = ((Math.abs(FLOWERS[i].r) + 5) * Math.PI) / 180;
    // how far the flower reaches from its centre, each way (with a flower tucked behind it,
    // as far as that one reaches too)
    let l = (w * Math.abs(Math.cos(a)) + h * Math.abs(Math.sin(a))) / 2, r = l;
    let t = (w * Math.abs(Math.sin(a)) + h * Math.abs(Math.cos(a))) / 2, b = t;
    const tk = it.querySelector<HTMLElement>(".sf-tuck");
    if (tk) {
      const tx = tk.offsetLeft - w / 2, ty = tk.offsetTop - h / 2; // its centre from this one's
      const hw = tk.offsetWidth / 2 + 6, hh = (tk.offsetHeight || tk.offsetWidth) / 2 + 6;
      l = Math.max(l, hw - tx); r = Math.max(r, tx + hw);
      t = Math.max(t, hh - ty); b = Math.max(b, ty + hh);
    }
    const cx = it.offsetLeft, cy = it.offsetTop; // the centre (it's drawn at -50%, -50%)
    let dx = 0, dy = 0;
    if (cx - l < ROOM) dx = ROOM - (cx - l);
    else if (cx + r > W - ROOM) dx = W - ROOM - (cx + r);
    if (cy - t < ROOM) dy = ROOM - (cy - t);
    else if (cy + b > H - ROOM) dy = H - ROOM - (cy + b);
    it.style.setProperty("--dx", `${dx.toFixed(1)}px`);
    it.style.setProperty("--dy", `${dy.toFixed(1)}px`);
  });
}

export function SunFooter({ title, email, linkedin, name, year }: { title: string; email: string; linkedin: string; name: string; year: number }) {
  const ref = useRef<HTMLElement>(null);
  const [status, setStatus] = useState<Status>("idle");

  // whole flowers on every screen, also with reduced motion
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => keepInside(el);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    el.querySelectorAll("img").forEach((im) => im.addEventListener("load", fit));
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const items = Array.from(el.querySelectorAll<HTMLElement>(".sf"));
    const imgs = items.map((it) => it.querySelector<HTMLElement>(".sf-main")!);
    const phase = items.map((_, i) => i * 1.7 + 0.4);
    // each flower's smoothed turn towards what it looks at
    const yaw = items.map(() => 0), pitch = items.map(() => 0), roll = items.map(() => 0);
    let px: number | null = null, py = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      px = e.clientX;
      py = e.clientY;
    };
    const leave = () => (px = null);

    let raf = 0, seen = false, last = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      const t = now / 1000;
      const box = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 while the footer's top is at the bottom of the screen, 1 once most of it shows
      const p = Math.min(1, Math.max(0, (vh - box.top) / (Math.min(box.height, vh) * 0.8)));
      // what they look at: the cursor, or the form in the middle
      const lx = px ?? box.left + box.width / 2;
      const ly = px === null ? box.top + box.height * 0.5 : py;
      items.forEach((it, i) => {
        const f = FLOWERS[i];
        // bloom where it stands: far ones open first, near ones last (never from outside, so
        // a flower is never cut, not even while it arrives)
        const delay = (1 - f.depth) * 0.35;
        const q = Math.min(1, Math.max(0, (p - delay) / (1 - delay)));
        const e = 1 - Math.pow(1 - q, 3);
        const r = it.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const near = 1 - f.depth * 0.6;
        const ty = Math.max(-1, Math.min(1, (lx - cx) / (box.width * 0.5))) * LOOK * near;
        const tp = Math.max(-1, Math.min(1, (ly - cy) / (box.height * 0.6))) * -LOOK * 0.6 * near;
        const tr = Math.max(-1, Math.min(1, (lx - cx) / box.width)) * 4 * near;
        const k = 1 - Math.exp(-dt * 2.6); // slow, like a flower
        yaw[i] += (ty - yaw[i]) * k;
        pitch[i] += (tp - pitch[i]) * k;
        roll[i] += (tr - roll[i]) * k;
        const sway = Math.sin(t * 0.55 + phase[i]) * SWAY * (0.7 + f.depth * 0.6) + Math.sin(t * 1.3 + phase[i] * 2) * 0.4;
        const side = f.x < 50 ? -1 : 1;
        it.style.opacity = e.toFixed(3);
        it.style.transform = `scale(${(0.55 + 0.45 * e).toFixed(3)})`;
        imgs[i].style.transform = `rotate(${(f.r + sway + roll[i] + (1 - e) * side * -40).toFixed(2)}deg) rotateY(${yaw[i].toFixed(2)}deg) rotateX(${pitch[i].toFixed(2)}deg)${f.flip ? " scaleX(-1)" : ""}`;
      });
      raf = seen ? requestAnimationFrame(tick) : 0;
    };
    const io = new IntersectionObserver(([en]) => {
      seen = en.isIntersecting;
      if (seen && !raf) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    });
    io.observe(el);
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);

  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const from = String(data.get("email") ?? "").trim();
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: from, company: data.get("company") ?? "" }),
      });
      if (res.ok) {
        setStatus("sent");
        form.reset();
        return;
      }
      if (res.status === 503) {
        // no mail service set up yet: hand it to the visitor's own mail app
        window.location.href = `mailto:${email}?subject=${encodeURIComponent("Hello from your portfolio")}&body=${encodeURIComponent(`Hi Lisa, you can reach me at ${from}.`)}`;
        setStatus("idle");
        return;
      }
      setStatus("error");
    } catch {
      setStatus("error");
    }
  };

  return (
    <footer ref={ref} className="sun-foot" aria-labelledby="sun-foot-title">
      <div className="sun-flowers" aria-hidden="true">
        {FLOWERS.map((f, i) => (
          <div
            key={i}
            className="sf"
            data-depth={f.depth >= 0.9 ? "far" : f.depth >= 0.4 ? "mid" : "near"}
            style={
              {
                "--x": `${f.x}%`, "--y": `${f.y}%`, "--mx": `${f.mx}%`, "--my": `${f.my}%`,
                "--w": `${f.w}vw`, "--w-vh": `${(f.w * 1.6).toFixed(2)}svh`, "--mw": `${f.mw}vw`, "--max": `${f.max}px`,
              } as React.CSSProperties
            }
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="sf-main" src={f.src} alt="" loading="lazy" decoding="async" style={{ transform: `rotate(${f.r}deg)${f.flip ? " scaleX(-1)" : ""}` }} />
            {f.tuck && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className="sf-tuck"
                src={f.tuck.src}
                alt=""
                loading="lazy"
                decoding="async"
                style={{ left: `${f.tuck.x}%`, top: `${f.tuck.y}%`, width: `${f.tuck.w}%`, transform: `translate(-50%, -50%)${f.tuck.flip ? " scaleX(-1)" : ""}` }}
              />
            )}
          </div>
        ))}
      </div>

      <div className="sun-foot-body">
        <h2 id="sun-foot-title" className="sun-foot-title">{title}</h2>
        <form className="sun-form" onSubmit={send} data-status={status}>
          <label htmlFor="sun-email" className="sr-only">Your email</label>
          <input id="sun-email" name="email" type="email" required autoComplete="email" spellCheck={false} placeholder="Your email" disabled={status === "sending"} />
          {/* a field people can't see: bots fill it in, people don't */}
          <input name="company" type="text" tabIndex={-1} autoComplete="off" className="sun-trap" aria-hidden="true" />
          <button type="submit" className="case-cta sun-send" aria-label="Send" disabled={status === "sending"}>
            <Arrow />
          </button>
        </form>
        <p className="sun-status" role="status" aria-live="polite">
          {status === "sent" && "Thank you! I’ll write back soon."}
          {status === "error" && (
            <>
              That didn’t go through. Write to me at <a href={`mailto:${email}`}>{email}</a> instead.
            </>
          )}
        </p>
        <ul className="sun-links">
          <li>
            <a href={`mailto:${email}`}>{email}</a>
          </li>
          <li>
            <a href={linkedin} target="_blank" rel="noreferrer">
              LinkedIn <span aria-hidden="true">↗</span>
            </a>
          </li>
        </ul>
        <p className="sun-copy">
          © {year} {name}
        </p>
      </div>
    </footer>
  );
}
