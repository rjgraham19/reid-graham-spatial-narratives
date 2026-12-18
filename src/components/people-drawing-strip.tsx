import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { ASSET_GROUP_CLASS, ASSET_LABEL_CLASS } from "@/components/asset-frame";
import { CloseMark, glassButton, trackSheen } from "@/components/glass-button";
import { useModalFocus } from "@/hooks/use-modal-focus";
import "./people-drawing-strip.css";

/**
 * People Are Things — the four technical drawings, from the Codex draft
 * (project-draft/drawings.js), reworked Dec 18 2026 per Reid.
 *
 * md and up — one proportional row. Each sheet's column weight is its
 * width ÷ height, so at equal weights every sheet is the same height. The
 * row starts with nothing selected: all four the same height, sitting right
 * under the label (Reid, Dec 18). Selecting one raises its weight to GROW
 * and drops the others to SHRINK, and every sheet glides (margin-top) onto
 * the selected sheet's centre line. The row grows once, smoothly,
 * on the first selection to the tallest any selection can make it; after
 * that, switching sheets never moves the rest of the page.
 *
 * Below md — one large sheet in a fixed frame with the four as a tap row
 * beneath; swipe the large sheet to step through.
 *
 * Enlarging — clicking the featured sheet (or tapping the large sheet on a
 * phone) opens it in a full-screen view styled like the site's lightbox.
 * Deliberately limited (Reid: the sheets carry people's names): no zoom,
 * no pinch, and the sheet is capped at ENLARGED_MAX — a closer look, not a
 * full-resolution one.
 *
 * Arrow keys / Home / End move the selection. The files are full
 * screenshots with their original margins — never cropped.
 */
const DRAWINGS = [
  { src: "/design-media/people-are-things/drawing-1.webp", w: 1174, h: 1393, label: "Ground plan and audience layout" },
  { src: "/design-media/people-are-things/drawing-2.webp", w: 987, h: 1531, label: "Technical drawing sheet 1 of 3" },
  { src: "/design-media/people-are-things/drawing-3.webp", w: 985, h: 1533, label: "Technical drawing sheet 2 of 3" },
  { src: "/design-media/people-are-things/drawing-4.webp", w: 1482, h: 958, label: "Frame construction details, sheet 3 of 3" },
];
const N = DRAWINGS.length;
const GAP = 6; // px between sheets
const GROW = 1.35;
const SHRINK = 0.85;
const RATIOS = DRAWINGS.map((d) => d.w / d.h);
/** Largest the enlarged sheet may be drawn, px. */
const ENLARGED_MAX = { w: 1100, h: 900 };

/* A sheet's height is (row width − gaps) × weight ÷ Σ(ratio × weight), so
   the tallest row any selection produces is this factor × (width − gaps). */
const ROW_HEIGHT_FACTOR = Math.max(
  ...RATIOS.map((_, s) => GROW / RATIOS.reduce((sum, r, j) => sum + r * (j === s ? GROW : SHRINK), 0)),
);

/** Horizontal swipe → -1 / +1, a tap → 0, anything else → null. */
function gesture(start: { x: number; y: number } | null, e: PointerEvent) {
  if (!start) return null;
  const dx = e.clientX - start.x;
  const dy = e.clientY - start.y;
  if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return 0;
  if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 1 : -1;
  return null;
}

