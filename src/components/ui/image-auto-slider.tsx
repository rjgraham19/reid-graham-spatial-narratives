import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * An edge-to-edge band of images scrolling horizontally on an endless loop.
 *
 * The list is rendered twice back-to-back and the track is animated by exactly
 * -50%, so the seam is invisible and the loop never jumps. Fades, hover and
 * the pause-on-hover are CSS-only; the injected `<style>` is scoped to the
 * `.ias-*` classes and never touches `html`/`body`.
 *
 * Adapted from the 21st.dev "image-auto-slider" — parameterised, made
 * optionally clickable (`onImageClick`), stripped of the global
 * `html, body { … }` reset it shipped with, height driven by the card sizes
 * rather than `min-h-screen`, and given a `prefers-reduced-motion` stop.
 */

const DEFAULT_IMAGES = [
  "https://images.unsplash.com/photo-1518495973542-4542c06a5843?q=80&w=1600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1472396961693-142e6e269027?q=80&w=1600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1505142468610-359e7d316be0?q=80&w=1600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1482881497185-d4a9ddbe4151?q=80&w=1600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1524799526615-766a9833dec0?q=80&w=1600&auto=format&fit=crop",
];

export function ImageAutoSlider({
  images = DEFAULT_IMAGES,
  imageAlts,
  imageSrcSets,
  imageAspects,
  speedSeconds = 40,
  reverse = false,
  paused = false,
  onImageClick,
  className,
  imageClassName,
  imageSizes = "(min-width: 1024px) 352px, (min-width: 768px) 320px, (min-width: 640px) 240px, 192px",
}: {
  /** Image URLs, in order. Rendered twice for the seamless loop. */
  images?: string[];
  /** Optional alt / label per image (parallel to `images`). */
  imageAlts?: string[];
  /** Optional `srcset` per image (parallel to `images`) — small, tile-sized
   *  copies, so a 22rem card never downloads a multi-megabyte original. */
  imageSrcSets?: string[];
  /** Optional width ÷ height per image (parallel to `images`). When given,
   *  every tile keeps the height from `imageClassName` and takes its own
   *  width from its shape, so wide and tall photos share one height instead
   *  of all being cropped square. Omit for the original square cards.
   *  Requires the tile height as a CSS variable, `--ias-h` (set it per
   *  breakpoint in `imageClassName`): each tile is then exactly --ias-h
   *  tall and --ias-h × aspect wide. Explicit sizes, because iPhone Safari
   *  ignored aspect-ratio on these flex-item buttons and sized each tile to
   *  its photo's full pixel width, so the belt raced and tiles vanished. */
  imageAspects?: number[];
  /** Seconds for one full pass of the (duplicated) track. Lower = faster. */
  speedSeconds?: number;
  /** Scroll left-to-right instead of right-to-left. */
  reverse?: boolean;
  /** Freeze the scroll (e.g. while a viewer opened from a tile is up). */
  paused?: boolean;
  /** When set, each tile becomes a button; called with the index into `images`. */
  onImageClick?: (index: number) => void;
  className?: string;
  /** Extra classes on each tile — e.g. to change the card size. */
  imageClassName?: string;
  /** `sizes` for the tile images — pass one matching `imageClassName` when
   *  it changes the card size. Defaults to the built-in card sizes. */
  imageSizes?: string;
}) {
  const n = images.length;
  // One "set" is the images repeated until it's comfortably wider than any
  // screen (≥ 10 tiles), so the belt never runs out and shows black before
  // the loop comes back round. The track is two identical sets; sliding it
  // by exactly -50% lands on the seam.
  const reps = n > 0 ? Math.max(1, Math.ceil(10 / n)) : 0;
  const set = Array.from({ length: reps }, () => images).flat();
  const loop = [...set, ...set];
  const clickable = typeof onImageClick === "function";

  // The belt keeps moving under the pointer (Reid: pausing on hover made the
  // band feel stuck). It was paused on hover so a click couldn't land on a
  // tile that slid in; at these speeds a tile takes seconds to cross, so
  // the click still opens the photo actually under the cursor. Hovering a
  // tile still lifts it (see .ias-item:hover). It does stop while the
  // lightbox is open (`paused`).
  return (
    <div className={cn("ias-root relative w-full overflow-hidden", className)}>
      <style>{IAS_CSS}</style>
      <div
        className="ias-track flex w-max"
        style={
          {
            // Scaled by the repeats so the belt keeps the same on-screen speed.
            animationDuration: `${speedSeconds * Math.max(1, reps)}s`,
            animationDirection: reverse ? "reverse" : "normal",
            animationPlayState: paused ? "paused" : "running",
          } as CSSProperties
        }
      >
        {loop.map((src, i) => {
          const idx = i % n;
          const isDupe = i >= n; // only the first pass of the images is announced
          const alt = imageAlts?.[idx] ?? "";
          const aspect = imageAspects?.[idx];
          const tileStyle: CSSProperties | undefined = aspect
            ? { height: "var(--ias-h)", width: `calc(var(--ias-h) * ${aspect})` }
            : undefined;
          const tileClass = cn(
            // Trailing margin on every tile (not a flex gap) so the two sets
            // are exactly equal widths and the -50% slide is seamless.
            "ias-item mr-4 md:mr-6 h-48 w-48 shrink-0 overflow-hidden shadow-2xl sm:h-60 sm:w-60 md:h-80 md:w-80 lg:h-[22rem] lg:w-[22rem]",
            imageClassName,
          );
          const img = (
            <img
              src={src}
              srcSet={imageSrcSets?.[idx]}
              // The tile's rendered width at each breakpoint (see tileClass).
              sizes={imageSrcSets ? imageSizes : undefined}
              alt={alt}
              aria-hidden={isDupe || undefined}
              loading="eager"
              decoding="async"
              draggable={false}
              className="h-full w-full object-cover"
            />
          );

          return clickable ? (
            <button
              key={i}
              type="button"
              onClick={() => onImageClick?.(idx)}
              aria-hidden={isDupe || undefined}
              tabIndex={isDupe ? -1 : undefined}
              aria-label={alt ? `Open image: ${alt}` : `Open image ${idx + 1}`}
              className={cn(tileClass, "block cursor-pointer border-0 bg-secondary p-0")}
              style={tileStyle}
            >
              {img}
            </button>
          ) : (
            <div key={i} className={tileClass} style={tileStyle}>
              {img}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const IAS_CSS = `
@keyframes ias-scroll {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}
.ias-root {
  -webkit-mask: linear-gradient(90deg, transparent 0%, #000 8%, #000 92%, transparent 100%);
  mask: linear-gradient(90deg, transparent 0%, #000 8%, #000 92%, transparent 100%);
}
.ias-track {
  animation-name: ias-scroll;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  will-change: transform;
}
.ias-item {
  transition: transform 0.3s ease, filter 0.3s ease;
}
button.ias-item:hover {
  transform: scale(1.04);
  filter: brightness(1.08);
}
@media (prefers-reduced-motion: reduce) {
  .ias-track { animation: none; }
}
`;

/** Alias so a copy of the 21st.dev demo (`import { Component } from …`) works. */
export { ImageAutoSlider as Component };
