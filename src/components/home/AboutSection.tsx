import { AboutCards } from "./AboutCards";

/* "A bit about me": the cards laid out on a desk (Lisa's pick, 2026-11-29, over the hand of
   playing cards). */

type Item = { id: string; label: string; short: string; flat?: boolean; node: React.ReactNode };

export function AboutSection({ items, title, line }: { items: Item[]; title: string; line: string }) {
  return <AboutCards items={items} title={title} line={line} />;
}
