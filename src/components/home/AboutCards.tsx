"use client";

import { useEffect, useRef } from "react";

/* "A bit about me": the same cards as the ring (white, rounded, a little 3D), laid out three
   other ways to compare:

   desk   the cards lie scattered on a table that leans back, each turned its own way, a little
          overlapping, like sketches and photos spread on a work table. They drop onto it one by
          one when the section first comes into view, and the table tips a little towards the
          cursor.
   field  the cards stand in a loose field on the same leaning ground, and every few seconds a
          slow wave of wind runs through them (each one lifts and leans as it passes, like the
          sunflowers in the video). The cursor is a small gust: the cards near it lean away.
   hand   the cards held like a hand of playing cards: fanned on an arc, the one in the middle
          up front and a little bigger. The hand turns one step at a time, so each card gets its
          turn in front; after one turn every card has been there. It holds still while you
          point at a card.

   In every layout, resting the pointer on a card (HOLD ms, so passing over doesn't count)
   lifts it: it glides to the middle of the screen and grows as big as the screen holds,
   folded back a little and turned a little onto its side, while the others blur behind it.
   Move off it, press Escape or tap outside and it goes back. Each card's content is laid out
   once at the lifted size and only scaled, so nothing re-lays out while it moves. With
   reduced motion nothing drifts, waves or turns; lifting still works. */

export type CardsLayout = "desk" | "field" | "hand";
type Item = { id: string; label: string; node: React.ReactNode };
type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number; o: number };

const DEPTH = 1600; // perspective, px
const HOLD = 380; // ms the pointer rests on a card before it lifts
const EDGE = 12; // px between a lifted card and the screen's shorter sides
const LIFT = { rx: 12, ry: -9, s: 0.9 }; // the lifted card: folded back, onto its side, a touch smaller so the tilt fits
const BLUR = 10; // px, the other cards behind a lifted one

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};

