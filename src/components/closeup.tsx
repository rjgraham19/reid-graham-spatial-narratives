import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BackChevron, glassButton, trackSheen } from "@/components/glass-button";
import { CarouselNav } from "@/components/carousel-nav";
import { LightboxVideo } from "@/components/lightbox-video";
import { useModalFocus } from "@/hooks/use-modal-focus";
import { mediaDims } from "@/lib/media-dims";

/**
 * The image close-up, on every project page (Reid, Dec 27). It reads as a
 * carousel opened inside the project, not as a separate black screen:
 *  - the project page stays behind it, blurred out, under a glow in the
 *    project's own colour;
 *  - the site header stays in place above it;
 *  - "Back to project" sits on the picture's own top-left corner;
 *  - arrows and dots sit underneath, never over the picture. No 01 / 03 count;
 *  - only "Back to project" or the space around the picture closes it. The
 *    picture itself never does;
 *  - swipe on a phone or trackpad, or drag with a mouse, to move along.
 *
 * Every picture stands on the same line, so the arrows never move while
 * stepping through; only the back button travels, to stay on its picture.
 * A project's hero photo doesn't open from the page; it comes last here.
 * Sizes and colours: `.closeup` in styles.css.
 */
export type CloseupItem = {
  src: string;
  label: string;
  type?: "image" | "video";
  /** Width ÷ height. Looked up, or read from the file, when not given. */
  aspect?: number;
  /** Anything that isn't a single picture (e.g. three photos side by side). */
  render?: () => ReactNode;
};

