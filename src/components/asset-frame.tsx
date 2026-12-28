import type { CSSProperties, ReactNode } from "react";

/**
 * Shared frame for embedded project assets — the image galleries and the
 * "Explore in 3D" viewers — so they all sit on the page the same way:
 *
 *   LABEL                          compact, thin, uppercase, 12px above
 *   ┌───────────────────┐ ┌──┐
 *   │       stage       │ │  │     galleries: stage + thumbnail rail
 *   └───────────────────┘ └──┘     3D viewers: the stage takes the whole width
 *        controls row              quiet, beneath the stage — never over it
 *          hint line               interaction instruction, space reserved
 *
 * Outer edges always sit on the shared asset margins (`.asset-group`: full
 * width on phones; 90% of the content column, at most 1400px, from md), so
 * every asset with a visible edge lines up down the page (Reid, Dec 27).
 * The one exception is a window so short that the stage wouldn't fit in it.
 */

/** The category label above a stage ("Renderings", "Explore in 3D"). */
export const ASSET_LABEL_CLASS =
  "asset-label";

/** The interaction hint under the controls ("Drag the handle to…"). */
export const ASSET_HINT_CLASS =
  "asset-hint";

/** An image's caption (sits 6px under it, right-aligned). Same type as the
 *  hint — captions and instructions share one style. */
export const ASSET_CAPTION_CLASS =
  "asset-caption";

/** Supporting blurb (also styled site-wide via `.body-statement`). */
export const ASSET_BLURB_CLASS = "body-statement font-display text-pretty";

/** Footprint for an image group / asset below the hero (see `.asset-group`). */
export const ASSET_GROUP_CLASS = "asset-group";

/** A quiet text control for the row under a stage (view presets etc.). */
export const ASSET_CONTROL_CLASS =
  "asset-control flex h-11 min-w-11 items-center justify-center px-2 font-display text-[11px] font-light uppercase tracking-[0.14em] text-foreground/65 transition-colors duration-200 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-6px] focus-visible:outline-[var(--asset-accent)] disabled:cursor-default disabled:opacity-30 motion-reduce:transition-none md:text-[12px]";

/** Outer class for an AssetFrame's stage. */
export const ASSET_STAGE_CLASS = "relative aspect-[var(--stage-ratio)] w-full overflow-hidden";

/** Gap between rail thumbnails, px — matches the rail's `gap-1.5`. */
export const THUMB_GAP = 6;

/** Rail is sized as if there were at least this many thumbnails. */
export const MIN_THUMBS = 6;

/**
 * Sizing variables for the stage + rail grid.
 *
 * The rail's thumbnails share its width, so their stacked height is
 * rail × Σ(1/aspect) + the gaps (`thumbK` is that Σ). Setting it equal to
 * the stage's height (stage width ÷ stage ratio) gives `--rail`; `100%` is
 * the grid's own width, so it holds at every size. `--gallery-max` is the
 * whole width for a given maximum stage width.
 */
export function railLayoutVars({ stageAspect, thumbK, thumbCount }: {
  stageAspect: number;
  thumbK: number;
  thumbCount: number;
}) {
  return {
    "--stage-ratio": stageAspect,
    "--thumb-k": thumbK,
    "--thumb-gaps": `${THUMB_GAP * (thumbCount - 1)}px`,
    "--rail": "calc(((100% - var(--rail-gap)) / var(--stage-ratio) - var(--thumb-gaps)) / (var(--thumb-k) + 1 / var(--stage-ratio)))",
    "--gallery-max": "calc(var(--stage-max) * (1 + 1 / (var(--stage-ratio) * var(--thumb-k))) + var(--rail-gap) - var(--thumb-gaps) / var(--thumb-k))",
  } as CSSProperties;
}

/** Grid for the stage + rail. Children place themselves by `[grid-area:…]`:
 *  label, stage, thumbs, nav. */
