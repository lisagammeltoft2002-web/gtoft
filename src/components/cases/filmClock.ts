/* A case's film keeps running from the home card into the case page: when a card is opened,
   its film's place in the loop is noted, and the same film on the case page picks up from
   exactly there (plus the time the click took). So the picture inside the growing card never
   jumps or crossfades between two different moments. */

const live = new Map<string, () => number>(); // the home card's film: where it is now
let saved: { slug: string; time: number; at: number } | null = null;

/** the home card's film says how to read its time (call with null when it goes away) */
export function registerFilm(slug: string, now: (() => number) | null) {
  if (now) live.set(slug, now);
  else live.delete(slug);
}

/** opening a case: remember where its film is */
export function noteFilm(slug: string) {
  const now = live.get(slug);
  saved = now ? { slug, time: now(), at: performance.now() } : null;
}

/** the case page's film: where to start, if it was just opened from its card */
export function takeFilm(slug: string): number | null {
  if (!saved || saved.slug !== slug || performance.now() - saved.at > 4000) return null;
  // (not used up: React may set the film up twice while the page arrives; it expires instead)
  return saved.time + (performance.now() - saved.at) / 1000;
}
