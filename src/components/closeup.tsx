import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { useReducedMotion } from "motion/react";
import { BackChevron } from "@/components/glass-button";
import { Chevron } from "@/components/carousel-nav";
import { LightboxVideo } from "@/components/lightbox-video";
import { useModalFocus } from "@/hooks/use-modal-focus";
import { CLOSE_MS, findOrigin, fly } from "@/lib/closeup-flight";
import { mediaDims } from "@/lib/media-dims";
import { responsiveMedia } from "@/lib/responsive-media";

/**
 * The image close-up, on every project page (Reid, Dec 27). A closer look
 * inside the project, not somewhere else:
 *  - a modest black card over the page, which stays recognisable around it.
 *    Black, untinted: the drawings and cut-outs were made for it;
 *  - the card's header says whose picture this is, and holds the way back;
 *  - the picture grows out of its place on the page and settles back into it
 *    (lib/closeup-flight.ts);
 *  - one picture at a time. The rest are small thumbnails underneath: there
 *    if wanted, never competing with the page's own composition;
 *  - the card is one size throughout, so nothing you press ever moves;
 *  - "Back to Project" or anywhere outside the card closes it. The card
 *    itself never does;
 *  - swipe on a phone or trackpad, or drag with a mouse.
 * A project's hero photo doesn't open from the page; it usually comes last.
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
  /** Picture for the thumbnail when `src` isn't one; several are stacked. */
  thumb?: string | string[];
  /** Thumbnail shows the whole picture on white instead of filling. */
  thumbWhole?: boolean;
};

