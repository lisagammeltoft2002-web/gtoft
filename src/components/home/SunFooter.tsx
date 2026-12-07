"use client";

import { useEffect, useRef, useState } from "react";
import { Arrow } from "@/components/Arrow";
import { TypeLine } from "@/components/TypeLine";

/* The end of the home page: only the way to reach Lisa, in the middle, with sunflowers from
   her own photos gathered round it like a bouquet: big and close together on both sides and
   in a band underneath, never over the words. The flowers are real heads lifted out of the
   photos and cleaned so nothing of the field behind them shows (no leaves, no green between
   the petals). arrange() below measures the words and places each flower clear of them on
   every screen; the outer ones grow in from past the left and right edges (whole at the bottom). They stand at
   three depths: the ones further back are smaller and a little out of focus, like in the
   photos; the near ones are sharp and cast a soft shadow on the page. As the footer scrolls
   into view they bloom where they stand, the far ones first. Then they sway, and like
   sunflowers turning to the sun, they turn a little to face the cursor (or the form, when
   there's no cursor). With reduced motion they simply stand. */

type Side = "l" | "r" | "b";
type Flower = {
  src: string;
  /** which side of the words it stands on: left, right or below */
  side: Side;
  /** where in that side: u along it (top → bottom on the sides, left → right below), v across
      it (0 the outer edge of the footer … 1 right next to the words) */
  u: number; v: number;
  /** size, as a share of the footer's flower size (see arrange) */
  k: number;
  /** resting turn in degrees, mirrored, how far back (0 near … 1 far) */
  r: number; flip?: boolean; depth: number;
  /** a flower tucked behind this one (centre and width in % of this one's box): the
      sunflower seen from behind, with its stem. The photo ends at one side of it, so that
      side sits behind this flower; they move together, so it stays hidden on every screen */
  tuck?: { src: string; x: number; y: number; w: number; flip?: boolean };
};

const F = "/images/home/sunflowers";
const BACK = `${F}/sf-back.webp`, BIG = `${F}/sf-big.webp`, BIG_FAR = `${F}/sf-big-far.webp`, OPEN = `${F}/sf-open.webp`, SMALL = `${F}/sf-small.webp`;
// each picture's width ÷ height
const ASPECT: Record<string, number> = { [BIG]: 1.11, [BIG_FAR]: 1.07, [OPEN]: 1.12, [SMALL]: 0.75, [BACK]: 1.02 };

/* the flowers gather round the words like a bouquet: a full cluster on each side and a band
   underneath, set close together (they may overlap one another, far ones behind), never over
   the words and never past the footer's edges */
const FLOWERS: Flower[] = (
  [
    // left
    { src: BIG, side: "l", u: 0.5, v: 0.55, k: 1.35, r: -8, depth: 0 },
    { src: BIG_FAR, side: "l", u: 0.12, v: 0.7, k: 0.62, r: 24, depth: 1 },
    { src: SMALL, side: "l", u: 0.2, v: 0.12, k: 0.46, r: -8, depth: 0.9 },
    { src: OPEN, side: "l", u: 0.9, v: 0.15, k: 0.72, r: 30, depth: 0.6 },
    { src: SMALL, side: "l", u: 0.82, v: 0.95, k: 0.42, r: 12, depth: 0.5 },
    // right
    { src: OPEN, side: "r", u: 0.36, v: 0.5, k: 1.2, r: 12, flip: true, depth: 0, tuck: { src: BACK, x: 101, y: 74, w: 80, flip: true } },
    { src: SMALL, side: "r", u: 0.06, v: 0.85, k: 0.44, r: 10, flip: true, depth: 1 },
    { src: BIG_FAR, side: "r", u: 0.1, v: 0.15, k: 0.58, r: 30, flip: true, depth: 0.8 },
    { src: BIG_FAR, side: "r", u: 0.86, v: 0.7, k: 0.78, r: -20, flip: true, depth: 0.45 },
    { src: SMALL, side: "r", u: 0.95, v: 0.1, k: 0.4, r: -14, flip: true, depth: 0.9 },
    // below the words
    { src: OPEN, side: "b", u: 0.06, v: 0.55, k: 0.66, r: 16, depth: 0.5 },
    { src: BIG, side: "b", u: 0.3, v: 0.75, k: 1.05, r: 6, depth: 0.15 },
    { src: SMALL, side: "b", u: 0.47, v: 0.2, k: 0.44, r: -6, depth: 0.85 },
    { src: OPEN, side: "b", u: 0.64, v: 0.6, k: 0.9, r: -14, flip: true, depth: 0.25 },
    { src: BIG_FAR, side: "b", u: 0.84, v: 0.3, k: 0.6, r: 18, depth: 0.9 },
    { src: SMALL, side: "b", u: 0.95, v: 0.85, k: 0.4, r: -10, flip: true, depth: 0.6 },
  ] as Flower[]
  // far ones first, so the near ones paint on top
).sort((a, b) => b.depth - a.depth);

