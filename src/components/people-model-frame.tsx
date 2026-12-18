import { useEffect, useRef, useState } from "react";
import { ASSET_GROUP_CLASS } from "@/components/asset-frame";

/**
 * People Are Things — the three-part model study (Part 1 → 2 → 3, a
 * 24-second crossfading loop with seekable progress bar), from the Codex
 * draft. Kept as an isolated iframe for now, as the handoff recommends: its
 * stylesheet carries body/button rules that mustn't reach the site, and the
 * viewer already pauses itself when hidden or scrolled away.
 *
 * Files: public/people-are-things-model/ (index.html, portfolio-viewer.css,
 * progress-viewer.js, stage-1..3.webp — lossless copies of the Blender
 * renders in animation/interactive/settled-r3). `?embedded` drops the
 * viewer's margins; it then posts its own height ("pat-model-height"), which
 * sizes the frame to the model plus the controls row beneath it. Until the
 * first message arrives the frame holds that same shape.
 *
 * Sized like the site's other 3D stages: the asset footprint, but never
 * taller than 70% of the screen (centred when that caps it).
 */
export function PeopleModelFrame() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState<number | null>(null);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      const data = e.data as { type?: string; height?: number } | null;
      if (data?.type === "pat-model-height" && typeof data.height === "number" && data.height > 0) {
        setHeight(data.height);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    /* Top padding trimmed (Reid, Dec 18): the renders already open on a
       wide band of black above the model, so the usual gap after the
       credits read as one oversized void. */
    <section className="px-6 md:px-12 lg:px-16 -mt-2 pb-8 md:-mt-14 md:pb-10" aria-label="Model study">
      <div className={ASSET_GROUP_CLASS}>
        <div
          className="relative mx-auto w-full md:w-[min(100%,140svh)]"
          style={height != null ? { height } : undefined}
        >
          {/* Until the viewer reports its height: hold the 2:1 model plus
              its 58px controls row (12px gap + 46px row, portfolio-viewer.css). */}
          {height == null && (
            <>
              <div className="aspect-[2/1]" />
              <div className="h-[58px]" />
            </>
          )}
          <iframe
            ref={frame}
            title="Three arrangements of People Are Things"
            src="/people-are-things-model/index.html?embedded&v=4"
            loading="lazy"
            className="absolute inset-0 block h-full w-full border-0 bg-black"
          />
        </div>
      </div>
    </section>
  );
}
