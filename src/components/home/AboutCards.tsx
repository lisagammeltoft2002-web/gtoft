"use client";

import { RevealWords } from "@/components/case/Reveal";
import { useEffect, useRef } from "react";

/* "A bit about me": six cards scattered on a desk that leans back, each turned its own way,
   a little overlapping, like sketches and photos spread on a work table. They drop onto it
   one by one when the section first comes into view, and the table tips a little towards
   the cursor.

   Resting the pointer on a card (HOLD ms, so passing over doesn't count)
   lifts it: it glides to the middle of the screen and grows as big as the screen holds,
   folded back a little and turned a little onto its side, while the others blur behind it.
   Move off it, press Escape or tap outside and it goes back. Each card's content is laid out
   once at the lifted size and only scaled, so nothing re-lays out while it moves. With
   reduced motion nothing drifts, waves or turns; lifting still works. */

type Item = { id: string; label: string; node: React.ReactNode };
type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number; o: number };

const DEPTH = 1600; // perspective, px
const HOLD = 650; // ms the pointer rests on a card before it opens (a click opens it at once)
const EDGE = 12; // px between a lifted card and the screen's shorter sides
const ROOM = 72; // px kept clear above and below a lifted card (the menu pill sits at the top)
const LIFT = { rx: 4, ry: -3, s: 0.9 }; // the opened card: barely folded back, a touch smaller so its tilt fits
const TILT = { x: 9, y: 12 }; // deg the opened card leans towards the pointer (up/down, sideways)
const BLUR = 10; // px, the other cards behind a lifted one

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};

