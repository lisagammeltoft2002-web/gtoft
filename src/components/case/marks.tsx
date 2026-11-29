import { Fragment } from "react";

/* Copy marks its key phrase ==like this==. `marked` turns those into <mark class="hl">
   (drawn over with the sunflower highlighter, see RevealWords); `plain` drops the marks
   (page titles, descriptions, screen-reader text). */
const MARK = /==(.+?)==/g;

export function plain(text: string) {
  return text.replace(MARK, "$1");
}

export function marked(text: string) {
  const parts = text.split(MARK);
  return parts.map((p, i) =>
    i % 2 ? (
      <mark key={i} className="hl">
        {p}
      </mark>
    ) : (
      <Fragment key={i}>{p}</Fragment>
    ),
  );
}
