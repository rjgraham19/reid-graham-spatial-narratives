import { responsiveMedia } from "@/lib/responsive-media";
import { stripThumb } from "@/lib/strip-thumbs";

/**
 * How a picture grows out of its place on the page into the close-up, and
 * settles back into it on closing (Reid, Dec 27: it must read as that same
 * picture getting bigger; quiet, nothing showy).
 *
 * A copy of the close-up's picture is laid exactly over the one on the page,
 * trimmed to the same visible shape, and moved to its frame. While it
 * travels, the one on the page is hidden, so there is only ever one.
 *
 * A picture is found on the page by its file. Mark anything that isn't a
 * single <img> or <video> with `data-closeup-origin={src}`.
 */
export const OPEN_MS = 480;
export const CLOSE_MS = 400;
const EASE = "cubic-bezier(0.35, 0.1, 0.2, 1)";

/* The picture last clicked: the same photo can be on the page twice. */
let clicked: Element | null = null;
if (typeof window !== "undefined") {
  window.addEventListener(
    "click",
    (e) => {
      const el = e.target instanceof Element ? e.target : null;
      if (el && !el.closest("[data-closeup]")) clicked = el.closest("button");
    },
    true,
  );
}

type Box = { left: number; top: number; right: number; bottom: number };

/** The part of an element that can be seen, after anything that crops it. */
function visibleBox(el: Element): Box | null {
  const r = el.getBoundingClientRect();
  const b: Box = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    if (getComputedStyle(p).overflowX === "visible") continue;
    const c = p.getBoundingClientRect();
    b.left = Math.max(b.left, c.left);
    b.top = Math.max(b.top, c.top);
    b.right = Math.min(b.right, c.right);
    b.bottom = Math.min(b.bottom, c.bottom);
  }
  return b.right - b.left > 4 && b.bottom - b.top > 4 ? b : null;
}

/** How much of a box is on screen, in square pixels. */
const onScreen = (b: Box) =>
  Math.max(0, Math.min(b.right, innerWidth) - Math.max(b.left, 0)) *
  Math.max(0, Math.min(b.bottom, innerHeight) - Math.max(b.top, 0));

/** Where a picture lives on the page, if it can be seen there now. */
export function findOrigin(src: string): Element | null {
  const files = new Set([src, (responsiveMedia(src) as { src?: string }).src, stripThumb(src).src]);
  const found = [...document.querySelectorAll("img, video, [data-closeup-origin]")].filter(
    (el) =>
      !el.closest("[data-closeup]") &&
      (el.getAttribute("data-closeup-origin") === src || files.has(el.getAttribute("src") ?? undefined)),
  );
  const seen = found
    .map((el) => {
      const b = visibleBox(el);
      return { el, area: b ? onScreen(b) : 0, mine: !!clicked && (clicked.contains(el) || el.contains(clicked)) };
    })
    .filter((f) => f.area > 1600)
    .sort((a, b) => Number(b.mine) - Number(a.mine) || b.area - a.area);
  return seen[0]?.el ?? null;
}

/** Hides the page's own copy; the returned function fades it back in. */
function lift(origin: Element) {
  const el = origin as HTMLElement;
  const { opacity, transition } = el.style;
  el.style.transition = "none";
  el.style.opacity = "0";
  return (fade: boolean) => {
    if (fade) {
      void el.offsetWidth;
      el.style.transition = "opacity 260ms ease-out";
    }
    el.style.opacity = opacity;
    window.setTimeout(() => (el.style.transition = transition), fade ? 280 : 0);
  };
}

function still(video: HTMLVideoElement) {
  const c = document.createElement("canvas");
  c.width = video.videoWidth || 16;
  c.height = video.videoHeight || 9;
  try {
    c.getContext("2d")?.drawImage(video, 0, 0, c.width, c.height);
  } catch {
    // No frame to copy yet: the shape still travels.
  }
  c.style.cssText = "display:block;width:100%;height:100%";
  return c;
}