export const RAIL_LAYOUT_CLASS =
  "mx-auto grid grid-cols-1 [--rail-gap:0px] [--stage-max:calc(60svh*var(--stage-ratio))] [grid-template-areas:'label'_'stage'_'thumbs'_'nav'] " +
  "w-[min(100%,max(18rem,var(--stage-max)))] " +
  "sm:grid-cols-[minmax(0,1fr)_var(--rail)] sm:gap-x-[var(--rail-gap)] sm:[--rail-gap:8px] sm:[grid-template-areas:'label_.'_'stage_thumbs'_'nav_.'] " +
  "sm:[--stage-max:calc(100svh*var(--stage-ratio))] sm:w-[min(100%,max(18rem,var(--gallery-max)))] " +
  "md:w-[min(90%,1400px,max(18rem,var(--gallery-max)))]";

/** A single stage (3D viewers) on the shared asset margins. */
const STAGE_FRAME_CLASS =
  "mx-auto " +
  "w-[min(100%,max(18rem,calc(100svh*var(--stage-ratio))))] md:w-[min(90%,1400px,max(18rem,calc(100svh*var(--stage-ratio))))]";

/** Townhouse only: a smaller centred stage, inside the shared margins. The
 *  drawing and renders under it were composed around this size (Reid, Dec 27:
 *  the full-width stage threw their spacing off). */
const COMPACT_STAGE_CLASS =
  "mx-auto grid grid-cols-1 [--rail-gap:0px] [--stage-max:calc(60svh*var(--stage-ratio))] [grid-template-areas:'label'_'stage'_'nav'] " +
  "w-[min(100%,max(18rem,var(--stage-max)))] " +
  "sm:[--rail-gap:8px] sm:grid-cols-[calc((var(--rail)+var(--rail-gap))/2)_minmax(0,1fr)_calc((var(--rail)+var(--rail-gap))/2)] sm:[grid-template-areas:'._label_.'_'._stage_.'_'._nav_.'] " +
  "sm:w-[min(100%,max(18rem,var(--gallery-max)))] " +
  "md:[--stage-max:min(1400px,calc(70svh*var(--stage-ratio)))] md:w-[min(90%,max(18rem,var(--gallery-max)))]";

export function AssetFrame({
  label,
  aspect,
  compact = false,
  accent = "var(--accent-color, var(--color-accent))",
  ariaLabel,
  controls,
  hint,
  reserveControls = false,
  children,
}: {
  label: string;
  /** Width ÷ height of the stage. */
  aspect: number;
  /** The smaller centred stage (see COMPACT_STAGE_CLASS). */
  compact?: boolean;
  accent?: string;
  ariaLabel?: string;
  /** Row under the stage. If it only appears later, set `reserveControls`
   *  so the page doesn't shift when it does. */
  controls?: ReactNode;
  /** Hold the controls row's height before `controls` is passed. */
  reserveControls?: boolean;
  /** Interaction hint; pass a string (even "") to reserve its line. */
  hint?: string;
  /** The stage — use `ASSET_STAGE_CLASS` on its outer element. */
  children: ReactNode;
}) {
  return (
    <div
      role="region"
      aria-label={ariaLabel ?? label}
      className={compact ? COMPACT_STAGE_CLASS : STAGE_FRAME_CLASS}
      style={{
        "--asset-accent": accent,
        ...(compact
          ? railLayoutVars({ stageAspect: aspect, thumbK: MIN_THUMBS / aspect, thumbCount: MIN_THUMBS })
          : ({ "--stage-ratio": aspect } as CSSProperties)),
      } as CSSProperties}
    >
      <div className="[grid-area:label]">
        <p className={ASSET_LABEL_CLASS}>{label}</p>
      </div>
      <div className="[grid-area:stage]">{children}</div>
      {/* With `reserveControls`, the row's height is held even while there
          are no controls yet, so the hint can sit right under the stage
          and the page still doesn't move when the controls arrive. */}
      <div className={`[grid-area:nav] ${reserveControls ? "min-h-16" : ""}`}>
        {controls && <div className="mt-1 flex flex-wrap items-center justify-center">{controls}</div>}
        {hint !== undefined && <p className={`${controls ? "-mt-1" : "mt-2"} ${ASSET_HINT_CLASS}`}>{hint}</p>}
      </div>
    </div>
  );
}
