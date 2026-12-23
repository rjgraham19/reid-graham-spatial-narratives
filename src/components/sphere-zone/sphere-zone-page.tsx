import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { SiteNav } from "@/components/site-nav";
import { ProjectCredits } from "@/components/project-credits";
import { ProjectIndexFooter } from "@/components/project-index-footer";
import { RevealBlock } from "@/components/animated-text";
import { ProjectGallery, type GallerySlide } from "@/components/project-gallery";
import { ASSET_LABEL_CLASS } from "@/components/asset-frame";
import { textEms, longestWordEms } from "@/lib/title-metrics";
import type { Project } from "@/lib/projects";
import { Link } from "@tanstack/react-router";
import { CloseMark, glassButton, trackSheen } from "@/components/glass-button";
import { ImageAutoSlider } from "@/components/ui/image-auto-slider";
import { formatTag } from "@/components/discipline-filter-pills";
import { sphereZoneViewerDoc } from "./viewer-doc";
import "./sphere-zone-credits.css";
import "./sphere-zone-types.css";

/**
 * THE SPHERE ZONE (LVGP) — /work/production-scenic/sphere-zone, loaded by
 * src/routes/work.production-scenic.sphere-zone.tsx.
 *
 * Built on the site's standard project intro (title, Antonio subtitle,
 * description, film-billing credits) with the saved LVGP viewer embedded
 * full-width. The viewer is the site copy in public/sphere-zone/ (Codex
 * viewer + Draco-compressed models), written into the frame as srcdoc by
 * ./viewer-doc.ts. The parent ↔ viewer bridge is the one in
 * PROJECTS/EXPERIENTIAL/LVGP/project-preview.js:
 *   parent → viewer  {type:'lvgp-visibility', visible}  on load, on scroll
 *                    in/out (15% threshold) and on tab visibility changes,
 *                    so the opening move plays when seen and the render
 *                    loop pauses off-screen;
 *   viewer → parent  {type:'lvgp-ready'}              → resend visibility;
 *   viewer → parent  {type:'lvgp-page-title', url}    → ignored now; the
 *                    lettering is the saved TITLE_IMG.
 * Every message is checked for same origin and for coming from this frame.
 *
 * Copy is the direction approved in the handoff. Collaborators are pending —
 * add them to `credits` once Reid supplies them.
 */
const PROJECT = {
  slug: "sphere-zone",
  title: "The Sphere Zone",
  subtitle: "Formula 1: Las Vegas Grand Prix",
  description:
    "The T-Zone at the Sphere is a hub for fan experiences throughout race week—with a T-Mobile Stage, viewing lounge, and premium trackside views. An immersive 3D wayfinding SmartMap allows fans to digitally navigate the Las Vegas Strip Circuit on the Official Formula 1 Las Vegas Grand Prix App.",
  /* Under the Creative Direction pair. The concept name is set in italics,
     as named works are elsewhere on the site (not in quotation marks). */
  creativeTitle: "Sleek Turns",
  creativeBlurb:
    " is inspired by the motion, mechanics, and heat refraction of high-speed racing. The machinery of the race car is spatially applied through perforated metals, illuminated and translucent structures, and dynamic light.",
  /* Same format as Lollapalooza's credits (Matt Plaia's role carried over
     from there; fabricator listed as "Fabrication", as Revel Decor is). */
  credits: [
    { role: "Experiential Designer", name: "Reid Graham", deliverables: "3D Renderings, 3D Modeling, Interactive 3D Wayfinding, Mood Boards, Technical Drawings" },
    { role: "Art Director", name: "Juli Isman" },
    { role: "Brand Design Lead", name: "Matt Plaia" },
    { role: "Graphic Designer", name: "Crystal Kim" },
    { role: "Fabrication", name: "Two Eighteen" },
  ],
} as const;

/* Images: public/design-media/sphere-zone/ (web-size copies; masters in
   PROJECTS/EXPERIENTIAL/LVGP/site-media/).
   Order is Reid's (2026-12-01). */
const MEDIA = "/design-media/sphere-zone/";