export function AboutCards({ items, layout, title, line }: { items: Item[]; layout: CardsLayout; title: string; line: string }) {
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
    const fit = () => {
      W = stage.clientWidth;
      H = stage.clientHeight;
      const vw = document.documentElement.clientWidth, vh = window.innerHeight;
      big = Math.max(100, Math.min(vw, vh) - EDGE * 2);
      el.style.setProperty("--big", `${big}px`);
      el.style.setProperty("--content", `${big}px`);
      el.style.setProperty("--content-ui", String(Math.max(1, big / 380)));
      const phone = W < 700;
      if (layout !== "hand") {
        // the desk: big cards, overlapping like a real pile (the field keeps its gaps)
        c = layout === "desk" ? Math.min(W * (phone ? 0.56 : 0.34), H * (phone ? 0.36 : 0.62)) : Math.min(W * (phone ? 0.42 : 0.25), H * (phone ? 0.3 : 0.44));
        if (layout === "desk") snug();
        return;
      }
      // the hand: start from a big size and let snug find the biggest that fits (its sides and
      // top inside; the bottom may run off the screen)
      c = Math.min(W * (phone ? 1.3 : 0.6), H * 1.3);
      handY = -fan(c, phone).cy;
      snug();
    };

    /* ---- make it fit for real: lay the cards out at rest, measure where they really land on
       screen (the tilt and the perspective included), and shrink and re-centre until all of
       it sits inside the stage with a little room */
    const snug = () => {
      if (!W || !H || !stage) return;
      const phone = W < 700;
      const hand = layout === "hand";
      // the desk keeps extra room for its moves (the tip towards the cursor, the fall in)
      const extra = layout === "desk" ? 24 : 0;
      // the hand keeps a little more at its sides for the card going round the back
      const mx = (phone ? 12 : 32) + extra + (hand ? 20 : 0), mt = 8 + extra, mb = 20 + extra;
      // at the size c is now: put the cards where they rest, then move them into place (the
      // hand low, its front card running off the bottom; the desk centred), and say how far
      // anything still sticks out past the room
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
          let off: number;
          if (hand) {
            // like cards held at the bottom of the screen: even the one in front runs off the
            // bottom edge, so only the sides and the top have to stay inside
            const front = cards[((Math.round(turn) % n) + n) % n].getBoundingClientRect();
            off = sr.bottom + front.height * 0.16 - front.bottom;
            over = Math.max(sr.left + mx - l, r - (sr.right - mx), sr.top + mt - (tp + off));
            handY += off;
          } else {
            off = (sr.top + mt + sr.bottom - mb) / 2 - (tp + b) / 2; // centred in the room
            over = Math.max(sr.left + mx - l, r - (sr.right - mx), sr.top + mt - tp, b - (sr.bottom - mb));
            shiftY += off;
          }
          if (Math.abs(off) < 0.5) break;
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

    /* ---- the hand's shape, for a card c px wide: how wide and tall the whole fan is (the two
       cards on each side of the front one, and the front one raised and a little bigger, seen
       a little nearer), and where its middle is, from the arc's top */
    let handY = 0, shiftY = 0;
    const HAND = { step: 7, stepPhone: 5, arc: 2.8, arcPhone: 2.6, raise: 0.22, grow: 0.14, near: 90 };
    const fan = (cw: number, phone: boolean) => {
      const step = ((phone ? HAND.stepPhone : HAND.step) * Math.PI) / 180;
      const R = cw * (phone ? HAND.arcPhone : HAND.arc);
      const half = (cw / 2) * (Math.cos(2 * step) + Math.sin(2 * step)); // a turned card's reach
      const w = 2 * (R * Math.sin(2 * step) + half);
      const nearK = DEPTH / (DEPTH - HAND.near);
      const top = -cw * HAND.raise - (cw / 2) * (1 + HAND.grow) * nearK;
      const bottom = R * (1 - Math.cos(2 * step)) + half;
      return { w, h: bottom - top, cy: (top + bottom) / 2 };
    };

    /* ---- the cursor, as -1..1 across the stage (for the desk's tip and the field's gust) */
    let mx = 0, my = 0, px = -1e4, py = -1e4;
    const move = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      mx = ((e.clientX - r.left) / r.width) * 2 - 1;
      my = ((e.clientY - r.top) / r.height) * 2 - 1;
      px = e.clientX;
      py = e.clientY;
    };

    /* ---- per layout: where card i rests at time t (stage px from the middle) */
    // desk: two loose rows, each card turned its own way
    const DESK = [
      // across and down in card widths, so they overlap only at their edges at any size
      [-0.96, -0.4, -7], [0.03, -0.46, 4], [0.97, -0.37, -3],
      [-0.9, 0.4, 5], [0.08, 0.34, -6], [0.99, 0.43, 7],
    ];
    const drop = cards.map(() => ({ z: still ? 0 : 160, v: 0, at: Infinity })); // a short fall, so they never spill past the screen
    let tipX = 0, tipY = 0;
    // field: a grid of 3 × 2 (2 × 3 on phones); the wave's and gust's smoothed strength per card
    const gust = cards.map(() => 0);
    // hand: where the hand has turned to (in cards), where it's going, when it next steps
    // each step eases out of rest and into the next (1.3 s), then the hand holds the new card
    // in front for a while
    let turn = 0, goal = 0, from = 0, stepAt = -1e9, nextStep = performance.now() + 2200, paused = false;
    const STEP_MS = 1300, HOLD_MS = 3400;
    const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

    const rest = (i: number, t: number, dt: number, settled = false): Pose => {
      const phone = W < 700;
      if (layout === "desk") {
        const [u, v, rz] = DESK[i % DESK.length];
        const cols = phone ? [[-0.5, -0.9], [0.5, -0.8], [-0.46, 0], [0.52, 0.1], [-0.44, 0.86], [0.48, 0.96]][i] : null;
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
      if (layout === "field") {
        // standing up in the field (not lying like on the desk), in two staggered rows: the
        // back row higher and smaller, so it reads as further away
        const col = phone ? i % 2 : i % 3, row = phone ? Math.floor(i / 2) : Math.floor(i / 3);
        const x = phone ? (col - 0.5) * W * 0.48 + (row % 2 ? W * 0.05 : -W * 0.05) : (col - 1) * W * 0.29 + (row ? W * 0.06 : -W * 0.06);
        const y = phone ? (row - 1) * H * 0.25 : (row - 0.5) * H * 0.4;
        const far = phone ? 1 - (2 - row) * 0.08 : row ? 1 : 0.84;
        // the wave: a slow swell runs across the field, left to right and a little forward
        const w = still ? 0 : Math.pow(0.5 + 0.5 * Math.sin(t * 0.85 - col * 0.9 - row * 0.5), 5);
        // the gust: cards near the cursor lean away from it
        const r = cards[i].getBoundingClientRect();
        const dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2);
        const near = still ? 0 : Math.exp(-(dx * dx + dy * dy) / (240 * 240));
        gust[i] += (near - gust[i]) * (1 - Math.exp(-dt * 5));
        const g = gust[i];
        const sway = still ? 0 : Math.sin(t * 0.6 + i * 1.3) * 1.6;
        const side = Math.sign(dx || 1);
        return {
          x: x - side * g * 18 + w * 10,
          y: y - w * 14,
          z: w * 40 + g * 20,
          rx: 14 + w * 22 + g * 8, // leans back as the wind passes
          ry: -6 - side * g * 14,
          rz: sway + w * 4 - side * g * 3,
          s: (c / big) * far,
          o: 1,
        };
      }
      // hand: fanned on an arc round a point below the cards, like cards held in a hand. Each
      // card is turned a little on its own axis too (the fan curves round you), so where two
      // cards overlap the browser draws them in true depth: a card passing behind or in front
      // of the next one slides through it gradually, it never jumps over it
      let k = (((i - turn) % n) + n) % n; // 0 = in front
      if (k > n / 2) k -= n; // -n/2 .. n/2, front in the middle
      const step = phone ? HAND.stepPhone : HAND.step;
      const R = c * (phone ? HAND.arcPhone : HAND.arc);
      const a = (k * step * Math.PI) / 180;
      const front = smooth(1 - Math.abs(k)); // 1 for the card in front, easing off to its sides
      // the card going round the back: it sinks behind the fan as it fades, and the next one
      // rises in at the other end
      const end = smooth((Math.abs(k) - (n / 2 - 0.95)) / 0.75);
      return {
        x: R * Math.sin(a),
        y: handY + R * (1 - Math.cos(a)) - front * c * HAND.raise + end * c * 0.45,
        z: front * HAND.near - Math.abs(k) * 22 - end * 60,
        rx: 8,
        ry: -k * 5,
        rz: k * step,
        s: (c / big) * (1 + front * HAND.grow),
        o: 1 - end,
      };
    };

    const shared = layout === "hand"; // the hand's cards share one 3D space (see the CSS)
    function place(card: HTMLElement, q: Pose) {
      card.style.transform = `${shared ? "" : `perspective(${DEPTH}px) `}translate3d(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px,${q.z.toFixed(1)}px) rotateX(${q.rx.toFixed(2)}deg) rotateY(${q.ry.toFixed(2)}deg) rotate(${q.rz.toFixed(2)}deg) scale(${q.s.toFixed(4)})`;
      card.style.opacity = q.o.toFixed(3);
      card.style.visibility = q.o < 0.01 ? "hidden" : "visible";
    }

    /* ---- the lifted card */
    let open = -1, p = 0, target = 0;
    let hoverT = 0;
    const lift = (i: number) => {
      if (open !== i) {
        if (open >= 0) cards[open].removeAttribute("data-lifted");
        open = i;
        p = Math.min(p, 0.25); // from a lifted card to another: the new one starts near its seat
      }
      target = 1;
      cards[i].setAttribute("data-lifted", "");
      el.setAttribute("data-lifted", "");
    };
    const drop1 = () => {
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
      if (layout === "hand" && !still) {
        if (!paused && open < 0 && now >= nextStep && now - stepAt >= STEP_MS) {
          from = turn;
          goal = Math.round(turn) + 1;
          stepAt = now;
          nextStep = now + HOLD_MS;
        }
        turn = from + (goal - from) * ease(Math.min(1, (now - stepAt) / STEP_MS));
      }
      // the lifted card glides out and back
      p += (target - p) * (1 - Math.exp(-dt * (still ? 30 : 7)));
      if (target === 0 && p < 0.002 && open >= 0) {
        cards[open].removeAttribute("data-lifted");
        el.removeAttribute("data-lifted");
        open = -1;
        p = 0;
      }
      const sr = stage.getBoundingClientRect();
      const vw = document.documentElement.clientWidth, vh = window.innerHeight;
      const ox = vw / 2 - (sr.left + sr.width / 2), oy = vh / 2 - (sr.top + sr.height / 2);
      const poses = cards.map((_, i) => rest(i, t, dt));
      cards.forEach((card, i) => {
        let q = poses[i];
        if (i === open) {
          const e = p * p * (3 - 2 * p);
          // in the hand's shared 3D space the lifted card comes nearer than every other card
          // (so it's drawn in front), with its place and size corrected for being nearer
          const lz = shared ? 320 : 0, k = (DEPTH - lz) / DEPTH;
          q = {
            x: mix(q.x, ox * k, e), y: mix(q.y, oy * k, e), z: mix(q.z, lz, e),
            rx: mix(q.rx, LIFT.rx, e), ry: mix(q.ry, LIFT.ry, e), rz: mix(q.rz, 0, e),
            s: mix(q.s, LIFT.s * k, e), o: Math.max(q.o, e),
          };
        }
        place(card, q);
        card.style.zIndex = shared ? "" : i === open ? "100" : String(10 + i);
        card.style.filter = open >= 0 && i !== open && p > 0.01 ? `blur(${(p * BLUR).toFixed(1)}px)` : "";
      });
      if (seen || p > 0.001) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    /* ---- input: rest on a card to lift it */
    const enters = cards.map((card, i) => () => {
      if (layout === "hand") paused = true;
      if (open >= 0 && p > 0.3) return; // a lifted card covers the rest
      window.clearTimeout(hoverT);
      hoverT = window.setTimeout(() => {
        lift(i);
        kick();
      }, HOLD);
    });
    const leaves = cards.map(() => () => {
      window.clearTimeout(hoverT);
    });
    cards.forEach((card, i) => {
      card.addEventListener("pointerenter", enters[i]);
      card.addEventListener("pointerleave", leaves[i]);
    });
    // back: leaving the lifted card once it has fully grown, or leaving the stage
    const watch = (e: PointerEvent) => {
      move(e);
      if (open < 0 || p < 0.95 || target === 0) return;
      const r = cards[open].getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) drop1();
    };
    const out = () => {
      window.clearTimeout(hoverT);
      paused = false;
      nextStep = performance.now() + 900;
      if (open >= 0) drop1();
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
    window.addEventListener("pointermove", watch, { passive: true });
    stage.addEventListener("pointerleave", out);
    el.addEventListener("click", tap);
    window.addEventListener("keydown", key);

    const io = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting;
        // the desk: the cards drop onto it the first time it's well in view
        if (layout === "desk" && e.intersectionRatio > 0.3 && drop[0].at === Infinity) {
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
      window.clearTimeout(hoverT);
      io.disconnect();
      ro.disconnect();
      cards.forEach((card, i) => {
        card.removeEventListener("pointerenter", enters[i]);
        card.removeEventListener("pointerleave", leaves[i]);
      });
      window.removeEventListener("pointermove", watch);
      stage.removeEventListener("pointerleave", out);
      el.removeEventListener("click", tap);
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", fit);
    };
  }, [layout, n]);

  return (
    <section ref={ref} id="about" className="cards" data-layout={layout} aria-label={title}>
      <header className="about-ring-head">
        <h2 className="deck-title">{title}</h2>
        <p className="deck-line">{line}</p>
      </header>
      <div ref={stageRef} className="cards-stage">
        {items.map((it) => (
          <div key={it.id} className="cards-card" role="button" tabIndex={0} aria-label={it.label}>
            <div className="about-ring-content cards-content">{it.node}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
