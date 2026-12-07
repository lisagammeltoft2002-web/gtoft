"use client";

import { useEffect } from "react";

/* Back from a case page (the browser's back button, a swipe, the keyboard) plays the way in
   backwards: the big film shrinks into its card in the case row, wherever that card is, the
   page's colour fades back to the home page's.

   A browser back on its own isn't a transition: the router just swaps the pages. So this
   hears the back first (the Navigation API's "navigate" event, before anything changes),
   starts a view transition while the case page is still showing (the film named as the
   card's other end), and holds the back (a deferred commit) until the transition has its
   picture of the case page. Then the router brings the home page back, React runs it as a
   transition of its own (taking over, with the film and the card already named on both sides),
   and if it doesn't, this one names the card and finishes the morph itself. The shared styles
   (.case-morph, the page fade) do the rest; `vt-back` on <html> marks it as the way back.

   The listener is put up once and stays (the router hides the case page, and runs its
   effects' clean-ups, before it's done); it reads which case is showing from `showing`. */

const MORPH = "case-morph";
let showing: string | null = null; // the case page last shown
let installed = false;

const name = (el: HTMLElement | null, slug: string, on: boolean) => {
  if (!el) return;
  el.style.viewTransitionName = on ? `case-${slug}` : "";
  (el.style as CSSStyleDeclaration & { viewTransitionClass?: string }).viewTransitionClass = on ? MORPH : "";
};
// the card in the row: the copy of this case nearest the middle of the window
const card = (slug: string) =>
  [...document.querySelectorAll<HTMLElement>(`.case-rail-card[data-case="${slug}"]`)]
    .map((el) => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ r }) => r.width > 0 && r.right > 0 && r.left < window.innerWidth)
    .sort((a, b) => Math.abs(a.r.left + a.r.width / 2 - window.innerWidth / 2) - Math.abs(b.r.left + b.r.width / 2 - window.innerWidth / 2))[0]?.el ?? null;
const until = (ok: () => boolean, ms = 1500) =>
  new Promise<void>((done) => {
    const t0 = performance.now();
    // (a timer, not animation frames: the browser holds its frames while a transition waits)
    const look = () => (ok() || performance.now() - t0 > ms ? done() : window.setTimeout(look, 16));
    look();
  });

type VT = { finished: Promise<void> };
type NavigateEvent = Event & {
  navigationType: string;
  destination: { url: string };
  canIntercept: boolean;
  intercept: (o: { precommitHandler?: () => Promise<void> }) => void;
};
function onNavigate(e: Event) {
  const n = e as NavigateEvent;
  const slug = showing;
  if (!slug || n.navigationType !== "traverse" || new URL(n.destination.url).pathname !== "/") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const film = document.querySelector<HTMLElement>(`.case-hero[data-case="${slug}"] .film-stage`);
  const r = film?.getBoundingClientRect();
  if (!film || !r || r.width === 0 || r.bottom < 0) return; // (the film isn't on screen: an ordinary back)
  showing = null;
  name(film, slug, true);
  // the case page's first screen fades out as one picture on the morph's curve, uncovering the
  // home page, the way the home page faded going in (the page's own picture is see-through)
  const hero = film.closest<HTMLElement>(".case-hero");
  if (hero) hero.style.viewTransitionName = "page-out";
  const html = document.documentElement;
  html.classList.add("vt-back");
  // the back waits (it doesn't commit, so the router doesn't move) until the transition has its
  // picture of the case page
  let pictured = () => {};
  const held = new Promise<void>((ok) => (pictured = ok));
  if (n.canIntercept) {
    try {
      n.intercept({ precommitHandler: () => Promise.race([held, new Promise<void>((ok) => window.setTimeout(ok, 400))]) });
    } catch {
      /* (no deferred commit here: the router moves at once) */
    }
  }
  let to: HTMLElement | null = null;
  const t = (document as Document & { startViewTransition: (o: unknown) => VT }).startViewTransition({
    update: async () => {
      pictured();
      name(film, slug, false);
      await until(() => location.pathname === "/" && !!card(slug) && !film.checkVisibility());
      to = card(slug);
      name(to, slug, true);
    },
  });
  const done = () => {
    name(to, slug, false);
    if (hero) hero.style.viewTransitionName = ""; // (kept till now: React's own transition takes over and takes its picture too)
    window.setTimeout(() => html.classList.remove("vt-back"), 1200);
  };
  t.finished.then(done, done);
}

export function BackMorph({ slug }: { slug: string }) {
  useEffect(() => {
    showing = slug;
    const nav = (window as Window & { navigation?: EventTarget }).navigation;
    if (installed || !nav || typeof (document as Document & { startViewTransition?: unknown }).startViewTransition !== "function") return;
    installed = true;
    nav.addEventListener("navigate", onNavigate);
  }, [slug]);
  return null;
}

/** The menu's "Home" on a case page you came to from the home page: go back to it (the way
    back zooms the film into its card, see above) instead of opening the home page anew.
    Says whether it did. */
export function backHome() {
  type Nav = { entries: () => { url: string | null }[]; currentEntry: { index: number } | null };
  const nav = (window as Window & { navigation?: Nav }).navigation;
  const at = nav?.currentEntry?.index ?? -1;
  const prev = at > 0 ? nav!.entries()[at - 1]?.url : null;
  if (!showing || !location.pathname.startsWith("/work/") || !prev || new URL(prev).pathname !== "/" || new URL(prev).hash) return false;
  history.back();
  return true;
}