const EASE = [0.32, 0.72, 0, 1] as const;
const MAX_ZOOM = 5;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function Closeup({
  items,
  index,
  onIndex,
  onClose,
  accent,
  zoomable = true,
}: {
  items: CloseupItem[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
  accent?: string;
  /** Two-finger pinch zoom on touch screens, inside the picture's frame. */
  zoomable?: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const count = items.length;

  const [learned, setLearned] = useState<Record<string, number>>({});
  const learn = (src: string, w: number, h: number) => {
    if (w && h) setLearned((cur) => (cur[src] ? cur : { ...cur, [src]: w / h }));
  };
  const aspectOf = (item: CloseupItem) => {
    if (item.aspect) return item.aspect;
    const { width, height } = mediaDims(item.src);
    return width && height ? width / height : learned[item.src];
  };
  const item = items[index];
  const aspect = aspectOf(item) ?? 1.5;
  // The tallest picture sets the height, so the controls hold still.
  const tallest = Math.min(...items.map((it) => aspectOf(it) ?? 1.5));

  /* Which way the pictures slide. */
  const [shown, setShown] = useState({ index, direction: 1 });
  if (shown.index !== index) setShown({ index, direction: index > shown.index ? 1 : -1 });
  const slide = reducedMotion ? 0 : shown.direction * 32;

  /* Pinch zoom stays inside the picture's frame. */
  const [zoom, setZoom] = useState({ scale: 1, x: 50, y: 50 });
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  useEffect(() => setZoom({ scale: 1, x: 50, y: 50 }), [index]);

  const step = useCallback((d: number) => onIndex((index + d + count) % count), [index, count, onIndex]);

  useModalFocus(true, "[data-closeup]");
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.target instanceof Element && e.target.closest("[role='slider']")) return;
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, step]);

  /* The page behind holds exactly where it was. */
  useEffect(() => {
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = overflow;
    };
  }, []);

  /* Swipe, drag and pinch. Attached by hand: React's own wheel and touch
     listeners can't stop the browser's default. */
  const stepRef = useRef(step);
  stepRef.current = count > 1 ? step : () => {};
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const frame = () => el.querySelector("[data-closeup-frame]")?.getBoundingClientRect();
    const free = (t: EventTarget | null) => !(t instanceof Element && t.closest("button, [role='slider']"));

    /* The picture leans with the finger or cursor, then settles or moves on. */
    const lean = (dx: number | null) => {
      el.toggleAttribute("data-dragging", dx != null);
      el.style.setProperty("--drag", `${(dx ?? 0) * 0.45}px`);
    };
    const settle = (dx: number, dy: number) => {
      lean(null);
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) stepRef.current(dx < 0 ? 1 : -1);
    };

    /* Mouse drag. Letting go also fires a click, wherever the cursor ended
       up, so that one click is swallowed: a drag must never close the view. */
    let drag: { x: number; y: number } | null = null;
    let dragged = false;
    const onPointerDown = (e: PointerEvent) => {
      dragged = false;
      drag = e.pointerType !== "touch" && e.button === 0 && free(e.target) ? { x: e.clientX, y: e.clientY } : null;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!drag || e.pointerType === "touch") return;
      const dx = e.clientX - drag.x;
      if (Math.hypot(dx, e.clientY - drag.y) > 6) dragged = true;
      if (dragged) lean(dx);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!drag || e.pointerType === "touch") return;
      const { x, y } = drag;
      drag = null;
      if (dragged) settle(e.clientX - x, e.clientY - y);
    };
    const onPointerCancel = () => {
      if (drag) lean(null);
      drag = null;
    };
    const onClick = (e: MouseEvent) => {
      if (!dragged) return;
      dragged = false;
      e.stopPropagation();
      e.preventDefault();
    };

    /* Trackpad: a sideways two-finger swipe moves one picture, and its
       trailing momentum doesn't move a second. */
    let travel = 0;
    let spent = false;
    let quiet = 0;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      window.clearTimeout(quiet);
      quiet = window.setTimeout(() => {
        travel = 0;
        spent = false;
      }, 160);
      if (spent || e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      travel += e.deltaX;
      if (Math.abs(travel) > 50) {
        spent = true;
        stepRef.current(travel > 0 ? 1 : -1);
      }
    };

    /* Touch. */
    let pinch: { dist: number; scale: number } | null = null;
    let start: { x: number; y: number; ox: number; oy: number } | null = null;
    const span = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches;
      start = null;
      lean(null);
      if (t.length === 2 && zoomable) {
        pinch = { dist: span(t), scale: zoomRef.current.scale };
        const b = frame();
        if (b && zoomRef.current.scale === 1) {
          const x = clamp((((t[0].clientX + t[1].clientX) / 2 - b.left) / b.width) * 100, 0, 100);
          const y = clamp((((t[0].clientY + t[1].clientY) / 2 - b.top) / b.height) * 100, 0, 100);
          setZoom((z) => ({ ...z, x, y }));
        }
      } else if (t.length === 1 && !pinch && !(e.target instanceof Element && e.target.closest("[role='slider']"))) {
        // May start on a button: a real tap barely moves, a swipe does.
        start = { x: t[0].clientX, y: t[0].clientY, ox: zoomRef.current.x, oy: zoomRef.current.y };
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
      const t = e.touches;
      if (t.length === 2 && pinch) {
        const scale = clamp((pinch.scale * span(t)) / pinch.dist, 1, MAX_ZOOM);
        setZoom((z) => ({ ...z, scale }));
        return;
      }
      if (t.length !== 1 || !start) return;
      const dx = t[0].clientX - start.x;
      const dy = t[0].clientY - start.y;
      if (zoomRef.current.scale === 1) {
        if (Math.abs(dx) > Math.abs(dy)) lean(dx);
        return;
      }
      // Zoomed in: one finger moves around the picture.
      const b = frame();
      if (!b) return;
      const k = 100 / (zoomRef.current.scale - 1);
      const x = clamp(start.ox - (dx / b.width) * k, 0, 100);
      const y = clamp(start.oy - (dy / b.height) * k, 0, 100);
      setZoom((z) => ({ ...z, x, y }));
    };
    const onTouchEnd = (e: TouchEvent) => {
      const from = start;
      start = null;
      if (e.touches.length === 0) pinch = null;
      if (!from || zoomRef.current.scale > 1) return;
      const dx = e.changedTouches[0].clientX - from.x;
      const dy = e.changedTouches[0].clientY - from.y;
      if (Math.hypot(dx, dy) > 10 && e.cancelable) e.preventDefault(); // not a tap
      settle(dx, dy);
    };
    const onTouchCancel = () => {
      start = null;
      pinch = null;
      lean(null);
    };

    el.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    el.addEventListener("click", onClick, true);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd, { passive: false });
    el.addEventListener("touchcancel", onTouchCancel);
    return () => {
      window.clearTimeout(quiet);
      el.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      el.removeEventListener("click", onClick, true);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchCancel);
    };
  }, [zoomable]);

  const zoomStyle: CSSProperties = {
    transform: `scale(${zoom.scale})`,
    transformOrigin: `${zoom.x}% ${zoom.y}%`,
  };

  return (
    <div
      ref={root}
      data-closeup
      data-lenis-prevent
      data-many={count > 1 ? "" : undefined}
      role="dialog"
      aria-modal="true"
      aria-label={`${item.label}, close-up`}
      className="closeup intro-font animate-fade-in-fast"
      style={
        {
          ...(accent ? { "--accent-color": accent } : {}),
          "--gallery-accent": "var(--accent-color, var(--color-accent))",
          "--tallest": tallest,
          "--aspect": aspect,
        } as CSSProperties
      }
      onClick={onClose}
      onContextMenu={zoomable ? undefined : (e) => e.preventDefault()}
    >
      <div className="closeup__stage">
        <div className="closeup__back">
          <button
            type="button"
            className={glassButton({ sheen: true, className: "text-button text-button--sized gap-2.5" })}
            onMouseMove={trackSheen}
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
          >
            <BackChevron />
            Back to Project
          </button>
        </div>
        <AnimatePresence initial={false}>
          <motion.div
            key={index}
            className="closeup__slide"
            style={{ "--aspect": aspect } as CSSProperties}
            initial={{ opacity: 0, x: slide }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -slide }}
            transition={{ duration: 0.28, ease: EASE }}
          >
            <div data-closeup-frame className="closeup__frame" onClick={(e) => e.stopPropagation()}>
              {item.type === "video" ? (
                <LightboxVideo src={item.src} zoom={zoom.scale} onSize={(w, h) => learn(item.src, w, h)} />
              ) : item.render ? (
                <div className="closeup__zoom" style={zoomStyle}>
                  {item.render()}
                </div>
              ) : (
                <img
                  src={item.src}
                  alt={item.label}
                  draggable={false}
                  onLoad={(e) => learn(item.src, e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)}
                  className="closeup__zoom h-full w-full select-none object-contain"
                  style={zoomStyle}
                />
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      {count > 1 && (
        <div className="closeup__nav" onClick={(e) => e.stopPropagation()}>
          <CarouselNav labels={items.map((it) => it.label)} active={index} onGo={onIndex} itemNoun="image" loop />
        </div>
      )}
    </div>
  );
}
