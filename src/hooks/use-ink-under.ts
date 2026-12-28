import { useEffect, useState, type RefObject } from "react";

/** Brightness (0–1, relative luminance) of what a page shows at a point, or
 *  null when it can't be read. Looks down through the stack: photos and
 *  videos are sampled, plain areas use their background colour. */
function brightnessAt(doc: Document, x: number, y: number, brush: CanvasRenderingContext2D): number | null {
  const view = doc.defaultView;
  if (!view) return null;
  const linear = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  const luminance = (r: number, g: number, b: number) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  for (const el of doc.elementsFromPoint(x, y)) {
    const tag = el.tagName;
    if (tag === "IFRAME") return 0; // the embedded 3D viewers are black
    if (tag === "IMG" || tag === "VIDEO") {
      const media = el as HTMLImageElement & HTMLVideoElement;
      const w = media.naturalWidth || media.videoWidth;
      const h = media.naturalHeight || media.videoHeight;
      if (!w || !h) continue;
      const box = el.getBoundingClientRect();
      const { objectFit: fit, objectPosition } = view.getComputedStyle(el);
      const [ox, oy] = objectPosition.split(" ").map((v) => (v.endsWith("%") ? parseFloat(v) / 100 : 0.5));
      const sx = box.width / w, sy = box.height / h;
      const scale = fit === "cover" ? Math.max(sx, sy) : fit === "contain" ? Math.min(sx, sy) : 0;
      const kx = scale || sx, ky = scale || sy;
      const px = (x - box.left - (box.width - w * kx) * ox) / kx;
      const py = (y - box.top - (box.height - h * ky) * oy) / ky;
      const half = 12; // a 24px patch, about the size of the mark
      brush.clearRect(0, 0, 4, 4);
      try {
        brush.drawImage(media, px - half / kx, py - half / ky, (2 * half) / kx, (2 * half) / ky, 0, 0, 4, 4);
        const d = brush.getImageData(0, 0, 4, 4).data;
        let sum = 0, alpha = 0;
        for (let i = 0; i < d.length; i += 4) {
          sum += luminance(d[i], d[i + 1], d[i + 2]);
          alpha += d[i + 3];
        }
        if (alpha / 16 > 128) return sum / 16;
      } catch {
        /* not readable: look further down */
      }
      continue;
    }
    // Shapes in an inline SVG (Tab's black-to-white graphic) paint with fill.
    const css = view.getComputedStyle(el);
    const shape = el instanceof (view as Window & typeof globalThis).SVGGeometryElement;
    const c = (shape ? css.fill : css.backgroundColor).match(/^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?/);
    if (c && Number(c[4] ?? 1) > 0.5) return luminance(+c[1], +c[2], +c[3]);
  }
  return null;
}

/**
 * Whether a control floating over a same-origin frame sits on something light,
 * so it can switch between white and black ink and needs no shade behind it.
 * Follows the page as it scrolls, loads and moves. White is preferred: the ink
 * turns black only over something clearly light, and the two thresholds keep
 * it from flickering on a mid-tone.
 */
export function useInkUnder(control: RefObject<HTMLElement | null>, frame: RefObject<HTMLIFrameElement | null>) {
  const [onLight, setOnLight] = useState(false);
  useEffect(() => {
    const brush = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!brush) return;
    brush.canvas.width = brush.canvas.height = 4;
    const read = () => {
      if (document.hidden) return;
      const mark = control.current?.getBoundingClientRect();
      const box = frame.current?.getBoundingClientRect();
      let doc: Document | null = null;
      try {
        doc = frame.current?.contentDocument ?? null;
      } catch {
        /* frame not reachable */
      }
      if (!mark || !box || !doc) return;
      const b = brightnessAt(doc, mark.left + mark.width / 2 - box.left, mark.top + mark.height / 2 - box.top, brush);
      if (b !== null) setOnLight((was) => (was ? b > 0.24 : b > 0.32));
    };
    read();
    const timer = window.setInterval(read, 160);
    return () => window.clearInterval(timer);
  }, [control, frame]);
  return onLight;
}
