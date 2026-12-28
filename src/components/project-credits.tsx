import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Project } from "@/lib/projects";

/**
 * Project credits — film-billing style, graduated from the Interaction Lab
 * (CREDITS-B5, "Indented groups", 2026-10-07).
 *
 *                      MY ROLE
 *   ─────────────────────────────────────────────
 *       PRODUCTION DESIGNER + SCENIC PAINTER
 *
 *                 DELIVERABLES ⌃      (open at first)
 *          ┌──────────────────────────┐
 *          │ RENDERINGS · 3D MODEL    │
 *          └──────────────────────────┘
 *
 *                   COLLABORATORS ⌃    (open at first)
 *   ─────────────────────────────────────────────
 *              ROSE    THESIS DIRECTOR
 *              ALBAYAT
 *
 * Always stacked, MY ROLE first, whatever the order in the project data.
 *
 * Each credit is a ROLE in condensed white caps (Antonio) with the person's
 * name stacked small and grey beside it — except Reid's own, which is just
 * the role (his name is redundant on his site). Reid's role leads (30px Semibold);
 * collaborators' roles sit a step down (26px Medium), the size of the
 * headings and the intro subtitle. On phones each name sits on one line above its
 * role.
 *
 * ALIGNMENT RULE (Reid, Dec 2026, every screen size): each heading is
 * centred over its own rule, the rule spans the credits' full width, and the credits are
 * centred beneath it; a name is exactly 7.5px from its role's text.
 *
 * Proportion lock: a two-line name stack is exactly the height of its
 * role's capitals, so their tops and bottoms line up (see `.pc-in` in
 * styles.css — the name size is derived from the role size).
 *
 * Entrance (on scroll into view, once): both labels fade up, both rules
 * draw left → right together and land at the same moment, then the credits
 * fade up group by group, at the project's reveal pace. Static under
 * prefers-reduced-motion.
 */

/** Splits a name into two balanced lines ("ROSE / ALBAYAT"). */
function stackLines(text: string): [string, string?] {
  const w = text.split(" ");
  if (w.length < 2) return [text];
  let best = 1;
  let bestMax = Infinity;
  for (let i = 1; i < w.length; i++) {
    const m = Math.max(w.slice(0, i).join(" ").length, w.slice(i).join(" ").length);
    if (m < bestMax) [best, bestMax] = [i, m];
  }
  return [w.slice(0, best).join(" "), w.slice(best).join(" ")];
}

/** Lets a list of people wrap only between them, never inside a name. */
const keepNamesWhole = (line: string) => line.replace(/([^,]) /g, "$1\u00a0");

function Name({ text }: { text: string }) {
  const [a, b] = stackLines(text).map((l) => l && keepNamesWhole(l));
  return (
    <span className="pc-label">
      {a}
      {b && (
        <>
          {/* Hidden on phones, where the name runs on one line. */}
          <br />
          {" "}
          {b}
        </>
      )}
    </span>
  );
}

/** What Reid made, under his role: open at first, but closable. */
function Deliverables({ items }: { items: string[] }) {
  return (
    <div className="pc-deliv">
      <CreditsFold label="Deliverables" labelClassName="pc-deliv-label">
        <div className="pc-deliv-box">
          <p className="pc-deliv-list" role="list">
            {items.map((item, i) => (
              <Fragment key={item}>
                {/* The dot is painted on this space, so it goes with the space
                    when a line breaks here: no dot is left hanging. */}
                {i > 0 && <span className="pc-deliv-dot"> </span>}
                <span className="pc-deliv-item" role="listitem">
                  {item}
                </span>
              </Fragment>
            ))}
          </p>
        </div>
      </CreditsFold>
    </div>
  );
}

