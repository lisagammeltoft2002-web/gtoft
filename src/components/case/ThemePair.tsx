"use client";

import { useState } from "react";

/* One scene in both themes. The round toggle cross-fades light to dark, the same way the
   image follows the theme switch on velory.com. With a caption it is a page capture, framed
   like the other screenshots, and the frame around it goes dark too. */
export function ThemePair({ light, dark, alt, caption, free }: { light: string; dark: string; alt: string; caption?: string; free?: boolean }) {
  const [isDark, setDark] = useState(false);
  const toggle = (
    <button
      type="button"
      className="case-pair-toggle"
      aria-pressed={isDark}
      aria-label="Dark mode"
      onClick={() => setDark((d) => !d)}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" />
      </svg>
      <span>{isDark ? "Dark" : "Light"}</span>
    </button>
  );

  // on its own, no card around it (the caption is placed by the page)
  if (free)
    return (
      <div className={`case-pair-frame case-pair ${isDark ? "is-dark" : ""}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={light} alt={alt} className="case-pair-light" loading="lazy" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={dark} alt="" aria-hidden="true" className="case-pair-dark" loading="lazy" />
        {toggle}
      </div>
    );

  if (caption)
    return (
      <figure className={`case-media case-media-shot case-pair ${isDark ? "is-dark" : ""}`}>
        <div className="case-pair-frame">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={light} alt={alt} className="case-pair-light" loading="lazy" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={dark} alt="" aria-hidden="true" className="case-pair-dark" loading="lazy" />
        </div>
        <figcaption className="t-label">{caption}</figcaption>
        {toggle}
      </figure>
    );

  return (
    <div className={`case-media case-pair ${isDark ? "is-dark" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={light} alt={alt} className="case-pair-light" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={dark} alt="" aria-hidden="true" className="case-pair-dark" />
      {toggle}
    </div>
  );
}