const RENDER_SLIDES: GallerySlide[] = [
  { id: "bar-helmet-wall", caption: "Bar and helmet wall", aspect: 16 / 9, src: `${MEDIA}render-01-bar-helmet-wall.jpg`, alt: "The Sphere Zone — bar and illuminated helmet wall rendering" },
  { id: "media-setup", caption: "Media setup", aspect: 16 / 9, src: `${MEDIA}render-02-media-setup.jpg`, alt: "The Sphere Zone — media setup rendering" },
  { id: "led-seating", caption: "LED seating area", aspect: 16 / 9, src: `${MEDIA}render-03-led-seating.jpg`, alt: "The Sphere Zone — LED seating area rendering" },
  { id: "second-floor-bar", caption: "Second-floor bar", aspect: 16 / 9, src: `${MEDIA}render-04-second-floor-bar.jpg`, alt: "The Sphere Zone — second-floor bar rendering" },
];

const CREATIVE_DIRECTION = [
  { src: `${MEDIA}creative-direction-01.jpg`, width: 2400, height: 1314, alt: "Creative direction mood board — magenta light, chrome, and motion" },
  { src: `${MEDIA}creative-direction-02-materiality-cropped.jpg`, width: 2400, height: 912, alt: "Creative direction — materiality board: frosted glass, perforated metal, chrome, lit panels, leather" },
];

/* Event photography (Reid, Dec 7: PRESSPHOTOS/LVGP_PORT_*).
   PAIR: the two interiors (INSIDE1, INSIDE2), side by side.
   STRIP: a smaller endless band ABOVE them (Reid, Dec 7) — the tall shots at
   one height, opening on the wide Club Magenta exterior, then the helmet-wall
   guests (cropped to a 2:3 portrait), the T-Zone wall, then the helmet close-up (Reid, Dec 7). */
const PAIR = [
  { src: `${MEDIA}photo-03-lounge.jpg`, aspect: 2048 / 1365, alt: "The viewing lounge interior" },
  { src: `${MEDIA}photo-04-bar.jpg`, aspect: 2048 / 1365, alt: "The bar and helmet wall" },
];
const STRIP = [
  { src: `${MEDIA}photo-01-exterior.jpg`, aspect: 2048 / 1365, alt: "Club Magenta at the T-Zone, exterior at night" },
  { src: `${MEDIA}photo-06-helmet-wall-guests-tall.jpg`, aspect: 910 / 1365, alt: "Guests posing at the helmet wall" },
  { src: `${MEDIA}photo-02-tzone-wall.jpg`, aspect: 1365 / 2048, alt: "Fans at the T-Mobile Zone at Sphere wall" },
  { src: `${MEDIA}photo-08-helmet-detail.jpg`, aspect: 1365 / 2048, alt: "Detail of an illuminated T-Mobile helmet" },
  { src: `${MEDIA}photo-07-helmet-wall-pair.jpg`, aspect: 1365 / 2048, alt: "Two guests at the helmet wall" },
  { src: `${MEDIA}photo-05-robot.jpg`, aspect: 1365 / 2048, alt: "A robot in front of the illuminated helmet wall" },
];
/* The pop-up steps through all of them in page order: the band, then the pair. */
const PHOTOS = [...STRIP, ...PAIR];

/* The photo pop-up — the same look as the project pages' own: fully black,
   01 / 08 counter, glass close button, accent arrows. Esc closes; the arrow
   keys step through. */