/** Moves the picture between its place on the page and the frame. */
export function fly(root: HTMLElement, frame: HTMLElement, origin: Element, opening: boolean, done: () => void) {
  /* Where the frame rests once its slide is centred. On opening the strip
     hasn't been moved to this picture yet, so its own place is taken out. */
  const now = frame.getBoundingClientRect();
  const slide = frame.parentElement!.getBoundingClientRect();
  const stage = frame.closest(".closeup__viewport")!.getBoundingClientRect();
  const f = { left: now.left - slide.left + stage.left, top: now.top, width: now.width, height: now.height };
  const o = origin.getBoundingClientRect();
  const seen = visibleBox(origin);
  if (!seen || !f.width || !o.width || !o.height) {
    done();
    return () => {};
  }

  const copy = frame.cloneNode(true) as HTMLElement;
  copy.removeAttribute("data-closeup-frame");
  copy.removeAttribute("data-active");
  copy.className = "closeup__frame closeup__flyer";
  copy.setAttribute("aria-hidden", "true");
  const video = (opening ? origin : frame.querySelector("video")) as Element | null;
  if (video instanceof HTMLVideoElement) copy.replaceChildren(still(video));
  else {
    // Files already on screen, so the copy never starts out blank.
    const ready = origin instanceof HTMLImageElement ? [origin] : [...origin.querySelectorAll("img")];
    const mine = [...copy.querySelectorAll("img")];
    if (opening && ready.length === mine.length)
      mine.forEach((img, i) => {
        const from = ready[i];
        img.loading = "eager";
        if (!from.naturalWidth) return;
        const same = Math.abs((from.naturalWidth / from.naturalHeight) * (img.clientHeight || f.height) / (img.clientWidth || f.width) - 1) < 0.04;
        if (same || mine.length > 1) {
          img.removeAttribute("srcset");
          img.removeAttribute("sizes");
          img.src = from.currentSrc || from.src;
        } else {
          // The page shows a cropped file: hold its place until ours loads.
          const under = new Image();
          under.src = from.currentSrc || from.src;
          under.alt = "";
          under.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:contain";
          img.style.position = "relative";
          copy.prepend(under);
        }
      });
  }
  Object.assign(copy.style, { left: `${f.left}px`, top: `${f.top}px`, width: `${f.width}px`, height: `${f.height}px` });
  root.append(copy);

  // Laid over the page's copy at the size it is drawn there...
  const style = getComputedStyle(origin);
  const contain = style.objectFit === "contain";
  const s = (contain ? Math.min : Math.max)(o.width / f.width, o.height / f.height);
  const [px, py] = style.objectPosition.split(" ").map((v) => (v.endsWith("%") ? parseFloat(v) / 100 : 0.5));
  const x = o.left + (o.width - f.width * s) * px;
  const y = o.top + (o.height - f.height * s) * py;
  // ...and trimmed to the part that shows.
  const trim = [seen.top - y, x + f.width * s - seen.right, y + f.height * s - seen.bottom, seen.left - x]
    .map((v) => `${Math.max(0, v / s)}px`)
    .join(" ");
  const there = { transform: `translate(${x - f.left}px, ${y - f.top}px) scale(${s})`, clipPath: `inset(${trim})` };
  const here = { transform: "translate(0px, 0px) scale(1)", clipPath: "inset(0px 0px 0px 0px)" };

  const restore = lift(origin);
  const move = copy.animate(opening ? [there, here] : [here, there], {
    duration: opening ? OPEN_MS : CLOSE_MS,
    easing: EASE,
    fill: "both",
  });
  let ended = false;
  const end = (fade: boolean) => {
    if (ended) return;
    ended = true;
    window.clearTimeout(guard);
    restore(fade);
    done();
    if (!opening) return copy.remove();
    // Stay until the sharp file underneath is ready.
    const sharp = [...frame.querySelectorAll("img")].filter((i) => !i.complete);
    const wait = Promise.race([Promise.all(sharp.map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 1500))]);
    void wait.then(() => requestAnimationFrame(() => copy.remove()));
  };
  const guard = window.setTimeout(() => end(opening), (opening ? OPEN_MS : CLOSE_MS) + 250);
  move.onfinish = () => end(opening);
  /** Cuts it short, e.g. when the viewer moves on to another picture. */
  return () => {
    end(false);
    copy.remove();
  };
}
