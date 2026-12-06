/* A case's film keeps running from the home card into the case page: when a card is opened,
   its film's place in the loop is noted, and the same film on the case page picks up from
   exactly there (plus the time the click took). So the picture inside the growing card never
   jumps or crossfades between two different moments.

   The home row also reads the clock: each card has a recording of its film (a video), which
   the bent edges draw, and the row keeps that video at the same moment as the live card, so
   the card's content carries on unbroken into the edge (see home/CaseRail). */

import type gsap from "gsap";

export type FilmClock = {
  /** where the film is in its loop, in seconds */
  time: () => number;
  /** whether it's running right now */
  playing: () => boolean;
  /** the timeline itself (only used to record the films, in development) */
  tl: gsap.core.Timeline;
};

const live = new Map<string, FilmClock>(); // the home cards' films
let saved: { slug: string; time: number; at: number } | null = null;

/** the home card's film says how to read its clock (call with null when it goes away) */
export function registerFilm(slug: string, clock: FilmClock | null) {
  if (clock) live.set(slug, clock);
  else live.delete(slug);
  if (process.env.NODE_ENV !== "production" && typeof window !== "undefined")
    (window as unknown as { __films?: Map<string, FilmClock> }).__films = live;
}

/** the home card's film, if it's on the page */
export function filmOf(slug: string) {
  return live.get(slug) ?? null;
}

/** opening a case: remember where its film is */
export function noteFilm(slug: string) {
  const film = live.get(slug);
  saved = film ? { slug, time: film.time(), at: performance.now() } : null;
}

/** opening a case from its recorded film (the home row's cards): remember that moment */
export function noteTime(slug: string, time: number) {
  saved = { slug, time, at: performance.now() };
}

/** the case page's film: where to start, if it was just opened from its card */
export function takeFilm(slug: string): number | null {
  if (!saved || saved.slug !== slug || performance.now() - saved.at > 4000) return null;
  // (not used up: React may set the film up twice while the page arrives; it expires instead)
  return saved.time + (performance.now() - saved.at) / 1000;
}

/** on the case page, a film pauses and plays again when you click it (or press Enter or Space
    on it): it becomes a button saying which. `toggle` does it and says whether it's now held */
export function pauseOnClick(el: HTMLElement, toggle: () => boolean) {
  const label = (held: boolean) => {
    el.setAttribute("aria-pressed", String(held));
    el.setAttribute("aria-label", held ? "Play the film" : "Pause the film");
    if (held) el.dataset.held = "";
    else delete el.dataset.held;
  };
  const click = () => label(toggle());
  const key = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    click();
  };
  el.setAttribute("role", "button");
  el.tabIndex = 0;
  el.classList.add("film-pausable");
  label(false);
  el.addEventListener("click", click);
  el.addEventListener("keydown", key);
  return () => {
    el.removeEventListener("click", click);
    el.removeEventListener("keydown", key);
    el.removeAttribute("role");
    el.removeAttribute("aria-pressed");
    el.removeAttribute("aria-label");
    el.classList.remove("film-pausable");
  };
}
