import { useCallback, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { ASSET_GROUP_CLASS, ASSET_LABEL_CLASS } from "@/components/asset-frame";
import { Closeup, type CloseupItem } from "@/components/closeup";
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
 * Below md — the four sheets as two side-by-side pairs (PHONE_ROWS); tap
 * any one for the closer look.
 *
 * Enlarging — clicking the featured sheet (or tapping any sheet on a
 * phone) opens it in a full-screen view styled like the site's lightbox.
 * Deliberately limited (Reid: the sheets carry people's names): no zoom,
 * no pinch, and the close-up's own size cap — a closer look, not a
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
const CLOSEUP_ITEMS = DRAWINGS.map((d) => ({ src: d.src, label: d.label, aspect: d.w / d.h }));
/** Phone layout: drawing indexes per row (1/3 + 2/3, then 3/3 + ground plan). */
const PHONE_ROWS = [
  [1, 2],
  [3, 0],
];

/* A sheet's height is (row width − gaps) × weight ÷ Σ(ratio × weight), so
   the tallest row any selection produces is this factor × (width − gaps). */
const ROW_HEIGHT_FACTOR = Math.max(
  ...RATIOS.map((_, s) => GROW / RATIOS.reduce((sum, r, j) => sum + r * (j === s ? GROW : SHRINK), 0)),
);

export function PeopleDrawingStrip({ accent, hero }: { accent?: string; hero?: CloseupItem }) {
  const [active, setActive] = useState(0);
  /** md+ row only: nothing is featured until a sheet is clicked. */
  const [selected, setSelected] = useState<number | null>(null);
  /** The close-up on screen: the four drawings, then the hero. */
  const [view, setView] = useState<number | null>(null);
  const rowButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const close = useCallback(() => setView(null), []);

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
              onClick={() => (i === selected ? setView(i) : select(i))}
            >
              <img src={sheet.src} alt="" width={sheet.w} height={sheet.h} loading="lazy" decoding="async" draggable={false} />
            </button>
          ))}
        </div>
        {/* Below md: the four sheets as two side-by-side pairs, each pair
            sharing one height — 1/3 + 2/3 first, then 3/3 + the ground plan,
            so the set reads as a set rather than one oversized plan (Reid,
            Dec 18). Tap any sheet for the closer look. */}
        <div className="pat-phone">
          {PHONE_ROWS.map((row) => (
            <div
              key={row.join("-")}
              className="pat-phone-row"
              style={{ "--pat-phone-columns": row.map((i) => `${RATIOS[i]}fr`).join(" ") } as CSSProperties}
            >
              {row.map((i) => (
                <button
                  key={DRAWINGS[i].src}
                  type="button"
                  className="pat-phone-sheet"
                  aria-label={`${DRAWINGS[i].label} — enlarge`}
                  onClick={() => {
                    setActive(i);
                    setView(i);
                  }}
                >
                  <img src={DRAWINGS[i].src} alt="" width={DRAWINGS[i].w} height={DRAWINGS[i].h} loading="lazy" decoding="async" draggable={false} />
                </button>
              ))}
            </div>
          ))}
        </div>

      </div>

      {view != null &&
        createPortal(
          /* The site's close-up, minus its zoom. Portalled to <body> because
             the drawings' container query wrapper would otherwise trap a fixed
             overlay inside it. */
          <Closeup title="People Are Things" items={hero ? [...CLOSEUP_ITEMS, hero] : CLOSEUP_ITEMS} index={view} onIndex={setView} onClose={close} accent={accent} zoomable={false} />,
          document.body,
        )}
    </section>
  );
}
