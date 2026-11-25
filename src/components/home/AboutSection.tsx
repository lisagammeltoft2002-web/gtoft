"use client";

import { useEffect, useState } from "react";
import { AboutCards } from "./AboutCards";

/* "A bit about me", in several versions to compare: the ring (A), the scroll deck (C), and
   three other ways to lay out the same cards: a desk, a field in the wind and a hand of
   playing cards (see AboutCards). While developing, a small switch in the corner flips
   between them (remembered in this browser); a published build shows the ring. Remove the
   switch and the versions not chosen once Lisa has picked. */

type Item = { id: string; label: string; short: string; flat?: boolean; node: React.ReactNode };
// user testing: only the two finalists (1 Desk, 3 Hand); the ring, field and deck stay in the
// code until she has picked
const VARIANTS = [
  ["desk", "1 · Desk"],
  ["hand", "3 · Hand"],
] as const;
type Variant = (typeof VARIANTS)[number][0];
const KEY = "about-variant";
const DEV = true; // the switch shows in every build while testing

export function AboutSection({ items, title, line }: { items: Item[]; title: string; line: string }) {
  const [v, setV] = useState<Variant>("desk");
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      // read after the first render, so the server and the browser start the same (dev-only switch)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (DEV && VARIANTS.some(([k]) => k === saved)) setV(saved as Variant);
    } catch {}
  }, []);
  const pick = (next: Variant) => {
    setV(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {}
    // the versions are very different heights (the deck is several screens tall), so after
    // swapping, go to the start of the section rather than staying at the old scroll
    // position (which could land in the footer)
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const el = document.getElementById("about");
        if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: "instant" });
      }),
    );
  };

  return (
    <>
      <AboutCards key={v} items={items} layout={v} title={title} line={line} />
      {DEV && (
        <div className="about-switch" role="group" aria-label="Compare versions of A bit about me">
          {VARIANTS.map(([k, label]) => (
            <button key={k} type="button" aria-pressed={v === k} onClick={() => pick(k)}>
              {label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
