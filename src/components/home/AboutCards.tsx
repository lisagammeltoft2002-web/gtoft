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
      if (layout === "field") {
        c = Math.min(W * (phone ? 0.42 : 0.25), H * (phone ? 0.3 : 0.44));
        return;
      }
      // the desk and the hand: start big and let snug find the biggest size that fits the stage
      // (a full screen under the title)
      c = layout === "desk" ? Math.min(W * (phone ? 0.66 : 0.42), H * (phone ? 0.42 : 0.76)) : Math.min(W * (phone ? 0.9 : 0.5), H);
      snug();
    };

    /* ---- make it fit for real: lay the cards out at rest, measure where they really land on
       screen (the tilt and the perspective included), and shrink and re-centre until all of
       it sits inside the stage with a little room */
    const snug = () => {
      if (!W || !H || !stage) return;
      const phone = W < 700;
      // the desk keeps extra room for its moves (the tip towards the cursor, the fall in), the
      // hand for the front card lifting a little and the card going round
      const extra = layout === "desk" ? 24 : 16;
      const mx = (phone ? 12 : 32) + extra, mt = 8 + extra, mb = 8 + extra;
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
          const top = mt + (layout === "hand" ? c * 0.06 : 0); // the hand: a little room above (the card going round may swing up beside the title)
          const offY = (sr.top + top + sr.bottom - mb) / 2 - (tp + b) / 2;
          const offX = (sr.left + sr.right) / 2 - (l + r) / 2;
          over = Math.max(sr.left + mx - l, r - (sr.right - mx), sr.top + top - tp, b - (sr.bottom - mb));
          shiftY += offY;
          if (layout === "hand") shiftX += offX; // the fan leans right, so centre what you see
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

    /* ---- the hand's shape: a fan held at the bottom, like playing cards in a hand. Every card
       turns round one point a little below the cards (where the hand holds them), each one a
       step further to the right and lying on top of the one to its left, so the card furthest
       right is the one in front, seen whole */
    let shiftX = 0, shiftY = 0;
    const HAND = { step: 11, stepPhone: 9, lean: 3, pivot: 0.62, rx: 6, layer: 8, raise: 0.05, grow: 0.04,
      // the card going round: pulled out this far (card heights), turned this much further (deg),
      // this much smaller at the top, and passing behind the fan this far out
      out: { reach: 0.95, turn: 14, shrink: 0.2, back: 0.35 } };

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
    // hand: how far it has rolled (in cards; +1 = every card one place to the right), where it's
    // rolling to, and how fast. Every EVERY ms the hand rolls on one card, so it never stops and
    // every card gets its turn in front. Each roll is one long, soft S-curve (ROLL_MS, eased in
    // and out, so it starts and ends without a jolt) and the hand follows that curve on a light
    // spring, which rounds off what's left. A sideways scroll or swipe moves the goal directly.
    // card 0 starts in front (on the right)
    let turn = n - 1, goal = n - 1, vel = 0, nextStep = performance.now() + 2000, paused = false;
    let wheelAt = -1e9; // when the last sideways scroll came (snaps to a card after it stops)
    let rollFrom = n - 1, rollAt = -1e9; // the roll under way: where it started, when
    const EVERY = 4400, ROLL_MS = 2200, SPRING = 7; // ms between rolls; one roll's length; spring speed
    const easeRoll = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2); // cubic in-out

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
      // hand: place 0 is the back card on the left, n-1 the front card on the right. Each card's
      // place moves on as the hand rolls; between n-1 and n the front card goes round: it slides
      // on to the right and down as it fades, then comes back in at the far left behind the rest
      const s0 = (((i + turn) % n) + n) % n;
      const wrap = Math.max(0, s0 - (n - 1)); // 0..1 while the front card goes round to the back
      const step = phone ? HAND.stepPhone : HAND.step;
      const R = c * HAND.pivot; // from the hand to a card's middle (c is a card's height here; cards are 5 : 7)
      const deg = Math.PI / 180;
      if (wrap > 0) {
        // the front card goes to the back like a real one: it's pulled up out of the front of the
        // fan (and a little smaller, as if lifted towards you), and once it's clear of the others
        // it drops behind them, swings over the top of the fan to the far left, and slides down
        // into the back place. Solid the whole way; the others roll on one place underneath.
        const up = smooth(wrap / 0.35), across = smooth((wrap - 0.34) / 0.42), down = smooth((wrap - 0.68) / 0.32);
        const thF = HAND.lean + ((n - 1) / 2) * step, thB = HAND.lean - ((n - 1) / 2) * step;
        const th = (thF + HAND.out.turn * up + (thB - HAND.out.turn - thF - HAND.out.turn) * across + HAND.out.turn * down) * deg;
        const r = R + c * (HAND.out.reach * up - (HAND.out.reach - HAND.out.back) * across - HAND.out.back * down);
        const rest1 = 1 - up; // what's left of the front card's raise
        return {
          x: r * Math.sin(th) + shiftX,
          y: R - r * Math.cos(th) - rest1 * c * HAND.raise + shiftY,
          // in front until it's clear of the fan, then behind every card until it's in place
          z: wrap < 0.325 ? (n - 1) * HAND.layer + 30 : -2 * HAND.layer * (1 - down),
          rx: HAND.rx,
          ry: 0,
          rz: th / deg,
          s: (c / big) * (1 + rest1 * HAND.grow - HAND.out.shrink * up + HAND.out.shrink * 0.45 * across + HAND.out.shrink * 0.55 * down),
          o: 1,
        };
      }
      const a = (HAND.lean + (s0 - (n - 1) / 2) * step) * deg;
      const front = smooth(1 - Math.abs(s0 - (n - 1))); // the card in front sits a touch higher
      return {
        x: R * Math.sin(a) + shiftX,
        y: R * (1 - Math.cos(a)) - front * c * HAND.raise + shiftY,
        // each card a layer above the one to its left, so the fan overlaps like real cards
        z: s0 * HAND.layer + front * 30,
        rx: HAND.rx,
        ry: 0,
        rz: a / deg,
        s: (c / big) * (1 + front * HAND.grow),
        o: 1,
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
    let wasIn = false, anchor = [Infinity, Infinity]; // has the pointer been inside the lifted card; where it rested when it lifted
    let liftY = 0, scrollAt = -1e9; // the page's scroll when a card lifted; when the page last scrolled
    const lift = (i: number) => {
      liftY = window.scrollY;
      if (open !== i) {
        if (open >= 0) cards[open].removeAttribute("data-lifted");
        open = i;
        p = Math.min(p, 0.25); // from a lifted card to another: the new one starts near its seat
        wasIn = false;
        anchor = [px, py];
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
      if (layout === "hand") {
        // rolls on by itself (also behind a lifted card), except while the pointer rests on a
        // card to pick it or a sideways scroll is going on
        if (!still && !paused && now >= nextStep && now - wheelAt > 1200) {
          rollFrom = Math.round(goal);
          goal = rollFrom + 1;
          rollAt = now;
          nextStep = now + EVERY;
        }
        if (now - wheelAt > 160 && !dragging) goal = Math.round(goal); // a scroll ends on a card
        // where the hand should be now: along the roll's S-curve, or (scrolling) at the goal
        const rolling = now - rollAt < ROLL_MS && now - wheelAt > 160 && !dragging;
        const aim = rolling ? rollFrom + (goal - rollFrom) * easeRoll((now - rollAt) / ROLL_MS) : goal;
        if (still) turn = goal;
        else {
          vel += (SPRING * SPRING * (aim - turn) - 2 * SPRING * vel) * dt;
          turn += vel * dt;
        }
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
      // the lifted card goes to the middle of the screen, but never out of its section: while
      // the section scrolls away, the card stays inside it (and goes back, see scrolled)
      const er = el.getBoundingClientRect(), half = (big * LIFT.s) / 2;
      const lo = er.top + half, hi = er.bottom - half;
      const cy = lo <= hi ? Math.min(Math.max(vh / 2, lo), hi) : (er.top + er.bottom) / 2;
      const ox = vw / 2 - (sr.left + sr.width / 2), oy = cy - (sr.top + sr.height / 2);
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
    const enters = cards.map((card, i) => (e: PointerEvent) => {
      px = e.clientX; // enter comes before the pointer's move event: take its place from here
      py = e.clientY;
      if (open >= 0 && p > 0.3) return; // a lifted card covers the rest
      if (dragging || performance.now() - wheelAt < 300) return; // flipping through, not picking
      if (performance.now() - scrollAt < 300) return; // the page scrolling cards under the pointer, not picking
      // the hand finishing a roll slides cards under a resting pointer (and a resting hand
      // jitters a little): that isn't pointing at the next card, so the card first pointed at
      // stays the one that lifts until the pointer really moves on (AIM px)
      if (hoverT && aimed >= 0 && aimed !== i && Math.hypot(px - aimAt[0], py - aimAt[1]) < AIM) return;
      if (layout === "hand") paused = true;
      aimed = i;
      aimAt = [px, py];
      window.clearTimeout(hoverT);
      hoverT = window.setTimeout(() => {
        hoverT = 0;
        aimed = -1;
        lift(i);
        kick();
      }, HOLD);
    });
    let aimed = -1, aimAt = [0, 0]; // the card the pointer is resting on, waiting to lift; where the pointer was
    const AIM = 16;
    const leaves = cards.map(() => (e: PointerEvent) => {
      px = e.clientX;
      py = e.clientY;
      if (hoverT && Math.hypot(px - aimAt[0], py - aimAt[1]) < AIM) return; // the card slid away, the pointer didn't
      window.clearTimeout(hoverT);
      hoverT = 0;
      aimed = -1;
      paused = false;
    });

    /* ---- the hand: scroll sideways (trackpad, or shift + wheel) or swipe to flip the cards */
    let dragging = false, dragX = 0, dragGoal = 0, dragged = false;
    const wheel = (e: WheelEvent) => {
      if (layout !== "hand") return;
      const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      if (!dx) return; // up and down still scrolls the page
      e.preventDefault();
      goal -= dx / 140; // scrolling right moves the cards left
      rollAt = -1e9;
      wheelAt = performance.now();
      nextStep = wheelAt + EVERY;
      window.clearTimeout(hoverT);
      kick();
    };
    const down = (e: PointerEvent) => {
      if (layout !== "hand" || e.pointerType === "mouse") return;
      dragging = true;
      dragged = false;
      dragX = e.clientX;
      dragGoal = goal;
    };
    const drag = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - dragX;
      if (Math.abs(dx) > 8) dragged = true;
      goal = dragGoal + dx / 90;
      wheelAt = performance.now();
      nextStep = wheelAt + EVERY;
      kick();
    };
    const up = () => {
      if (!dragging) return;
      dragging = false;
      goal = Math.round(goal);
    };
    cards.forEach((card, i) => {
      card.addEventListener("pointerenter", enters[i]);
      card.addEventListener("pointerleave", leaves[i]);
    });
    // back: once it has fully grown, leaving the lifted card after having been inside it. A card
    // lifted from the side of the hand (or the edge of the desk) glides away from the pointer to
    // the middle, so the pointer starts outside it: then it only goes back once the pointer has
    // clearly moved on (60px from where it rested), never just because the card moved away
    const watch = (e: PointerEvent) => {
      move(e);
      if (open < 0 || target === 0) return;
      if (anchor[0] === Infinity) anchor = [e.clientX, e.clientY];
      if (p < 0.95) return;
      const r = cards[open].getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (inside) wasIn = true;
      else if (wasIn || Math.hypot(e.clientX - anchor[0], e.clientY - anchor[1]) > 60) drop1();
    };
    const out = () => {
      window.clearTimeout(hoverT);
      paused = false;
      nextStep = performance.now() + 900;
      if (open >= 0) drop1();
    };
    const tap = (e: MouseEvent) => {
      if (dragged) return void (dragged = false); // the end of a swipe, not a tap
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
      scrollAt = performance.now();
      window.clearTimeout(hoverT);
      hoverT = 0;
      aimed = -1;
      if (open >= 0 && target === 1 && Math.abs(window.scrollY - liftY) > 40) drop1();
      if (open >= 0) kick();
    };
    window.addEventListener("scroll", scrolled, { passive: true });
    window.addEventListener("pointermove", watch, { passive: true });
    stage.addEventListener("pointerleave", out);
    el.addEventListener("click", tap);
    window.addEventListener("keydown", key);
    stage.addEventListener("wheel", wheel, { passive: false });
    stage.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", drag, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);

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
      window.removeEventListener("scroll", scrolled);
      window.removeEventListener("pointermove", watch);
      stage.removeEventListener("pointerleave", out);
      el.removeEventListener("click", tap);
      window.removeEventListener("keydown", key);
      stage.removeEventListener("wheel", wheel);
      stage.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", drag);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("resize", fit);
    };
  }, [layout, n]);

  return (
    <section ref={ref} id="about" data-crumb="about" className="cards" data-layout={layout} aria-label={title}>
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
