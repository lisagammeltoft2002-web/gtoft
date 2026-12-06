/* the site's one arrow (→, ← with back, ↓ with down). Its own file so that pages using it,
   like the footer on every page, don't also load the case films it used to live with. */
export function Arrow({ back = false, down = false }: { back?: boolean; down?: boolean }) {
  const turn = back ? "scaleX(-1)" : down ? "rotate(90deg)" : undefined;
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={turn ? { transform: turn } : undefined}>
      <path d="M3 8h10M8.5 3.5 13 8l-4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