const LOOK = 16; // most a flower turns towards the cursor, degrees (near ones; far ones less)
const SWAY = 2.4; // degrees of sway (far ones a little more: thinner stems)
const ROOM = 12; // px every flower keeps from the footer's edges
const SINK = 0.34; // share of a flower that may sink below the end of the page (the page ends where they're cut)

type Status = "idle" | "sending" | "sent" | "error";

/* place every flower: its side of the words, its spot in it and its size, then make sure it's
   whole (inside the footer, its turn and a little sway included) and clear of the words. A
   flower that can't fit where it is gets smaller rather than overlap. On a phone the words
   take the whole width, so the side flowers join the band below (left half / right half). */
function arrange(foot: HTMLElement) {
  const W = foot.clientWidth, H = foot.clientHeight;
  // px every flower keeps from the words, and the share of a flower that may grow in from past
  // the left or right edge: on phones and tablets the side clusters sit closer and lean further in
  const GAP = W < 560 ? 10 : W < 900 ? 16 : 22;
  const BLEED = W < 560 ? 0.6 : W < 900 ? 0.5 : 0.4;
  const body = foot.querySelector<HTMLElement>(".sun-foot-body");
  if (!W || !H || !body) return;
  const fr = foot.getBoundingClientRect(), br = body.getBoundingClientRect();
  const cl = br.left - fr.left, cr = br.right - fr.left, ct = br.top - fr.top, cb = br.bottom - fr.top;
  // a cluster beside the words on every screen, like on a desktop (the words keep a narrower
  // column on phones and tablets so there's room); only a screen too narrow even for that
  // gathers every flower in the band below
  const sides = cl > W * 0.1;
  const band = H - cb - GAP - ROOM;
  // the footer's flower size: on phones and tablets a calmer band of smaller flowers
  const S = sides ? 1.3 * Math.min(W * (W < 560 ? 0.34 : W < 900 ? 0.26 : 0.2), H * 0.34) : Math.min(W * 0.3, band * 0.42);
  foot.querySelectorAll<HTMLElement>(".sf").forEach((it, i) => {
    const f = FLOWERS[i];
    // phones and tablets: every third flower rests, so the band has air between the heads
    it.style.display = !sides && i % 3 === 2 ? "none" : "";
    const asp = ASPECT[f.src] ?? 1;
    let side: Side = f.side, u = f.u;
    if (!sides && side !== "b") {
      u = side === "l" ? f.u * 0.45 : 0.55 + f.u * 0.45;
      side = "b";
    }
    // how far a flower of width w reaches from its centre, each way (turned, plus a little
    // for the sway; with its tucked flower, as far as that one reaches too)
    const reach = (w: number) => {
      const h = w / asp, a = ((Math.abs(f.r) + 5) * Math.PI) / 180;
      const hx = (w * Math.abs(Math.cos(a)) + h * Math.abs(Math.sin(a))) / 2;
      const hy = (w * Math.abs(Math.sin(a)) + h * Math.abs(Math.cos(a))) / 2;
      if (!f.tuck) return { l: hx, r: hx, t: hy, b: hy };
      const tx = ((f.tuck.x - 50) / 100) * w, ty = ((f.tuck.y - 50) / 100) * h, tw = (f.tuck.w / 100) * w / 2 + 6;
      return { l: Math.max(hx, tw - tx), r: Math.max(hx, tx + tw), t: Math.max(hy, tw - ty), b: Math.max(hy, ty + tw) };
    };
    // the box this side gives the flower (x0..x1, y0..y1 for its centre's reach). The left and
    // right edges reach past the footer: flowers there grow in from off screen
    let w = f.k * S;
    const boxFor = (w: number) => {
      const out = w * BLEED;
      const low = H + w * SINK;
      return side === "l" ? { x0: -out, x1: cl - GAP, y0: ROOM, y1: low }
        : side === "r" ? { x0: cr + GAP, x1: W + out, y0: ROOM, y1: low }
        : { x0: -out, x1: W + out, y0: cb + GAP, y1: low };
    };
    // smaller if it can't fit across its side at all
    for (let n = 0; n < 8; n++) {
      const e = reach(w), bx = boxFor(w);
      const across = side === "b" ? bx.y1 - bx.y0 : bx.x1 - bx.x0;
      const need = side === "b" ? e.t + e.b : e.l + e.r;
      if (need <= across) break;
      w *= Math.max(0.5, across / need);
    }
    const e = reach(w), box = boxFor(w);
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    let cx: number, cy: number;
    if (side === "l") {
      cx = lerp(box.x0 + e.l, box.x1 - e.r, f.v);
      cy = lerp(box.y0 + e.t, box.y1 - e.b, u);
    } else if (side === "r") {
      cx = lerp(box.x1 - e.r, box.x0 + e.l, f.v);
      cy = lerp(box.y0 + e.t, box.y1 - e.b, u);
    } else {
      // below: from under the left cluster to under the right one (sides) or edge to edge
      const a = sides ? Math.max(box.x0 + e.l, cl - S * 0.9) : box.x0 + e.l;
      const z = sides ? Math.min(box.x1 - e.r, cr + S * 0.9) : box.x1 - e.r;
      cx = lerp(a, z, u);
      cy = lerp(box.y1 - e.b, box.y0 + e.t, f.v);
    }
    // never further out than BLEED past the left or right edge, or SINK below the end of the
    // page (the page stops where the lowest flowers are cut); whole at the top
    cx = Math.min(Math.max(cx, e.l - w * BLEED), W + w * BLEED - e.r);
    cy = Math.min(Math.max(cy, ROOM + e.t), H + w * SINK - e.b);
    // clear of the words: if it still reaches over them, move it out the nearest way it may
    const over = cx + e.r > cl - GAP && cx - e.l < cr + GAP && cy + e.b > ct - GAP && cy - e.t < cb + GAP;
    if (over) {
      if (side === "l") cx = cl - GAP - e.r;
      else if (side === "r") cx = cr + GAP + e.l;
      else cy = cb + GAP + e.t;
    }
    const h = w / asp;
    it.style.setProperty("--fx", `${(cx - w / 2).toFixed(1)}px`);
    it.style.setProperty("--fy", `${(cy - h / 2).toFixed(1)}px`);
    it.style.setProperty("--fw", `${w.toFixed(1)}px`);
    it.dataset.side = side;
  });
}