export function AboutCards({ items, title, line }: { items: Item[]; title: string; line: string }) {
  const n = items.length;
  const ref = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current, stage = stageRef.current;
    if (!el || !stage) return;
    const cards = Array.from(stage.querySelectorAll<HTMLElement>(".cards-card"));
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---- sizes: each card is laid out at the lifted size (big) and scaled down to sit */
    let W = 0, H = 0, big = 0, c = 0; // stage, lifted card, a resting card's width on screen
    let fixX = 0, fixY = 0; // the lifted card's correction, so it sits exactly mid-screen
    const fit = () => {
      W = stage.clientWidth;
      H = stage.clientHeight;
      const vw = document.documentElement.clientWidth, vh = window.innerHeight;
      // the lifted card always fits the screen with room for the menu above it and air below
      big = Math.max(100, Math.min(vw - EDGE * 2, vh - ROOM * 2));
      el.style.setProperty("--big", `${big}px`);
      el.style.setProperty("--content", `${big}px`);
      el.style.setProperty("--content-ui", String(Math.max(1, big / 380)));
      const phone = W < 900; // phones and portrait tablets: two columns
      // start big and let snug find the biggest size that fits the stage
      c = Math.min(W * (phone ? 0.66 : 0.42), H * (phone ? 0.42 : 0.76));
      snug();
    };

    /* ---- make it fit for real: lay the cards out at rest, measure where they really land on
       screen (the tilt and the perspective included), and shrink and re-centre until all of
       it sits inside the stage with a little room */
    const snug = () => {
      if (!W || !H || !stage) return;
      const phone = W < 900;
      // extra room for the desk's moves (the tip towards the cursor, the fall in); phones and
      // tablets have no cursor to tip towards, so their cards may use the width
      const extra = 24;
      const mx = phone ? 12 : 32 + extra, mt = 8 + extra, mb = 8 + extra;
      // at the size c is now: put the cards where they rest, centre them in the stage, and say
      // how far anything still sticks out past the room
      const settle = () => {
        let over = 0;
        for (let it = 0; it < 6; it++) {
          const t = performance.now() / 1000;
          cards.forEach((card, i) => place(card, rest(i, t, 0, true)));
          const sr = stage.getBoundingClientRect();
          let l = Infinity, r = -Infinity, tp = Infinity, b = -Infinity;
          cards.forEach((card) => {
            if (+card.style.opacity < 0.3) return;
            const q = card.getBoundingClientRect();
            l = Math.min(l, q.left); r = Math.max(r, q.right); tp = Math.min(tp, q.top); b = Math.max(b, q.bottom);
          });
          if (l === Infinity) return 0;
          const top = mt;
          const offY = (sr.top + top + sr.bottom - mb) / 2 - (tp + b) / 2;
          const offX = (sr.left + sr.right) / 2 - (l + r) / 2;
          over = Math.max(sr.left + mx - l, r - (sr.right - mx), sr.top + top - tp, b - (sr.bottom - mb));
          shiftY += offY;
          if (Math.abs(offY) < 0.5 && Math.abs(offX) < 0.5) break;
        }
        return over;
      };
      // the biggest size that fits (halving the gap each time)
      let lo = c * 0.15, hi = c;
      c = hi;
      if (settle() > 0.5) {
        for (let k = 0; k < 14; k++) {
          c = (lo + hi) / 2;
          if (settle() > 0.5) hi = c;
          else lo = c;
        }
        c = lo;
        settle();
      }
    };

    let shiftY = 0;

    /* ---- the cursor, as -1..1 across the stage (for the desk's tip) */
    let mx = 0, my = 0, px = -1e4, py = -1e4;
    const move = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      mx = ((e.clientX - r.left) / r.width) * 2 - 1;
      my = ((e.clientY - r.top) / r.height) * 2 - 1;
      px = e.clientX;
      py = e.clientY;
    };

    /* ---- where card i rests at time t (stage px from the middle): two loose rows, each card
       turned its own way */
    const DESK = [
      // across and down in card widths, so they overlap only at their edges at any size
      [-0.96, -0.4, -7], [0.03, -0.46, 4], [0.97, -0.37, -3],
      [-0.9, 0.4, 5], [0.08, 0.34, -6], [0.99, 0.43, 7],
    ];
    const drop = cards.map(() => ({ z: still ? 0 : 160, v: 0, at: Infinity })); // a short fall, so they never spill past the screen
    let tipX = 0, tipY = 0;
    const rest = (i: number, t: number, dt: number, settled = false): Pose => {
      const phone = W < 900; // phones and portrait tablets: the desk in two columns
      {
        const [u, v, rz] = DESK[i % DESK.length];
        const cols = phone ? [[-0.49, -0.9], [0.49, -0.8], [-0.46, 0], [0.5, 0.1], [-0.44, 0.86], [0.47, 0.96]][i] : null;
        const x = (cols ? cols[0] : u) * c, y = (cols ? cols[1] : v) * c + shiftY;
        // the table: leaning back, a little to the left, tipping a little towards the cursor
        const d = drop[i];
        if (t >= d.at) {
          d.v += (-150 * d.z - 13 * d.v) * dt; // a soft spring: falls, bounces once, settles
          d.z += d.v * dt;
        }
        const s = c / big;
        if (settled) return { x, y, z: i * 2, rx: 38, ry: -8, rz, s, o: 1 };
        return { x, y, z: Math.max(-40, d.z) + i * 2, rx: 38 + tipY * 5, ry: -8 + tipX * 6, rz, s, o: still ? 1 : smooth((t - d.at) / 0.35) };
      }
    };

    function place(card: HTMLElement, q: Pose) {
      card.style.transform = `perspective(${DEPTH}px) translate3d(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px,${q.z.toFixed(1)}px) rotateX(${q.rx.toFixed(2)}deg) rotateY(${q.ry.toFixed(2)}deg) rotate(${q.rz.toFixed(2)}deg) scale(${q.s.toFixed(4)})`;
      card.style.opacity = q.o.toFixed(3);
      card.style.visibility = q.o < 0.01 ? "hidden" : "visible";
    }

    /* ---- the lifted card */
    let open = -1, p = 0, pv = 0, target = 0;
    let aim = -1, held = 0, blocked = -1, lastY = window.scrollY; // the card under the pointer, ms it has rested there; a card that just went back (needs the pointer to leave it first); the scroll a frame ago
    let leanX = 0, leanY = 0; // the opened card's lean towards the pointer, -1..1
    const hov = cards.map(() => 0);
    let fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let wasIn = false, anchor = [Infinity, Infinity]; // has the pointer been inside the lifted card; where it rested when it lifted
    let liftY = 0; // the page's scroll when a card opened
    const lift = (i: number) => {
      liftY = window.scrollY;
      if (open !== i) {
        if (open >= 0) cards[open].removeAttribute("data-lifted");
        open = i;
        p = Math.min(p, 0.25); // from a lifted card to another: the new one starts near its seat
        fixX = 0;
        fixY = 0;
        wasIn = false;
        anchor = [px, py];
      }
      target = 1;
      cards[i].setAttribute("data-lifted", "");
      el.setAttribute("data-lifted", "");
    };
    const drop1 = () => {
      if (open >= 0) blocked = open; // it won't open again under a still pointer
      target = 0;
    };

    /* ---- the loop */
    let raf = 0, last = 0, seen = false;
    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      const t = now / 1000;
      tipX += (mx - tipX) * (1 - Math.exp(-dt * 3));
      tipY += (my - tipY) * (1 - Math.exp(-dt * 3));
      // the opened card springs out (settling with a touch of overshoot) and glides back
      // without one, so it lands softly in its place
      if (still) p = target;
      else {
        const K = target ? 135 : 140, Z = target ? 0.74 : 1;
        pv += (K * (target - p) - 2 * Z * Math.sqrt(K) * pv) * dt;
        p += pv * dt;
      }
      if (target === 0 && p < 0.002 && Math.abs(pv) < 0.05 && open >= 0) {
        cards[open].removeAttribute("data-lifted");
        el.removeAttribute("data-lifted");
        open = -1;
        p = 0;
        pv = 0;
      }
      // which card is under the pointer, found again every frame: so pointing works while the
      // page scrolls under a still pointer, and while you scroll
      let under = -1;
      if (fine && px > -1e3 && (open < 0 || p < 0.3)) {
        const hit = document.elementFromPoint(px, py)?.closest(".cards-card");
        under = hit ? cards.indexOf(hit as HTMLElement) : -1;
      }
      if (under !== aim) {
        aim = under;
        held = 0;
      }
      // a card that just went back opens again once the pointer has been off it
      if (open < 0 && under !== blocked) blocked = -1;
      const waiting = aim >= 0 && aim !== blocked && open < 0;
      // the wait only counts while the page is still: scrolling past cards makes them rise to
      // meet the pointer, but a card only opens once you've stopped on it
      // (the smooth scroll's last soft glide counts as still: under ~0.6 px a frame)
      const sy = window.scrollY, moving = Math.abs(sy - lastY) > 0.6;
      lastY = sy;
      if (waiting && !moving) held += dt * 1000;
      const dwell = waiting ? Math.min(1, held / HOLD) : 0;
      if (dwell >= 1) lift(aim);
      // the opened card leans towards the pointer, and a soft light follows it
      if (open >= 0) {
        const r = cards[open].getBoundingClientRect();
        const inside = px >= r.left && px <= r.right && py >= r.top && py <= r.bottom;
        const nx = inside ? ((px - r.left) / r.width) * 2 - 1 : 0, ny = inside ? ((py - r.top) / r.height) * 2 - 1 : 0;
        const k = 1 - Math.exp(-dt * 8);
        leanX += (nx - leanX) * k;
        leanY += (ny - leanY) * k;
        cards[open].style.setProperty("--lx", `${((leanX + 1) * 50).toFixed(1)}%`);
        cards[open].style.setProperty("--ly", `${((leanY + 1) * 50).toFixed(1)}%`);
      } else leanX = leanY = 0;
      const sr = stage.getBoundingClientRect();
      const vw = document.documentElement.clientWidth, vh = window.innerHeight;
      // the lifted card goes to the middle of the screen (it may rise above everything,
      // Lisa 2026-11-29); it goes back once the page scrolls on (see scrolled)
      const cy = vh / 2;
      const ox = vw / 2 - (sr.left + sr.width / 2) + fixX, oy = cy - (sr.top + sr.height / 2) + fixY;
      const poses = cards.map((_, i) => rest(i, t, dt));
      const pc = Math.min(1, Math.max(0, p));
      cards.forEach((card, i) => {
        let q = poses[i];
        // pointed at: the card rises towards you and straightens a little, right away
        hov[i] += ((i === aim && waiting ? 1 : 0) - hov[i]) * (1 - Math.exp(-dt * 14));
        const h = still ? 0 : hov[i];
        q = { ...q, z: q.z + h * 70, rz: q.rz * (1 - h * 0.6), rx: q.rx - h * 6, s: q.s * (1 + h * 0.035) };
        card.style.setProperty("--dwell", i === aim ? dwell.toFixed(3) : "0");
        card.style.setProperty("--hov", h.toFixed(3));
        if (i === open) {
          const e = p; // (the spring itself is the easing; it may overshoot a touch)
          const arc = Math.sin(Math.PI * pc) * 36; // it travels on a small arc, up and over
          q = {
            x: mix(q.x, ox, e), y: mix(q.y, oy, e) - arc, z: mix(q.z, 0, e),
            rx: mix(q.rx, LIFT.rx - leanY * TILT.x, e), ry: mix(q.ry, LIFT.ry + leanX * TILT.y, e), rz: mix(q.rz, 0, e),
            s: mix(q.s, LIFT.s, e), o: Math.max(q.o, pc),
          };
          card.style.setProperty("--lit", pc.toFixed(3));
        } else card.style.setProperty("--lit", "0");
        place(card, q);
        card.style.zIndex = i === open ? "100" : i === aim ? "50" : String(10 + i);
        card.style.filter = open >= 0 && i !== open && pc > 0.01 ? `blur(${(pc * BLUR).toFixed(1)}px)` : "";
      });
      // once it has arrived, the lifted card checks where it really is on screen (the tilt and
      // the page's own movement can nudge it) and settles exactly in the middle
      if (open >= 0 && target === 1 && p > 0.97) {
        const r = cards[open].getBoundingClientRect();
        const ex = vw / 2 - (r.left + r.width / 2), ey = vh / 2 - (r.top + r.height / 2);
        fixX = Math.max(-240, Math.min(240, fixX + ex * 0.35));
        fixY = Math.max(-240, Math.min(240, fixY + ey * 0.35));
      }
      if (seen || p > 0.001) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    /* ---- input: rest on a card to open it (see the loop: the card under the pointer is found
       every frame), click or press Enter to open it at once */
    // back: once it has fully grown, leaving the lifted card after having been inside it. A card
    // lifted from the side of the hand (or the edge of the desk) glides away from the pointer to
    // the middle, so the pointer starts outside it: then it only goes back once the pointer has
    // clearly moved on (60px from where it rested), never just because the card moved away
    const watch = (e: PointerEvent) => {
      move(e);
      fine = e.pointerType === "mouse";
      if (open < 0 || target === 0) return;
      if (anchor[0] === Infinity) anchor = [e.clientX, e.clientY];
      if (p < 0.95) return;
      const r = cards[open].getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (inside) wasIn = true;
      else if (wasIn || Math.hypot(e.clientX - anchor[0], e.clientY - anchor[1]) > 80) drop1();
    };
    const out = () => {
      if (open >= 0 && p > 0.95) drop1();
    };
    // the pointer left the window: nothing is pointed at
    const gone = () => {
      px = py = -1e4;
    };
    const tap = (e: MouseEvent) => {
      const i = cards.findIndex((card) => card.contains(e.target as Node));
      if (i < 0) return open >= 0 && drop1();
      if (open === i && target === 1) return; // links inside a lifted card still work
      lift(i);
      kick();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open >= 0) drop1();
      const i = cards.findIndex((card) => card === e.target);
      if (i >= 0 && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        if (open === i && target === 1) drop1();
        else lift(i);
        kick();
      }
    };
    // scrolling the page: a card waiting to lift doesn't, and a lifted one goes back once the
    // page has moved on (so it never follows the screen out of the section)
    const scrolled = () => {
      if (open >= 0 && target === 1 && Math.abs(window.scrollY - liftY) > 80) drop1();
      if (seen || p > 0.001) kick(); // (scrolling elsewhere on the page doesn't wake the desk)
    };
    window.addEventListener("scroll", scrolled, { passive: true });
    window.addEventListener("pointermove", watch, { passive: true });
    document.documentElement.addEventListener("pointerleave", gone);
    stage.addEventListener("pointerleave", out);
    el.addEventListener("click", tap);
    window.addEventListener("keydown", key);

    const io = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting;
        // the desk: the cards drop onto it the first time it's well in view
        if (e.intersectionRatio > 0.3 && drop[0].at === Infinity) {
          const t0 = performance.now() / 1000 + 0.1;
          drop.forEach((d, i) => (d.at = t0 + [0, 0.14, 0.28, 0.42, 0.56, 0.7][i % 6]));
        }
        if (seen) kick();
      },
      { threshold: [0, 0.3] },
    );
    io.observe(stage);
    const ro = new ResizeObserver(() => {
      fit();
      kick();
    });
    ro.observe(stage);
    window.addEventListener("resize", fit);
    fit();
    if (still) drop.forEach((d) => (d.at = 0));
    kick();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", scrolled);
      window.removeEventListener("pointermove", watch);
      document.documentElement.removeEventListener("pointerleave", gone);
      stage.removeEventListener("pointerleave", out);
      el.removeEventListener("click", tap);
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", fit);
    };
  }, [n]);

  return (
    <section ref={ref} id="about" data-crumb="about" className="cards" data-layout="desk" aria-label={title}>
      <header className="about-ring-head">
        <RevealWords as="h2" className="deck-title" text={title} />
        <RevealWords className="deck-line" text={line} />
      </header>
      <div ref={stageRef} className="cards-stage" data-lenis-prevent-horizontal="">
        {items.map((it) => (
          <div key={it.id} className="cards-card" role="button" tabIndex={0} aria-label={`${it.label}: open`}>
            <div className="about-ring-content cards-content">{it.node}</div>
            {/* a soft light that follows the pointer on the opened card */}
            <span className="cards-shine" aria-hidden="true" />
            {/* fills while the pointer rests on the card; full = it opens */}
            <span className="cards-dwell" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />
              </svg>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
