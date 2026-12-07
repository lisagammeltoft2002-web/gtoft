"use client";

import { useLayoutEffect, useRef, useState, ViewTransition } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { boardBack, openCase } from "../cases/boardMotion";
import { noteTime } from "../cases/filmClock";
import { Glide, TUNE, around } from "./rail/glide";
import { EDGE, createEdgeGl, type EdgeGl } from "./rail/edgeGl";

/* The case studies on one endless row, built the way hanif.rest's project row is built
   (its layout, masks and timings; see rail/glide for the motion, rail/edgeGl for the edges).

   - Cards half the screen wide, one in the middle at rest, the next ones running into the
     edges (Lisa's sizes; the bend starts at their inner edge, as on hanif.rest).
   - Every card IS its film, recorded (a video of the whole card). The middle band of the
     screen shows the real cards; past the inner edge of the outer cards the row is drawn
     with WebGL from those same <video> elements, frame by frame, bent, flared and smeared
     like the rim of a glass. So whatever a card shows carries on, live, into the edge.
   - The row repeats its cases round the loop (enough copies that a card only wraps while
     it's out of sight).
   - Clicking a card opens its case straight from where it is: the row stops, the card is
     shown whole, and it grows into the case page, whose film carries on from the same
     moment of the video. */

const ASPECT = 0.625; // card height / width (16:10, the films' shape)
const GAP = 12; // the same gap as every row of cards on the site (--gap)
const COMPACT = 640;
const COMPACT_GAP = 12;
const SCALE = 0.92; // a touch under half the screen (Lisa 2026-11-30)
const SEAM = EDGE.seamPx; // the real cards fade into the drawn ones over this many px
const BEND = 0.4; // where the bend starts, from the outer cards' inner edge towards the screen edge
const BEND_SPEED = 0.14; // moving, the bend reaches further in

type Item = { id: string; slug: string; poster: string; video: string; href: string; title: string };

type Layout = { compact: boolean; pitch: number; cardW: number; cardH: number; half: number; origin: number };

/* the card sizes Lisa likes (half the screen per card, one card in the middle at rest), laid
   out with hanif.rest's computeLayout fields so the bend maths below is his */
function layoutFor(W: number, H: number): Layout {
  const compact = W < COMPACT;
  const gap = compact ? COMPACT_GAP : GAP;
  const most = compact ? W * 0.84 : W / 2;
  const cardW = Math.min((most - gap) * SCALE, H / ASPECT);
  const pitch = cardW + gap; // cards always one --gap apart, like every other row
  return { compact, pitch, cardW, cardH: cardW * ASPECT, half: W / pitch / 2, origin: 0 };
}

/* where the bend starts at rest (0 = middle, 1 = screen edge): the inner edge of the outer cards */
function innerEdge(l: Layout, W: number) {
  const frac = l.origin - Math.floor(l.origin);
  const steps = l.compact ? 1 : Math.floor(l.half + 0.5 - frac) + frac;
  return Math.min(0.95, Math.max(0.3, (steps * l.pitch - l.cardW / 2) / (W / 2)));
}
const zoneFor = (inner: number, speed: number) => Math.max(0.05, Math.min(0.97, inner + BEND * (1 - inner)) - BEND_SPEED * speed);

type Card = Item & { key: string; copy: number };

/* enough copies round the loop that no card is ever seen twice at once (at least 6, so the
   wide row's 4 visible cards never wrap in sight) */
function looped(items: Item[]): Card[] {
  if (!items.length) return [];
  const copies = Math.max(1, Math.ceil(6 / items.length));
  return Array.from({ length: copies }, (_, k) => items.map((it) => ({ ...it, key: `${it.id}-${k}`, copy: k }))).flat();
}

// where the home page's row stood when a case was opened from it (relative to its start)
let keptHome: number | null = null;