export function PeopleDrawingStrip() {
  const [active, setActive] = useState(0);
  /** md+ row only: nothing is featured until a sheet is clicked. */
  const [selected, setSelected] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const rowButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const thumbButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const stageSwipe = useRef<{ x: number; y: number } | null>(null);
  const viewSwipe = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false); // a swipe in the enlarged view must not also close it

  // Which way the enlarged view slides when stepping, as in the site lightbox.
  const [direction, setDirection] = useState(1);
  const stepBy = useCallback((d: number) => {
    setDirection(d);
    setActive((a) => (a + d + N) % N);
  }, []);
  const close = useCallback(() => setOpen(false), []);

  useModalFocus(open, '[data-pat-enlarged][role="dialog"]');
  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") stepBy(1);
      if (e.key === "ArrowLeft") stepBy(-1);
    };
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = overflow;
    };
  }, [open, close, stepBy]);

  const weights = RATIOS.map((_, i) => (selected === null ? 1 : i === selected ? GROW : SHRINK));
  const columns = RATIOS.map((r, i) => `${r * weights[i]}fr`).join(" ");
  /* Each sheet's top offset, as a fraction of (row width − gaps): half the
     difference between the reserved row height and its own height, so all
     sheets share one centre line; 0 (top-aligned) before any selection. */
  const weightSum = RATIOS.reduce((sum, r, i) => sum + r * weights[i], 0);
  const offsets = weights.map((w) => (selected === null ? 0 : (ROW_HEIGHT_FACTOR - w / weightSum) / 2));
  const select = (i: number) => {
    setSelected(i);
    setActive(i);
  };

  const keyNav = (list: (HTMLButtonElement | null)[], onPick: (i: number) => void = setActive) => (e: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const next =
      e.key === "Home" ? 0 : e.key === "End" ? N - 1 : (active + (e.key === "ArrowRight" ? 1 : -1) + N) % N;
    onPick(next);
    list[next]?.focus();
  };

  const d = DRAWINGS[active];
  const enlargedWidth = `min(100%, ${ENLARGED_MAX.w}px, ${ENLARGED_MAX.h * (d.w / d.h)}px, calc((100dvh - 120px) * ${d.w / d.h}))`;

  return (
    <section className="px-6 md:px-12 lg:px-16 pt-8 md:pt-14 pb-8 md:pb-10" aria-label="Technical drawings">
      <div className={`${ASSET_GROUP_CLASS} pat-drawings`}>
        <h2 className={ASSET_LABEL_CLASS}>Technical Drafting</h2>

        {/* md and up: proportional row */}
        <div
          className="pat-row"
          data-selected={selected === null ? "none" : "one"}
          style={{ "--pat-columns": columns, "--pat-row-factor": ROW_HEIGHT_FACTOR, "--pat-gaps": `${GAP * (N - 1)}px` } as CSSProperties}
          onKeyDown={keyNav(rowButtons.current, select)}
        >
          {DRAWINGS.map((sheet, i) => (
            <button
              key={sheet.src}
              ref={(el) => {
                rowButtons.current[i] = el;
              }}
              type="button"
              className="pat-sheet"
              style={{ "--pat-mt": offsets[i] } as CSSProperties}
              aria-label={i === selected ? `${sheet.label} — enlarge` : sheet.label}
              aria-pressed={i === selected}
              onClick={() => (i === selected ? setOpen(true) : select(i))}
            >
              <img src={sheet.src} alt="" width={sheet.w} height={sheet.h} loading="lazy" decoding="async" draggable={false} />
            </button>
          ))}
        </div>

        {/* Below md: one large sheet + tap row */}
        <div className="pat-phone">
          <button
            type="button"
            className="pat-stage"
            aria-label={`${d.label} — enlarge`}
            onClick={(e) => {
              // Pointer taps open from onPointerUp (so a swipe never opens);
              // this handles the keyboard.
              if (e.detail === 0) setOpen(true);
            }}
            onPointerDown={(e) => (stageSwipe.current = { x: e.clientX, y: e.clientY })}
            onPointerUp={(e) => {
              const g = gesture(stageSwipe.current, e);
              stageSwipe.current = null;
              if (g === 0) setOpen(true);
              else if (g) stepBy(g);
            }}
            onPointerCancel={() => (stageSwipe.current = null)}
          >
            {DRAWINGS.map((sheet, i) => (
              <img
                key={sheet.src}
                src={sheet.src}
                alt=""
                width={sheet.w}
                height={sheet.h}
                loading="lazy"
                decoding="async"
                draggable={false}
                className={i === active ? "is-active" : undefined}
              />
            ))}
          </button>
          <div
            className="pat-thumbs"
            role="group"
            aria-label="Choose a drawing"
            style={{ "--pat-thumb-columns": RATIOS.map((r) => `${r}fr`).join(" ") } as CSSProperties}
            onKeyDown={keyNav(thumbButtons.current)}
          >
            {DRAWINGS.map((sheet, i) => (
              <button
                key={sheet.src}
                ref={(el) => {
                  thumbButtons.current[i] = el;
                }}
                type="button"
                className="pat-thumb"
                aria-label={sheet.label}
                aria-pressed={i === active}
                onClick={() => setActive(i)}
              >
                <img src={sheet.src} alt="" width={sheet.w} height={sheet.h} loading="lazy" decoding="async" draggable={false} />
              </button>
            ))}
          </div>
        </div>

      </div>

      {open &&
        createPortal(
          /* Same look as the site lightbox (opaque black, counter, glass
             close button, side arrows), minus its zoom. Portalled to <body>
             because the drawings' container query wrapper would otherwise
             trap a fixed overlay inside it; `.intro-font` keeps the site
             type outside the page root. */
          <div
            data-pat-enlarged
            role="dialog"
            aria-modal="true"
            aria-label={`${d.label}, enlarged`}
            className="intro-font pat-enlarged fixed inset-0 z-[200] flex flex-col bg-black cursor-zoom-out animate-fade-in-fast"
            onClick={() => {
              if (swiped.current) swiped.current = false;
              else close();
            }}
            onPointerDown={(e) => (viewSwipe.current = { x: e.clientX, y: e.clientY })}
            onPointerUp={(e) => {
              const g = gesture(viewSwipe.current, e);
              viewSwipe.current = null;
              if (g) {
                swiped.current = true;
                stepBy(g);
              }
            }}
            onPointerCancel={() => (viewSwipe.current = null)}
            onContextMenu={(e) => e.preventDefault()}
          >
            <div className="flex items-center justify-between px-6 py-5">
              <span className="text-[10px] tracking-[0.3em] uppercase text-foreground/70">
                {String(active + 1).padStart(2, "0")} / {String(N).padStart(2, "0")}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  close();
                }}
                onMouseMove={trackSheen}
                className={`lightbox-close ${glassButton({ touch: true, sheen: true })}`}
                aria-label="Close"
              >
                <CloseMark />
              </button>
            </div>
            <div className="group/lb relative flex flex-1 items-center justify-center overflow-hidden px-6 pb-6 md:px-16">
              {/* Same cross-fade + slide as the site lightbox. */}
              <AnimatePresence mode="wait" initial={false}>
                <motion.img
                  key={d.src}
                  src={d.src}
                  alt={d.label}
                  width={d.w}
                  height={d.h}
                  draggable={false}
                  initial={{ opacity: 0, x: direction * 32 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -direction * 32 }}
                  transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
                  className="block h-auto select-none"
                  style={{ width: enlargedWidth }}
                />
              </AnimatePresence>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  stepBy(-1);
                }}
                aria-label="Previous drawing"
                className="nav-arrow absolute left-4 top-1/2 h-12 w-12 -translate-y-1/2 opacity-0 focus:opacity-100 group-hover/lb:opacity-100 md:left-8 md:h-14 md:w-14 [@media(hover:none)]:opacity-100"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  stepBy(1);
                }}
                aria-label="Next drawing"
                className="nav-arrow absolute right-4 top-1/2 h-12 w-12 -translate-y-1/2 opacity-0 focus:opacity-100 group-hover/lb:opacity-100 md:right-8 md:h-14 md:w-14 [@media(hover:none)]:opacity-100"
              >
                ›
              </button>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
