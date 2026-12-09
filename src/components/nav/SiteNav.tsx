"use client";

import { backHome } from "@/components/case/BackMorph";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { caseStudies, site } from "@/content/site";

/* The way round the site, the same on every page: one slim black pill in the top middle of
   the screen with the logo: a real sunflower (Lisa's own photo) and "G Toft". The sunflower turns with the
   scroll and spins once when a new page opens.

   Clicking the pill opens a small black bubble of links under it: the pages, then email and
   LinkedIn, nothing more. Esc (focus goes back to the pill), a tap outside or a link closes
   it. The pill slips away while you read down and comes back as soon as you scroll up. */

const ORDER = ["velory-com", "velory-studio", "actionable-insights"];
const CASES = ORDER.map((slug) => caseStudies.find((c) => c.slug === slug)!).filter(Boolean);

export function SiteNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const bar = useRef<HTMLElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const mark = useRef<HTMLSpanElement>(null);

  /* hide while reading down, back on the way up; the sunflower turns with the scroll */
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    let last = window.scrollY, raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const dy = y - last;
      if (y < 80 || dy < -6) el.dataset.hidden = "false";
      else if (dy > 6) el.dataset.hidden = "true";
      if (Math.abs(dy) > 6 || y < 80) last = y;
      mark.current?.style.setProperty("--turn", `${(y * 0.12).toFixed(1)}deg`);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [path]);

  /* a new page: the sunflower spins once, like it's loading it in; the menu closes */
  useEffect(() => {
    const m = mark.current;
    if (m) {
      m.classList.remove("is-spinning");
      void m.offsetWidth; // restart the animation
      m.classList.add("is-spinning");
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [path]);

  /* Esc or a tap outside closes the bubble (Esc puts focus back on the pill) */
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus({ preventScroll: true });
    };
    window.addEventListener("pointerdown", out);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointerdown", out);
      window.removeEventListener("keydown", key);
    };
  }, [open]);

  const close = () => setOpen(false);
  const links = [
    { href: "/", label: "Home", now: path === "/" },
    ...CASES.map((c) => ({ href: `/work/${c.slug}`, label: c.title, now: path === `/work/${c.slug}` })),
    { href: "/#about", label: "About", now: false },
    { href: "/#contact", label: "Contact", now: false },
  ];

  return (
    <header ref={bar} className="site-bar" data-open={open} data-hidden="false">
      <div ref={wrap} className="site-menu-wrap">
        <button ref={button} type="button" className="site-pill" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen((o) => !o)}>
          {/* the pill's black, its own layer so the intro can pop it out from the logo */}
          <span className="site-pill-bg" aria-hidden="true" />
          <span ref={mark} className="site-mark">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/home/sunflowers/sf-mark.webp" alt="" width={20} height={20} draggable={false} />
          </span>
          <span className="site-logo">G Toft</span>
          <span className="sr-only">, menu</span>
        </button>
        <nav id="site-menu" className="site-menu" data-open={open} aria-label="Menu" inert={!open}>
          <ul>
            {links.map((l, i) => (
              <li key={l.href} style={{ "--i": i } as React.CSSProperties}>
                <Link
                  href={l.href}
                  aria-current={l.now ? "page" : undefined}
                  onClick={(e) => {
                    close();
                    if (l.href === "/" && backHome()) e.preventDefault(); // (back the way you came: the film zooms into its card)
                  }}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="site-menu-out">
            <li style={{ "--i": links.length } as React.CSSProperties}>
              <a href="/cv" data-cv="" aria-haspopup="dialog" onClick={close}>
                CV
              </a>
            </li>
            <li style={{ "--i": links.length + 1 } as React.CSSProperties}>
              <a href={`mailto:${site.email}`}>Email</a>
            </li>
            <li style={{ "--i": links.length + 2 } as React.CSSProperties}>
              <a href={site.linkedin} target="_blank" rel="noreferrer">
                LinkedIn <span aria-hidden="true">↗</span>
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
