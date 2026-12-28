/**
 * The site's one carousel control: ‹ dots ›, with the current dot stretched
 * into an accent pill. Used under the project galleries and under the image
 * close-ups, so both read as the same thing. Colour comes from
 * `--gallery-accent` on a parent.
 */
function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d={direction === "left" ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
    </svg>
  );
}

export function CarouselNav({
  labels,
  active,
  onGo,
  itemNoun = "slide",
  loop = false,
  prominent = false,
  className = "",
}: {
  /** One name per slide, for screen readers. */
  labels: string[];
  active: number;
  onGo: (index: number) => void;
  /** Used in control names: "Previous drawing", "Next rendering". */
  itemNoun?: string;
  /** The arrows wrap round at the ends instead of switching off. */
  loop?: boolean;
  /** Arrows as clear outlined circles, for views where they must be seen. */
  prominent?: boolean;
  className?: string;
}) {
  const count = labels.length;
  const arrow = (direction: "left" | "right") => {
    const target = active + (direction === "left" ? -1 : 1);
    return (
      <button
        type="button"
        onClick={() => onGo(loop ? (target + count) % count : target)}
        disabled={!loop && (target < 0 || target >= count)}
        aria-label={`${direction === "left" ? "Previous" : "Next"} ${itemNoun}`}
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${prominent ? "carousel-arrow" : "text-foreground/70 hover:text-foreground"} transition-[color,opacity] duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-6px] focus-visible:outline-[var(--gallery-accent)] disabled:cursor-default disabled:opacity-25 disabled:hover:text-foreground/70 motion-reduce:transition-none`}
      >
        <Chevron direction={direction} />
      </button>
    );
  };
  return (
    /* Exactly one dot is ever the wide pill, and its button's width is set
       here rather than following the pill as it stretches: so the row's total
       width, and the chevrons' positions, never change, even mid-animation. Long sets tighten to fit a phone. */
    <div className={`flex max-w-full items-center justify-center ${prominent ? "carousel-nav--prominent" : ""} ${className}`}>
      {arrow("left")}
      {labels.map((label, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onGo(i)}
          aria-label={`Go to ${label}`}
          aria-current={active === i ? "true" : undefined}
          className={`group flex h-11 items-center justify-center focus-visible:outline-none ${
            active === i ? "w-8 shrink-0" : "w-7 min-w-2 shrink"
          }`}
        >
          <span
            className={`h-1.5 shrink-0 rounded-full transition-all duration-300 group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-offset-[3px] group-focus-visible:outline-[var(--gallery-accent)] motion-reduce:transition-none ${
              active === i ? "w-6 bg-[var(--gallery-accent)]" : "w-1.5 bg-foreground/35 group-hover:bg-foreground/60"
            }`}
          />
        </button>
      ))}
      {arrow("right")}
    </div>
  );
}
