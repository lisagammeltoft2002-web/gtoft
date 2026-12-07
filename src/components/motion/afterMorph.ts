"use client";

/* Heavy start-up work (reveals, WebGL, line splitting) waits until a page transition has
   finished: while a card grows into its case page (or the film shrinks back into its card) the
   main thread stays free, so the morph runs at full frame rate (Lisa 2026-12-07: "very laggy").
   Every view transition goes through document.startViewTransition (React's and ours), so we
   note the one running here. */

let running: Promise<unknown> | null = null;
let onNext: (() => void) | null = null;
/** Runs `fn` once the next page transition is ready (its pictures taken, its animations set). */
export function nextMorph(fn: () => void) {
  onNext = fn;
}

if (typeof document !== "undefined" && typeof document.startViewTransition === "function") {
  const start = document.startViewTransition.bind(document);
  document.startViewTransition = ((...args: Parameters<typeof start>) => {
    const t = start(...args);
    // (one transition taking over from another skips the first: not an error)
    t.ready.catch(() => {});
    t.updateCallbackDone.catch(() => {});
    // React cancels the new page's fade-in (the root's), so the new page would cover the old one
    // from the first frame: put it back, on the same curve as the morph
    t.ready
      .then(() => {
        const html = document.documentElement;
        const pseudo = "::view-transition-new(root)";
        if (html.getAnimations({ subtree: true }).some((a) => (a.effect as KeyframeEffect | null)?.pseudoElement === pseudo)) return;
        const css = getComputedStyle(html);
        const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
        html.animate({ opacity: [0, 1] }, { pseudoElement: pseudo, duration: still ? 200 : parseFloat(css.getPropertyValue("--morph")) * 1000 || 700, easing: css.getPropertyValue("--morph-ease").trim() || "ease", fill: "both" });
      })
      .catch(() => {});
    const next = onNext;
    onNext = null;
    if (next) t.ready.then(next).catch(() => {});
    const mine = t.finished.catch(() => {}).then(() => {
      if (running === mine) running = null;
    });
    running = mine;
    return t;
  }) as typeof document.startViewTransition;
}

/* the waiting jobs run one at a time, each in its own idle moment, so the page you land on
   never freezes for all of them at once */
const queue: (() => void)[] = [];
let draining = false;
const idle = (f: () => void) => {
  const ric = (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
  if (ric) ric(f, { timeout: 120 });
  else setTimeout(f, 16);
};
const drain = () => {
  const job = queue.shift();
  if (!job) {
    draining = false;
    return;
  }
  job();
  idle(drain);
};

/** Runs `fn` once the page transition running now has finished (in its own idle moment, after
    any others waiting), or at once if none is running. Returns a cancel, for an effect's clean-up. */
export function afterMorph(fn: () => void): () => void {
  let live = true;
  if (!running) fn();
  else
    running.then(() => {
      queue.push(() => live && fn());
      if (!draining) {
        draining = true;
        idle(drain);
      }
    });
  return () => {
    live = false;
  };
}
