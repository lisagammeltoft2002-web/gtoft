/* One line of words along the bottom of a card, reading left to right: the title first,
   then its text on the same line (a long line wraps onto a second line, upwards). Sized in
   the card's own units (cqw), so it grows and shrinks with the card. With `href` the line is
   a link (opens in a new tab). */
export function BottomText({ title, text, href, label }: { title?: string; text?: string; href?: string; label?: string }) {
  const words = (
    <>
      {title && <span className="bottom-title">{title}</span>}
      {title && text && <span className="bottom-dot">{" · "}</span>}
      {text && <span className="bottom-line">{text}</span>}
    </>
  );
  if (href)
    return (
      <a className="bottom-text bottom-link" href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
        {words}
      </a>
    );
  return (
    <p className="bottom-text" aria-hidden="true">
      {words}
    </p>
  );
}
