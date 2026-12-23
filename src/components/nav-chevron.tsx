/** The arrow inside a `.nav-arrow` circle. Drawn, not typed: the ‹ › characters
 *  sit low in their line box, which left them about 3px below centre. */
export function NavChevron({ dir }: { dir: "prev" | "next" }) {
  return (
    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={dir === "prev" ? "M8 1.5 4 6l4 4.5" : "M4 1.5 8 6l-4 4.5"} />
    </svg>
  );
}
