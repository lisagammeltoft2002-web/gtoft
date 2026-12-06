/* A card's words, the same on every card: its title centred at the top, its one line centred
   at the bottom, the picture in between. Either can be left out. Sized in the card's own
   units (cqw), so they grow and shrink with the card. With `href` the bottom line is a link
   (opens in a new tab). */
export function BottomText({ title, text, href, label }: { title?: string; text?: string; href?: string; label?: string }) {
  return (
    <>
      {title && (
        <p className="card-title" aria-hidden="true">
          {title}
        </p>
      )}
      {text &&
        (href ? (
          <a className="card-line bottom-link" href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
            {text}
          </a>
        ) : (
          <p className="card-line" aria-hidden="true">
            {text}
          </p>
        ))}
    </>
  );
}