/** A credits heading (over its line, if it has one) that opens and closes what is under it. Starts open. */
function CreditsFold({
  label,
  labelClassName,
  lineClassName,
  children,
}: {
  label: string;
  labelClassName: string;
  lineClassName?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(true);
  const id = useId();
  return (
    <>
      <button
        type="button"
        className={`${labelClassName} pc-toggle`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        {label}
        <svg className="pc-arrow" viewBox="0 0 14 14" aria-hidden>
          <path d="M1.5 4.25 7 9.75l5.5-5.5" />
        </svg>
      </button>
      {lineClassName && <span className={lineClassName} aria-hidden />}
      <div id={id} className="pc-fold" data-open={open || undefined}>
        <div className="pc-fold-clip">{children}</div>
      </div>
    </>
  );
}

export function ProjectCredits({
  project,
  align,
}: {
  project: Project;
  align: "center" | "split";
}) {
  const credits = (project.credits ?? []).filter((c) => !c.hidden);
  const mine = credits.find((c) => c.name === "Reid Graham");
  const others = credits.filter((c) => c.name !== "Reid Graham");
  const solo = others.length === 1; // one collaborator: a shorter line

  const rootRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  /** On screen from the start, not scrolled to: comes in quicker. */
  const [arrival, setArrival] = useState(false);
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (el.getBoundingClientRect().top < window.innerHeight) setArrival(true);
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      // Fires once the block's top edge is 12% up from the bottom of the
      // screen — independent of the block's height, so it behaves the same
      // on a short landscape phone as on a tall monitor.
      { threshold: 0, rootMargin: "0px 0px -12% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Shrink-wrap each role to its longest rendered line. A role that wraps
  // keeps a full-width box, leaving a gap between the name and the
  // (centred) text and throwing off the pair's centring — Staging
  // Aesthetics' long role showed it. Re-run when the column width changes
  // or the webfont arrives.
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const fit = () => {
      const vals = [...el.querySelectorAll<HTMLElement>(".pc-val")];
      vals.forEach((v) => (v.style.width = ""));
      for (const v of vals) {
        const range = document.createRange();
        range.selectNodeContents(v);
        const lines = [...range.getClientRects()];
        if (lines.length < 2) continue; // one line: the box already fits
        v.style.width = `${Math.ceil(Math.max(...lines.map((r) => r.width))) + 1}px`;
      }
      // The deliverables box hugs the list's widest row.
      const deliv = el.querySelector<HTMLElement>(".pc-deliv");
      if (deliv) {
        deliv.style.removeProperty("--text-w");
        const rects = [...deliv.querySelectorAll(".pc-deliv-item")].flatMap((item) => {
          const range = document.createRange();
          range.selectNodeContents(item);
          return [...range.getClientRects()];
        });
        const width = Math.max(...rects.map((r) => r.right)) - Math.min(...rects.map((r) => r.left));
        // 3px: the list's own left padding, plus rounding.
        deliv.style.setProperty("--text-w", `${Math.ceil(width) + 3}px`);
      }
    };
    fit();
    document.fonts?.ready.then(fit);
    let width = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      fit();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [project.slug]);

  if (!mine && others.length === 0) return null;
  const beat = (i: number) => ({ "--d": `${i * 0.28}s` }) as CSSProperties;

  const people = (
    <div className="pc-flow">
      {others.map((c) => (
        <span key={c.role + c.name} className="pc-pair" data-tier="2">
          <Name text={c.name} />
          <span className="pc-val">{c.role}</span>
        </span>
      ))}
    </div>
  );

  return (
    <div
      ref={rootRef}
      className="pc"
      data-align={align}
      data-pace={project.revealPace ?? "quick"}
      data-in={inView || undefined}
      data-arrival={arrival || undefined}
    >
      <div className="pc-in">
        <div className="pc-s">
          {mine && (
            <div className="pc-group" data-mine style={beat(0)}>
              <p className="pc-cat">My role</p>
              <span className="pc-rule" aria-hidden />
              <div className="pc-flow">
                {/* Just the role — the name is redundant on Reid's own site. */}
                <span className="pc-pair">
                  <span className="pc-val" data-mine>
                    {mine.role}
                  </span>
                </span>
                {mine.deliverables && <Deliverables items={mine.deliverables.split(", ")} />}
              </div>
            </div>
          )}
          {others.length > 0 && (
            <div className="pc-group" data-solo={solo || undefined} style={beat(mine ? 1 : 0)}>
              <CreditsFold label="Collaborators" labelClassName="pc-cat" lineClassName="pc-rule">
                {people}
              </CreditsFold>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