const MAX_ZOOM = 5;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function Closeup({
  title,
  items,
  index,
  onIndex,
  onClose: closed,
  accent,
  zoomable = true,
}: {
  /** The project's name, shown in the card. */
  title: string;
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
  // The tallest picture sets the height, so the controls hold still.
  const tallest = Math.min(...items.map((it) => aspectOf(it) ?? 1.5));

  /* The strip. Embla owns dragging, momentum and snapping. */
  const zoomed = useRef(false);
  const [startIndex] = useState(index); // fixed: a changing option would restart the strip
  const [viewport, api] = useEmblaCarousel({
    loop: true, // switches itself off when a set is too short to wrap
    align: "center",
    startIndex,
    duration: 26,
    watchDrag: (_api, event) =>
      !zoomed.current &&
      !("touches" in event && event.touches.length > 1) &&
      !(event.target instanceof Element && event.target.closest("[role='slider'], .closeup__thumbs")),
  });
  const latest = useRef({ index, onIndex });
  latest.current = { index, onIndex };
  useEffect(() => {
    if (!api) return;
    const select = () => {
      const i = api.selectedScrollSnap();
      if (i !== latest.current.index) latest.current.onIndex(i);
    };
    api.on("select", select);
    return () => {
      api.off("select", select);
    };
  }, [api]);

  const go = useCallback((i: number) => api?.scrollTo(i, !!reducedMotion), [api, reducedMotion]);
  const step = useCallback(
    (d: number) => {
      if (!api || count < 2) return;
      const i = api.selectedScrollSnap() + d;
      if (i < 0 || i >= count) {
        // Round the end: onwards if the strip wraps, otherwise back across it.
        if (api.canScrollNext() && api.canScrollPrev()) return d > 0 ? api.scrollNext(!!reducedMotion) : api.scrollPrev(!!reducedMotion);
        return go((i + count) % count);
      }
      go(i);
    },
    [api, count, go, reducedMotion],
  );

  /* Out of the page on opening, back into it on closing. A picture that
     isn't on screen (after moving through the set) just fades away. */
  const [flying, setFlying] = useState(true);
  const [closing, setClosing] = useState(false);
  const leaving = useRef(false);
  const land = useRef<(() => void) | null>(null);
  const [startAt, setStartAt] = useState(0);
  const activeFrame = () => root.current?.querySelector<HTMLElement>("[data-closeup-frame][data-active]");
  useLayoutEffect(() => {
    const frame = activeFrame();
    const origin = reducedMotion ? null : findOrigin(items[startIndex].src);
    if (!root.current || !frame || !origin) return setFlying(false);
    setFlying(true);
    if (origin instanceof HTMLVideoElement) setStartAt(origin.currentTime);
    land.current = fly(root.current, frame, origin, true, () => setFlying(false));
    return () => land.current?.();
    // Once, as it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (index !== startIndex) land.current?.();
  }, [index, startIndex]);
  const onClose = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    land.current?.();
    if (reducedMotion) return closed();
    const frame = activeFrame();
    const origin = findOrigin(items[index].src);
    setClosing(true);
    if (root.current && frame && origin) {
      setFlying(true);
      land.current = fly(root.current, frame, origin, false, closed);
    } else window.setTimeout(closed, CLOSE_MS - 60);
  }, [closed, index, items, reducedMotion]);

  /* A short, slow drag counts too. Left alone, the strip only moves on once
     it is dragged past halfway, which on a wide picture is a long way. */
  useEffect(() => {
    if (!api) return;
    let from = 0;
    let x0 = 0;
    let x = 0;
    const track = (e: PointerEvent) => {
      x = e.clientX;
    };
    const press = (e: PointerEvent) => {
      x0 = x = e.clientX;
    };
    const down = () => {
      from = api.selectedScrollSnap();
    };
    const up = () => {
      const dx = x - x0;
      if (Math.abs(dx) > 45 && api.selectedScrollSnap() === from) step(dx < 0 ? 1 : -1);
    };
    window.addEventListener("pointerdown", press, true);
    window.addEventListener("pointermove", track, true);
    api.on("pointerDown", down).on("pointerUp", up);
    return () => {
      window.removeEventListener("pointerdown", press, true);
      window.removeEventListener("pointermove", track, true);
      api.off("pointerDown", down).off("pointerUp", up);
    };
  }, [api, step]);

  /* Keep the current thumbnail in view, scrolling its own row only. */
  const thumbs = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = thumbs.current;
    const el = row?.children[index] as HTMLElement | undefined;
    if (!row || !el) return;
    row.scrollTo({
      left: el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }, [index, reducedMotion]);

  /* Pictures load as they come near, and stay loaded. */
  const [near, setNear] = useState<Set<number>>(() => new Set());
  useEffect(() => {
    setNear((cur) => new Set([...cur, index, (index + 1) % count, (index - 1 + count) % count]));
  }, [index, count]);

  /* Pinch zoom stays inside the picture's frame. */
  const [zoom, setZoom] = useState({ scale: 1, x: 50, y: 50 });
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  zoomed.current = zoom.scale > 1;
  useEffect(() => setZoom({ scale: 1, x: 50, y: 50 }), [index]);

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

  /* Trackpad swipes, pinch zoom, and one guard. Attached by hand: React's own
     wheel and touch listeners can't stop the browser's default. */
  const stepRef = useRef(step);
  stepRef.current = step;
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const frame = () => el.querySelector("[data-closeup-frame][data-active]")?.getBoundingClientRect();

    /* Letting go of a drag also fires a click, wherever the pointer ended up,
       so that one click is swallowed: a drag must never close the view. */
    let down: { x: number; y: number } | null = null;
    const onPointerDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY };
    };
    const onClick = (e: MouseEvent) => {
      const moved = down && e.detail > 0 && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8;
      down = null;
      if (!moved) return;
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
      }, 240);
      if (spent || e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      travel += e.deltaX;
      if (Math.abs(travel) > 50) {
        spent = true;
        stepRef.current(travel > 0 ? 1 : -1);
      }
    };

    let pinch: { dist: number; scale: number } | null = null;
    let pan: { x: number; y: number; ox: number; oy: number } | null = null;
    const span = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches;
      pan = null;
      if (t.length === 2 && zoomable) {
        pinch = { dist: span(t), scale: zoomRef.current.scale };
        const b = frame();
        if (b && zoomRef.current.scale === 1) {
          const x = clamp((((t[0].clientX + t[1].clientX) / 2 - b.left) / b.width) * 100, 0, 100);
          const y = clamp((((t[0].clientY + t[1].clientY) / 2 - b.top) / b.height) * 100, 0, 100);
          setZoom((z) => ({ ...z, x, y }));
        }
      } else if (t.length === 1 && zoomRef.current.scale > 1) {
        pan = { x: t[0].clientX, y: t[0].clientY, ox: zoomRef.current.x, oy: zoomRef.current.y };
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.target instanceof Element && e.target.closest(".closeup__thumbs")) return; // scrolls sideways
      if (e.cancelable) e.preventDefault();
      const t = e.touches;
      if (t.length === 2 && pinch) {
        const scale = clamp((pinch.scale * span(t)) / pinch.dist, 1, MAX_ZOOM);
        setZoom((z) => ({ ...z, scale }));
        return;
      }
      // Zoomed in: one finger moves around the picture.
      const b = frame();
      if (t.length !== 1 || !pan || !b || zoomRef.current.scale === 1) return;
      const k = 100 / (zoomRef.current.scale - 1);
      const x = clamp(pan.ox - ((t[0].clientX - pan.x) / b.width) * k, 0, 100);
      const y = clamp(pan.oy - ((t[0].clientY - pan.y) / b.height) * k, 0, 100);
      setZoom((z) => ({ ...z, x, y }));
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) pinch = null;
      pan = null;
    };

    el.addEventListener("pointerdown", onPointerDown, true);
    el.addEventListener("click", onClick, true);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    el.addEventListener("touchcancel", onTouchEnd);
    return () => {
      window.clearTimeout(quiet);
      el.removeEventListener("pointerdown", onPointerDown, true);
      el.removeEventListener("click", onClick, true);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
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
      role="dialog"
      aria-modal="true"
      aria-label={`${item.label}, close-up`}
      className="closeup intro-font"
      data-flying={flying ? "" : undefined}
      data-closing={closing ? "" : undefined}
      style={
        {
          ...(accent ? { "--accent-color": accent } : {}),
          "--tallest": tallest,
        } as CSSProperties
      }
      onClick={onClose}
      onContextMenu={zoomable ? undefined : (e) => e.preventDefault()}
    >
      <div className="closeup__card" onClick={(e) => e.stopPropagation()}>
        <div className="closeup__head">
          <button type="button" className="closeup__back" onClick={onClose}>
            <BackChevron />
            Back to Project
          </button>
          <p className="closeup__title intro-subtitle">{title}</p>
        </div>
        <div ref={viewport} className="closeup__viewport">
          <div className="closeup__strip">
            {items.map((it, i) => {
              const active = i === index;
              return (
                <div key={i} className="closeup__slide" data-active={active ? "" : undefined} aria-hidden={!active}>
                  <div
                    data-closeup-frame
                    data-active={active ? "" : undefined}
                    className="closeup__frame"
                    style={{ "--aspect": aspectOf(it) ?? 1.5 } as CSSProperties}
                  >
                    {!near.has(i) && !active ? null : it.type === "video" ? (
                      active && <LightboxVideo src={it.src} startAt={i === startIndex ? startAt : 0} zoom={zoom.scale} onSize={(w, h) => learn(it.src, w, h)} />
                    ) : it.render ? (
                      <div className="closeup__zoom" style={active ? zoomStyle : undefined}>
                        {it.render()}
                      </div>
                    ) : (
                      <img
                        src={it.src}
                        {...responsiveMedia(it.src, "(min-width: 768px) 860px, 200vw")}
                        alt={it.label}
                        draggable={false}
                        decoding="async"
                        onLoad={(e) => learn(it.src, e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)}
                        className="closeup__zoom h-full w-full select-none object-contain"
                        style={active ? zoomStyle : undefined}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        {count > 1 && (
          <div className="closeup__nav">
            <button type="button" className="closeup__arrow" aria-label="Previous image" onClick={() => step(-1)}>
              <Chevron direction="left" />
            </button>
            <div ref={thumbs} className="closeup__thumbs" data-lenis-prevent>
              {items.map((it, i) => (
                <button
                  key={i}
                  type="button"
                  className="closeup__thumb"
                  aria-label={`Show ${it.label}`}
                  aria-current={i === index ? "true" : undefined}
                  onClick={() => go(i)}
                >
                  {it.type === "video" ? (
                    <video src={`${it.src}#t=0.1`} muted playsInline preload="metadata" tabIndex={-1} />
                  ) : (
                    [it.thumb ?? it.src].flat().map((src) => (
                      <img key={src} src={src} {...responsiveMedia(src, "90px")} alt="" draggable={false} decoding="async" data-whole={it.thumbWhole ? "" : undefined} />
                    ))
                  )}
                </button>
              ))}
            </div>
            <button type="button" className="closeup__arrow" aria-label="Next image" onClick={() => step(1)}>
              <Chevron direction="right" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