function PhotoLightbox({ index, onClose, onStep }: { index: number; onClose: () => void; onStep: (dir: 1 | -1) => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onStep(1);
      else if (e.key === "ArrowLeft") onStep(-1);
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose, onStep]);
  /* Finger swipe left/right steps through the photos, like the Renderings
     carousel (Reid, Dec 8: on phones only the arrows worked). A swipe never
     fires a click, so it can't close the viewer by accident. */
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const photo = PHOTOS[index];
  return (
    <div
      className="fixed inset-0 z-[200] bg-black flex flex-col cursor-zoom-out animate-fade-in-fast touch-none"
      onClick={onClose}
      onTouchStart={(e) => {
        const t = e.touches[0];
        touchStart.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
      }}
      onTouchEnd={(e) => {
        const start = touchStart.current;
        touchStart.current = null;
        if (!start) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - start.x;
        const dy = t.clientY - start.y;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
          e.preventDefault();
          onStep(dx < 0 ? 1 : -1);
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
    >
      <div className="flex items-center justify-between px-6 py-5">
        <span className="text-[10px] tracking-[0.3em] uppercase text-foreground/70">
          {String(index + 1).padStart(2, "0")} / {String(PHOTOS.length).padStart(2, "0")}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          onMouseMove={trackSheen}
          className={`lightbox-close ${glassButton({ touch: true, sheen: true })}`}
          aria-label="Close"
        >
          <CloseMark />
        </button>
      </div>
      <div className="flex-1 relative flex items-center justify-center px-6 md:px-16 pb-6 group/lb overflow-hidden">
        <img
          key={photo.src}
          src={photo.src}
          alt={photo.alt}
          className="max-h-full max-w-full object-contain select-none animate-fade-in-fast"
          draggable={false}
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onStep(-1);
          }}
          aria-label="Previous"
          className="nav-arrow absolute left-4 md:left-8 top-1/2 -translate-y-1/2 h-12 w-12 md:h-14 md:w-14 opacity-0 group-hover/lb:opacity-100 focus:opacity-100 [@media(hover:none)]:opacity-100"
        >
          ‹
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onStep(1);
          }}
          aria-label="Next"
          className="nav-arrow absolute right-4 md:right-8 top-1/2 -translate-y-1/2 h-12 w-12 md:h-14 md:w-14 opacity-0 group-hover/lb:opacity-100 focus:opacity-100 [@media(hover:none)]:opacity-100"
        >
          ›
        </button>
      </div>
    </div>
  );
}

/* The modeled THE SPHERE ZONE lettering, saved as an image (rendered from
   the viewer's own sphere-zone-title.json at 2x and trimmed to the letters).
   It used to arrive from the viewer once the 3D scene had loaded, so the
   page first showed the title in the site font and then swapped it, which
   read as a glitch (Reid, Dec 7). As a file it is there from the first frame.
   TITLE_WIDTH_RATIO keeps the letters at the size the viewer showed them
   (lettering width / the viewer image's full width). */
const TITLE_IMG = { src: "/design-media/sphere-zone/sphere-zone-title.png", width: 2642, height: 191 };
const TITLE_WIDTH_RATIO = 2642 / 2800;

/* T-ZONE look: the charcoal "outline" style (Codex's Dec 6 material study)
   is the page default — Reid chose it on Dec 6 2026. The viewer itself
   still defaults to pink (its own preview page keeps that), so the page
   asks for outline explicitly. Add ?zoneStyle=pink to this page's address
   to compare against the earlier pink treatment. */
const viewerDoc = () =>
  sphereZoneViewerDoc(
    new URLSearchParams(location.search).get("zoneStyle") === "pink" ? "embed=1" : "embed=1&zoneStyle=outline",
  );

/* Trial (Reid, Dec 23): the deliverables in one outlined box under his role. */
const DELIVERABLES = PROJECT.credits[0].deliverables.split(", ");

function Deliverables({ type = "a", label = "Deliverables" }: { type?: string; label?: string }) {
  const inside = type === "b";
  return (
    <div className="sz-detail" data-type={type}>
      {!inside && <p className="sz-detail-label">{label}</p>}
      <p className="sz-detail-box" role="list">
        {inside && <span className="sz-detail-inlabel">{label}</span>}
        {DELIVERABLES.map((item, i) => (
          <Fragment key={item}>
            {/* The dot is painted on this space, so it goes with the space
                when a line breaks here: no dot is left hanging. */}
            {i > 0 && <span className="sz-detail-dot"> </span>}
            <span className="sz-detail-item" role="listitem">
              {item}
            </span>
          </Fragment>
        ))}
      </p>
    </div>
  );
}

/* TEMPORARY: four treatments of the Deliverables label, one above another. */
const TYPES = [
  ["a", "Type A: grey label centred above", "Deliverables"],
  ["b", "Type B: label inside the bubble", "Deliverables"],
  ["c", "Type C: label above, left", "Deliverables"],
  ["d", "Type D: “My deliverables”", "My deliverables"],
] as const;
const MINE = { ...PROJECT, credits: PROJECT.credits.slice(0, 1) } as unknown as Project;
const OTHERS = { ...PROJECT, credits: PROJECT.credits.slice(1) } as unknown as Project;