export function SunFooter({ title, email, linkedin, cv, name, year }: { title: string; email: string; linkedin: string; cv: string; name: string; year: number }) {
  const ref = useRef<HTMLElement>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  };

  // every flower placed round the words, whole, on every screen (also with reduced motion)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => arrange(el);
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
        const side = it.dataset.side === "r" || (it.dataset.side === "b" && f.u > 0.5) ? 1 : -1;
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
    <footer ref={ref} id="contact" data-crumb="contact" className="sun-foot" aria-labelledby="sun-foot-title">
      <div className="sun-flowers" aria-hidden="true">
        {FLOWERS.map((f, i) => (
          <div
            key={i}
            className="sf"
            data-depth={f.depth >= 0.9 ? "far" : f.depth >= 0.4 ? "mid" : "near"}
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
        <TypeLine as="h2" id="sun-foot-title" className="sun-foot-title" text={title} />
        <form className="sun-form" onSubmit={send} data-status={status}>
          <label htmlFor="sun-email" className="sr-only">Your email</label>
          <input id="sun-email" name="email" type="email" required autoComplete="email" spellCheck={false} placeholder="you@company.com" disabled={status === "sending"} />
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
        {/* three ways to reach me, as icons: CV, mail in the middle, LinkedIn. Pointing at the
            mail icon (or tabbing to it) shows the address in a small bubble, with a button to
            copy it */}
        <ul className="sun-icons">
          <li>
            <a data-magnetic="" className="sun-icon" href={cv} target="_blank" rel="noreferrer" aria-label="CV (opens in a new tab)">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
                <path d="M14 3v5h5M9 13h6M9 17h4" />
              </svg>
            </a>
          </li>
          <li className="sun-mail">
            <a data-magnetic="" className="sun-icon" href={`mailto:${email}`} aria-label={`Email ${email}`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="5" width="18" height="14" rx="2.5" />
                <path d="m4 7 8 6 8-6" />
              </svg>
            </a>
            <div className="sun-mail-pop">
              <span className="sun-mail-address">{email}</span>
              <button type="button" className="sun-mail-copy" onClick={copy} data-copied={copied}>
                {copied ? "Copied" : "Copy"}
              </button>
              <span className="sr-only" aria-live="polite">
                {copied ? "Email address copied" : ""}
              </span>
            </div>
          </li>
          <li>
            <a data-magnetic="" className="sun-icon" href={linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn (opens in a new tab)">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45z" />
              </svg>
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