export function CaseRail({ items: given, back = true }: { items: Item[]; back?: boolean }) {
  const items = looped(given);
  const n = items.length;
  const router = useRouter();
  const railRef = useRef<HTMLElement>(null);
  const glRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const glowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const draggedRef = useRef(false);
  // which copy of each case carries its view-transition name (the one that was opened)
  const [named, setNamed] = useState<Record<string, number>>({});
  const keys = items.map((i) => `${i.key}:${i.video}`).join("|");

  // back from a case: the other cards glide in again (only where the row is the board)
  useLayoutEffect(() => {
    if (back) boardBack();
  }, [back]);

  // every case page is fetched ahead, so a click always finds it ready and the card can grow
  // straight into it (a page still loading can't take part in the morph)
  const hrefs = [...new Set(given.map((it) => it.href))].join(" ");
  useLayoutEffect(() => {
    const go = () => hrefs.split(" ").forEach((h) => router.prefetch(h));
    const idle = (window as Window & { requestIdleCallback?: (f: () => void) => number }).requestIdleCallback;
    if (idle) idle(go);
    else window.setTimeout(go, 600);
  }, [hrefs, router]);

  useLayoutEffect(() => {
    const rail = railRef.current, host = glRef.current;
    if (!rail || !host) return;
    const cards = cardRefs.current.slice(0, n);
    const covers = cards.map((c) => c?.querySelector<HTMLElement>("[data-cover]") ?? null);
    const videos = cards.map((c) => c?.querySelector("video") ?? null);
    const posters = items.map((it) => it.poster);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");

    /* ---- sizes */
    let W = 0, L = layoutFor(1, 1), inner = 0.8;
    const measure = () => {
      W = rail.clientWidth || window.innerWidth;
      // the cards fit inside the rail's padding (the room its bent edges flare into)
      const cs = getComputedStyle(rail);
      L = layoutFor(W, rail.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) || 400);
      inner = innerEdge(L, W);
      rail.style.setProperty("--card-w", `${L.cardW}px`);
      rail.style.setProperty("--card-h", `${L.cardH}px`);
      rail.style.setProperty("--gl-h", `${L.cardH * EDGE.heightFactor}px`);
    };
    measure();

    const glide = new Glide(L.pitch, still.matches);
    glide.origin = L.origin;
    glide.position = glide.target = L.origin;
    // back from a case: the row is where it was when the case was opened, so the film shrinks
    // back into the very card it grew out of (the page is rebuilt on the way back)
    if (back && keptHome !== null) {
      glide.position = glide.target = L.origin + keptHome;
      keptHome = null;
    }

    /* ---- the drawn edges (only with real graphics hardware; otherwise plain cards) */
    let gl: EdgeGl | null = null;
    let glOn = false;
    let disposed = false;
    let opening = -1; // the card a case page is growing out of
    let lastMask = "";
    const glOff = () => {
      glOn = false;
      gl?.dispose();
      gl = null;
      host.style.visibility = "hidden";
      lastMask = "";
      mask(0, true);
    };
    const layoutGl = () => gl?.resize({ width: W, height: L.cardH * EDGE.heightFactor, cardW: L.cardW, cardH: L.cardH });
    const startGl = async () => {
      if (still.matches || typeof WebGL2RenderingContext === "undefined") return;
      try {
        const made = createEdgeGl(
          host,
          // each card's own video (its poster until the video has a frame)
          posters.map((poster, i) => ({ poster, live: () => (videos[i] && videos[i]!.readyState >= 2 ? videos[i] : null) })),
          glOff,
        );
        gl = made;
        layoutGl();
        // wait (a little) for the pictures, so the edges never flash empty
        const until = performance.now() + 2500;
        while (!disposed && !made.ready && performance.now() < until) await new Promise((r) => setTimeout(r, 100));
        if (disposed || gl !== made) return;
        glOn = true;
        host.style.visibility = "visible";
        kick();
      } catch {
        if (!disposed) glOff();
      }
    };

    /* ---- where everything is for the current position */
    const centreOf = (i: number) => around(i - glide.position, n) * L.pitch; // from the middle, px
    function mask(zone: number, clear = false) {
      const key = clear ? "" : `${glide.position}:${zone}:${L.cardW}:${opening}`;
      if (key === lastMask) return;
      lastMask = key;
      const a = (zone * W) / 2; // the real cards show up to here from the middle
      covers.forEach((el, i) => {
        if (!el) return;
        const c = centreOf(i);
        if (clear || i === opening || Math.abs(c) + L.cardW / 2 <= a - SEAM) {
          el.style.maskImage = "";
          return;
        }
        const left = c - L.cardW / 2; // the card's own left edge, from the middle
        el.style.maskImage = `linear-gradient(to right, transparent ${-a - left}px, #000 ${-a + SEAM - left}px, #000 ${a - SEAM - left}px, transparent ${a - left}px)`;
      });
    }
    const place = () => {
      if (opening >= 0) return; // a case is growing out of the row: it stays exactly where it is
      cards.forEach((el, i) => {
        const t = `translate3d(${centreOf(i).toFixed(2)}px,0,0)`;
        if (el) el.style.transform = t;
        const g = glowRefs.current[i]; // each card's soft glow follows it
        if (g) g.style.transform = t;
      });
    };
    // only the films on screen play (like hanif.rest's)
    const playOnScreen = () => {
      const on = visible && !document.hidden && !still.matches;
      videos.forEach((v, i) => {
        if (!v || i === opening) return;
        const shown = on && Math.abs(centreOf(i)) - L.cardW / 2 < W / 2;
        if (shown && v.paused) v.play().catch(() => {});
        else if (!shown && !v.paused) v.pause();
      });
    };
    const draw = (now: number) => {
      if (!glOn || !gl) return;
      const zone = zoneFor(inner, glide.speed);
      if (opening < 0) mask(zone);
      try {
        gl.render({ centres: cards.map((_, i) => W / 2 + centreOf(i)), zone, speed: glide.speed, now, skip: opening >= 0 ? opening : undefined });
      } catch {
        glOff();
      }
    };

    /* ---- the loop: runs while the row moves, and while the edges show playing films (at the end
       of a case page the row counts as unseen until it is: nothing plays, so nothing loads, early) */
    let raf = 0, lastT = 0;
    let visible = back, hovered = false, focused = false, resting = true, resumeT = 0;
    const frame = (t: number) => {
      raf = 0;
      const dt = Math.min(0.05, Math.max(0.001, (t - lastT) / 1000));
      lastT = t;
      const moving = opening >= 0 ? false : glide.tick(dt);
      place();
      if (moving) playOnScreen();
      draw(t);
      const live = glOn && visible && !document.hidden;
      if (moving || live) raf = requestAnimationFrame(frame);
    };
    function kick() {
      if (raf || disposed) return;
      lastT = performance.now();
      raf = requestAnimationFrame(frame);
    }

    /* ---- drifting by itself: after a second, slower under the pointer, paused while
       someone is using it, and only while it's on screen */
    const updateDrift = () => {
      const on = !resting && !focused && !glide.dragging && visible && !document.hidden && !still.matches && opening < 0;
      glide.drift(on, TUNE.drift * (hovered ? TUNE.driftHover : 1));
      playOnScreen();
      kick();
    };
    const pause = (ms = 1000) => {
      resting = true;
      window.clearTimeout(resumeT);
      resumeT = window.setTimeout(() => {
        resting = false;
        updateDrift();
      }, ms);
      updateDrift();
    };

    /* ---- input */
    let wheelT = 0;
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // up/down still scrolls the page
      e.preventDefault(); // and a sideways swipe doesn't go back a page
      pause();
      glide.wheel(e.deltaX * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? W : 1));
      window.clearTimeout(wheelT);
      wheelT = window.setTimeout(() => {
        glide.settle();
        kick();
      }, TUNE.wheelSettleMs);
      kick();
    };

    let pointer: number | null = null, downX = 0;
    const down = (e: PointerEvent) => {
      if (opening >= 0 || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
      pointer = e.pointerId;
      downX = e.clientX;
      draggedRef.current = false;
      glide.dragStart(e.clientX, e.timeStamp);
      pause();
    };
    const move = (e: PointerEvent) => {
      if (pointer !== e.pointerId) return;
      if (!draggedRef.current && Math.abs(e.clientX - downX) > TUNE.dragStartPx) {
        draggedRef.current = true;
        rail.setPointerCapture(e.pointerId);
        rail.dataset.dragging = "";
      }
      if (draggedRef.current) glide.dragMove(e.clientX, e.timeStamp);
      kick();
    };
    const up = (e: PointerEvent) => {
      if (pointer !== e.pointerId) return;
      pointer = null;
      // a tap (a click on a card) leaves the row where it is; only a drag eases to a card
      if (draggedRef.current) glide.dragEnd(e.timeStamp);
      else glide.release();
      pause();
      delete rail.dataset.dragging;
      if (rail.hasPointerCapture(e.pointerId)) rail.releasePointerCapture(e.pointerId);
      window.setTimeout(() => (draggedRef.current = false), 0);
      kick();
    };
    const key = (e: KeyboardEvent) => {
      if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      pause();
      glide.step(e.key === "ArrowRight" ? 1 : -1);
      kick();
    };
    const focusIn = (e: FocusEvent) => {
      const i = cards.findIndex((el) => el?.contains(e.target as Node));
      if (i < 0) return;
      focused = true;
      // only the keyboard brings a card into view; a click must not move the row
      let keyboard = false;
      try {
        keyboard = (e.target as Element).matches(":focus-visible");
      } catch {}
      if (keyboard && Math.abs(centreOf(i)) + L.cardW / 2 > (inner * W) / 2) glide.show(i, n);
      updateDrift();
    };
    const focusOut = (e: FocusEvent) => {
      if (rail.contains(e.relatedTarget as Node)) return;
      focused = false;
      updateDrift();
    };
    const enter = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      hovered = true;
      updateDrift();
    };
    const leave = () => {
      hovered = false;
      updateDrift();
    };

    /* ---- a case opens from this row: the row stops right where it is, the card is shown
       whole (its fade into the edge taken off, its bent copy no longer drawn), so the page
       grows straight out of it, from wherever it is, into the middle */
    let openT = 0;
    const open = (e: Event) => {
      const index = (e as CustomEvent<number>).detail;
      if (typeof index !== "number" || !cards[index]) return;
      glide.hold();
      if (back) keptHome = glide.position - L.origin;
      opening = index;
      lastMask = "";
      mask(zoneFor(inner, 0));
      draw(performance.now());
      window.clearTimeout(openT);
      // (if the page didn't go anywhere after all, the row carries on)
      openT = window.setTimeout(() => {
        opening = -1;
        lastMask = "";
        pause();
      }, 3000);
    };
    rail.addEventListener("case-open-card", open);

    const ro = new ResizeObserver(() => {
      measure();
      glide.pitch = L.pitch;
      if (glide.origin !== L.origin) {
        glide.position += L.origin - glide.origin;
        glide.target += L.origin - glide.origin;
        glide.origin = L.origin;
      }
      lastMask = "";
      layoutGl();
      place();
      kick();
    });
    ro.observe(rail);
    const io = new IntersectionObserver((es) => {
      visible = es[es.length - 1]?.isIntersecting ?? true;
      updateDrift();
    });
    io.observe(rail);
    // at the end of a case page the row's films wait (preload none) until it's a screen away
    const ahead = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        ahead.disconnect();
        videos.forEach((v, i) => {
          if (v && items[i].copy === 0 && v.preload === "none" && v.readyState === 0) {
            v.preload = "auto";
            v.load();
          }
        });
      },
      { rootMargin: "100% 0px" },
    );
    if (!back) ahead.observe(rail);
    const vis = () => updateDrift();
    document.addEventListener("visibilitychange", vis);

    rail.addEventListener("wheel", wheel, { passive: false });
    rail.addEventListener("pointerdown", down);
    rail.addEventListener("pointermove", move);
    rail.addEventListener("pointerup", up);
    rail.addEventListener("pointercancel", up);
    rail.addEventListener("pointerenter", enter);
    rail.addEventListener("pointerleave", leave);
    rail.addEventListener("keydown", key);
    rail.addEventListener("focusin", focusIn);
    rail.addEventListener("focusout", focusOut);

    place();
    pause(1000);
    const idle = window.setTimeout(startGl, 300); // the drawn edges wait until the page has settled

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(idle);
      window.clearTimeout(wheelT);
      window.clearTimeout(resumeT);
      window.clearTimeout(openT);
      ro.disconnect();
      io.disconnect();
      ahead.disconnect();
      document.removeEventListener("visibilitychange", vis);
      rail.removeEventListener("case-open-card", open);
      rail.removeEventListener("wheel", wheel);
      rail.removeEventListener("pointerdown", down);
      rail.removeEventListener("pointermove", move);
      rail.removeEventListener("pointerup", up);
      rail.removeEventListener("pointercancel", up);
      rail.removeEventListener("pointerenter", enter);
      rail.removeEventListener("pointerleave", leave);
      rail.removeEventListener("keydown", key);
      rail.removeEventListener("focusin", focusIn);
      rail.removeEventListener("focusout", focusOut);
      videos.forEach((v) => v?.pause());
      cards.forEach((el) => {
        if (el) el.style.transform = "";
      });
      covers.forEach((el) => {
        if (el) el.style.maskImage = "";
      });
      gl?.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys]);

  /* opening a case: this copy takes the case's view-transition name, the row stops with the
     card laid flat, the film's moment is handed on, and the page is pushed in */
  const openAt = (e: React.MouseEvent<HTMLAnchorElement>, i: number) => {
    if (draggedRef.current) {
      e.preventDefault();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    const it = items[i];
    const card = cardRefs.current[i];
    const v = card?.querySelector("video");
    if (v) {
      v.pause(); // the card holds the moment it was clicked; the case page's film carries on from it
      noteTime(it.slug, v.currentTime);
    }
    flushSync(() => setNamed((m) => ({ ...m, [it.slug]: it.copy })));
    railRef.current?.dispatchEvent(new CustomEvent("case-open-card", { detail: i }));
    openCase(it.slug); // pushes the other cards away from this one
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    card?.classList.add("is-lifting");
    window.setTimeout(() => router.push(it.href, { transitionTypes: ["nav-forward"] }), still ? 0 : 90);
  };

  return (
    <section ref={railRef} className="case-rail" data-lenis-prevent-horizontal="" aria-roledescription="carousel" aria-label="Case studies">
      {items.map((it, i) => (
        <div
          key={`glow-${it.key}`}
          ref={(el) => {
            glowRefs.current[i] = el;
          }}
          className="case-rail-glow"
          aria-hidden="true"
        />
      ))}
      <div ref={glRef} className="case-rail-gl" aria-hidden="true" />
      {items.map((it, i) => {
        const mine = (named[it.slug] ?? 0) === it.copy; // the copy that grows into the case page
        return (
          <div
            key={it.key}
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
            className="case-rail-card"
            role="group"
            aria-roledescription="slide"
            aria-label={`${(i % given.length) + 1} of ${given.length}`}
            aria-hidden={it.copy > 0 ? true : undefined}
            data-push=""
            data-case={mine ? it.slug : undefined}
          >
            <ViewTransition name={mine ? `case-${it.slug}` : `case-${it.slug}-copy-${it.copy}`} share="case-morph" default="none">
              <Link
                href={it.href}
                className="case-rail-link"
                aria-label={`Read the ${it.title} case`}
                tabIndex={it.copy > 0 ? -1 : undefined}
                draggable={false}
                onClick={(e) => openAt(e, i)}
                onPointerEnter={() => router.prefetch(it.href)}
                onFocus={() => router.prefetch(it.href)}
              >
                <div className="case-rail-cover" data-cover="">
                  {/* (on the home page only the first copy of each case loads ahead, the repeats when they
                      come on screen; at the end of a case page none load until the row is near, see the effect) */}
                  <video src={it.video} poster={it.poster} muted loop playsInline preload={back && it.copy === 0 ? "auto" : "none"} draggable={false} />
                </div>
              </Link>
            </ViewTransition>
          </div>
        );
      })}
    </section>
  );
}