export default function SphereZonePage({ panel = false }: { panel?: boolean }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  /* The band waits, still, until it's on screen, then runs as normal. */
  const bandRef = useRef<HTMLDivElement>(null);
  const [bandStarted, setBandStarted] = useState(false);
  useEffect(() => {
    const el = bandRef.current;
    if (!el || bandStarted) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setBandStarted(true), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [bandStarted]);
  /* Band speed matches Lollapalooza's band (Reid, Dec 8), measured in
     pixels per second: ~59 on a phone, ~93 on a tablet, ~115 on desktop.
     This band's tiles scale with the screen the same way, so one loop time
     lands within ~5% of those at every size. Lower = faster. */
  const bandSeconds = 14.8;
  /* The frame gets its src only once mounted in the browser. The page is
     lazy-loaded, so the server-rendered copy is replaced on hydration; with
     the src in the server HTML the ~300 MB of models started downloading
     twice and the first download was thrown away. */
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [photo, setPhoto] = useState<number | null>(null);
  const closePhoto = useCallback(() => setPhoto(null), []);
  const stepPhoto = useCallback(
    (dir: 1 | -1) => setPhoto((i) => (i == null ? i : (i + dir + PHOTOS.length) % PHOTOS.length)),
    [],
  );

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || !mounted) return;
    let visible = false;
    const sync = () =>
      frame.contentWindow?.postMessage(
        { type: "lvgp-visibility", visible: visible && !document.hidden },
        location.origin,
      );

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0].isIntersecting;
        sync();
      },
      { threshold: 0.15 },
    );
    io.observe(frame);

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== location.origin || event.source !== frame.contentWindow) return;
      const data = event.data as { type?: string } | null;
      if (data?.type === "lvgp-ready") sync();
      /* The viewer also posts 'lvgp-page-title' (its title render); the
         page now uses the saved TITLE_IMG instead, so that is ignored. */
    };

    frame.addEventListener("load", sync);
    window.addEventListener("message", onMessage);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      frame.removeEventListener("load", sync);
      window.removeEventListener("message", onMessage);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [mounted]);

  return (
    <div className={`relative min-h-screen bg-black text-foreground intro-font${panel ? " is-panel-frame" : ""}`} style={{ "--accent-color": "#AC00B9" } as CSSProperties}>
      {/* Inset over the homepage the panel supplies its own chrome. */}
      {!panel && <SiteNav variant="top-transparent" />}

      {/* Hero (Reid, Dec 7: LVGP_PORT_HIGHLIGHT_PURPLE; was _CROP1). Same as the standard
          project intro: edge to edge, flush to the top, aspect reserved up
          front, height capped at 75svh / 70svh. */}
      {/* Phones: starts 20px down so the header blur fades well into the
          photo's dark top (Reid, Dec 18). Inset in the panel there is no header. */}
      <figure className={`relative z-0 m-0 bg-secondary overflow-hidden${panel ? "" : " max-md:mt-[20px]"}`}>
        <img
          src={`${MEDIA}hero-purple-crop.jpg`}
          alt="The T-Mobile Stage at the Sphere during the Las Vegas Grand Prix"
          style={{ aspectRatio: String(2048 / 1155) }}
          className="block w-full h-auto object-cover max-h-[75svh] md:max-h-[70svh]"
        />
      </figure>

      {/* Intro — the standard centred project intro. */}
      <div className="relative z-10 px-6 md:px-12 lg:px-16 pt-4 lg:pt-5">
        <div className="intro-trial mx-auto text-center">
          {/* The standard tag pill above the title, as on every project page. */}
          <div className="mb-4 lg:mb-5 flex flex-wrap gap-2 justify-center animate-intro-tags motion-reduce:animate-none">
            <Link
              to="/work"
              search={{ tag: "Experiential" }}
              target={panel ? "_top" : undefined}
              onMouseMove={trackSheen}
              className={`pointer-events-auto hub-tag-pill text-[10px] lg:text-[13px] leading-none py-[0.7em] pl-[1.15em] pr-[1.01em] border-white/25 hover:border-white/40 ${glassButton({ sheen: true })}`}
              style={{ fontWeight: "var(--intro-tags-w, 200)", borderWidth: "1px" }}
            >
              {formatTag("Experiential")}
            </Link>
          </div>
          <div
            className="[container-type:inline-size]"
            style={
              {
                "--title-ems": textEms(PROJECT.title).toFixed(3),
                "--word-ems": longestWordEms(PROJECT.title).toFixed(3),
              } as CSSProperties
            }
          >
            <h1 className="intro-title intro-title-center lg:whitespace-nowrap [font-weight:var(--intro-title-w,700)] [text-box:trim-both_cap_alphabetic] uppercase leading-[0.95] lg:leading-[0.9] tracking-[-0.03em] text-balance">
              {/* The modeled lettering (see TITLE_IMG). Same size as the
                  saved preview: the viewer's whole image at min(900px, 100%),
                  scaled by the share the letters take of it. */}
              <img
                src={TITLE_IMG.src}
                width={TITLE_IMG.width}
                height={TITLE_IMG.height}
                alt={PROJECT.title}
                fetchPriority="high"
                decoding="sync"
                className="mx-auto block h-auto"
                style={{ width: `calc(min(900px, 100%) * ${TITLE_WIDTH_RATIO})` }}
              />
            </h1>
          </div>
          <p className="intro-subtitle mt-[14px] mx-auto max-w-6xl text-[17px] md:text-[21px] lg:text-[26px] text-balance [text-box:trim-both_cap_alphabetic] uppercase leading-[1.15] tracking-[0.03em] text-foreground/55 animate-intro-subtitle motion-reduce:animate-none">
            {PROJECT.subtitle}
          </p>
        </div>
      </div>

      <div className="px-6 md:px-12 lg:px-16 pt-12 md:pt-16 lg:pt-24 pb-14 md:pb-20">
        <RevealBlock className="intro-trial">
          <div className="mx-auto max-w-6xl text-center">
            <p
              className="text-base md:text-xl lg:text-2xl text-balance [text-box:trim-both_cap_alphabetic] leading-[1.45]"
              style={{ fontWeight: "var(--intro-description-w, 400)" }}
            >
              {PROJECT.description}
            </p>
          </div>
        </RevealBlock>
        <div className="sz-credits mt-12 md:mt-16 lg:mt-24">
          {TYPES.map(([type, name, label]) => (
            <div key={type} className="sz-type">
              <p className="sz-type-name">{name}</p>
              <ProjectCredits project={MINE} align="center" details={<Deliverables type={type} label={label} />} />
            </div>
          ))}
          <ProjectCredits project={OTHERS} align="center" />
        </div>
      </div>

      {/* Event photography band (Reid, Dec 8: moved up, straight after the
          credits and above the 3D viewer). The tall shots at one shared
          height, Lollapalooza-style; every photo opens in the pop-up. */}
      <section aria-label="Event photography">
        <div ref={bandRef}>
          {/* Speed: see bandSeconds. Held still until it scrolls into view,
              so it opens on the Club Magenta exterior. */}
          <ImageAutoSlider
            speedSeconds={bandSeconds}
            paused={photo != null || !bandStarted}
            images={STRIP.map((p) => p.src)}
            imageAlts={STRIP.map((p) => p.alt)}
            imageAspects={STRIP.map((p) => p.aspect)}
            imageClassName="[--ias-h:48vw] sm:[--ias-h:14rem] md:[--ias-h:15rem] lg:[--ias-h:min(40svh,22rem)]"
            onImageClick={setPhoto}
          />
        </div>
      </section>

      {/* The saved viewer, full-bleed, at the preview's heights. */}
      <section aria-label="Explore The Sphere Zone in 3D" className="pt-10 md:pt-14">
        <iframe
          ref={frameRef}
          srcDoc={mounted ? viewerDoc() : undefined}
          title="Interactive 3D model of The Sphere Zone"
          loading="eager"
          allow="fullscreen"
          /* Shorter than the saved preview's 82svh (Reid, Dec 1: too much
             black around the model, too long to scroll past). The viewer
             frames the model to the frame's height and pulls back on narrow
             frames, so a shorter frame trims the empty bands above and below
             — and on phones makes the model itself larger. */
          className="block w-full border-0 bg-black h-[46svh] min-h-[320px] max-h-[420px] md:min-h-0 md:max-h-none md:h-[clamp(360px,46svh,520px)]"
        />
      </section>

      {/* The two interiors side by side (same grid as Creative Direction),
          under the 3D viewer. Both open in the photo pop-up. */}
      <section aria-label="Event photography, interiors" className="pt-10 md:pt-14">
        <div className="px-6 md:px-12 lg:px-16 grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
          {PAIR.map((p, i) => (
            <button
              key={p.src}
              type="button"
              onClick={() => setPhoto(STRIP.length + i)}
              aria-label={`Open image: ${p.alt}`}
              className="group block overflow-hidden bg-secondary cursor-zoom-in"
            >
              <img
                src={p.src}
                alt={p.alt}
                loading="lazy"
                style={{ aspectRatio: String(p.aspect) }}
                className="block w-full h-auto transition-transform duration-700 ease-cinematic group-hover:scale-[1.02]"
              />
            </button>
          ))}
        </div>
      </section>

      {/* Renderings — the same carousel and "Renderings" label as
          Lollapalooza's (ProjectGallery: 16:9 stage, thumbnail rail,
          ‹ pagination › row), in the page purple (Reid, Dec 14). Sits right
          under the event photos (Reid, Dec 7: 3D viewer, then photos, then renders). */}
      <figure className="px-6 md:px-12 lg:px-16 pt-10 md:pt-14">
        <ProjectGallery
          label="Renderings"
          slides={RENDER_SLIDES}
          accent="#AC00B9"
          stageAspect={16 / 9}
          fit="cover"
          itemNoun="rendering"
        />
      </figure>

      {/* Creative direction — two mood boards side by side (stacked on
          phones), the standard label and half-width pair layout of the
          project galleries. */}
      <section className="px-6 md:px-12 lg:px-16 pt-10 md:pt-14 pb-16 md:pb-24">
        <div className="asset-group">
          <p className={ASSET_LABEL_CLASS}>Creative Direction</p>
          {/* Reid, Dec 7: the materiality board is a shorter crop, and the Sleek
              Turns blurb sits in the space its top used to fill, just above it,
              with both columns ending together. Dec 8: side by side from 960px
              (stacked below). Between 960 and 1280 the text is too long for the
              space beside an equal-width board, so the board column is wider
              (2.2fr to 1140, then 1.4fr) and the board fills the row, trimming
              at most ~6% off its sides when the text runs long. From 1280, equal halves. */}
          <div className="grid grid-cols-1 min-[960px]:grid-cols-[2.2fr_1fr] min-[1140px]:grid-cols-[1.4fr_1fr] xl:grid-cols-2 gap-3 md:gap-4">
            {CREATIVE_DIRECTION.map((img, i) =>
              i === 0 ? (
                <figure key={img.src} className="overflow-hidden bg-secondary">
                  <img
                    src={img.src}
                    width={img.width}
                    height={img.height}
                    alt={img.alt}
                    loading="lazy"
                    decoding="async"
                    className="block w-full h-auto min-[960px]:h-full min-[960px]:object-cover"
                  />
                </figure>
              ) : (
                <div key={img.src} className="flex flex-col gap-3 md:gap-4 min-[960px]:[container-type:inline-size]">
                  {/* Supporting blurb — the site's .body-statement role. */}
                  <RevealBlock>
                    <p className="body-statement mt-3 md:mt-4 min-[960px]:mt-0! min-[960px]:[text-box:trim-start_cap_alphabetic] font-display text-pretty">
                      <em>{PROJECT.creativeTitle}</em>
                      {PROJECT.creativeBlurb}
                    </p>
                  </RevealBlock>
                  {/* Side by side (xl+), the strip fills whatever height the mood board
                      leaves under the text, so both columns end together; it may
                      trim a little off the top and bottom of the panels (never
                      below 70% of its own height). Stacked below xl. */}
                  <figure className="relative overflow-hidden bg-secondary min-[960px]:flex-1 min-[960px]:min-h-[calc(100cqw*0.266)]">
                    <img
                      src={img.src}
                      width={img.width}
                      height={img.height}
                      alt={img.alt}
                      loading="lazy"
                      decoding="async"
                      className="block w-full h-auto min-[960px]:absolute min-[960px]:inset-0 min-[960px]:h-full min-[960px]:object-cover"
                    />
                  </figure>
                </div>
              ),
            )}
          </div>
        </div>
      </section>

      {/* Every other project at the foot of the page, as on every project
          page (Reid, Dec 8). In the panel the links open the project there. */}
      <ProjectIndexFooter panel={panel} />
      {photo != null && <PhotoLightbox index={photo} onClose={closePhoto} onStep={stepPhoto} />}
    </div>
  );
}
