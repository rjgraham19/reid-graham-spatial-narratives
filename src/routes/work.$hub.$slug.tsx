import { NavChevron } from "@/components/nav-chevron";
import { useModalFocus } from '@/hooks/use-modal-focus';
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useFitText } from "@/hooks/use-fit-text";
import { textEms, longestWordEms } from "@/lib/title-metrics";
import { AnimatePresence, motion } from "motion/react";
import { SiteNav } from "@/components/site-nav";
import { RecordPlayerViewer } from "@/components/record-player-viewer";
import { AnimatedHeading, RevealBlock, RevealPaceProvider } from "@/components/animated-text";
import { useScrollImageFade } from "@/hooks/use-scroll-image-fade";
import { BackChevron, CloseMark, glassButton, trackSheen } from "@/components/glass-button";
import { formatTag } from "@/components/discipline-filter-pills";
import { LightboxVideo } from "@/components/lightbox-video";
import { SwipeGallery } from "@/components/swipe-gallery";
import { ImageAutoSlider } from "@/components/ui/image-auto-slider";
import { FramerCarousel } from "@/components/ui/framer-carousel";
import { ExchangeViewer } from "@/components/exchange-viewer";
import { LollaViewer } from "@/components/lolla-viewer";
import { DrawingCarousel } from "@/components/drawing-carousel";
import { LollaRenderCarousel } from "@/components/lolla-render-carousel";
import { ASSET_GROUP_CLASS, ASSET_LABEL_CLASS } from "@/components/asset-frame";
import { TrueWestGroundplan } from "@/components/true-west-groundplan";
import { TownhouseViewer } from "@/components/townhouse-viewer";
import { PeopleModelFrame } from "@/components/people-model-frame";
import { PeopleDrawingStrip } from "@/components/people-drawing-strip";
import { PeopleProductionPair } from "@/components/people-production-pair";
import { ProjectCredits } from "@/components/project-credits";
import { ProjectIndexFooter } from "@/components/project-index-footer";
import { stripThumb } from "@/lib/strip-thumbs";
import { displayCopy } from "@/lib/display-copies";
import { mediaDims } from "@/lib/media-dims";

import { SubjectImage } from '@/components/subject-image';
import tabAnimation from "@/assets/rg/tab-animation.svg";
import { InlineAnimatedSvg } from "@/components/inline-animated-svg";
import { InViewVideo } from "@/components/in-view-video";
import { HoverScrubVideo } from "@/components/hover-scrub-video";
import {
  HUBS,
  PROJECTS,
  projectBySlug,
  type MediaItem,
  type Credit,
  type Mood,
  type PhilosophyCard,
  type Project,
  type ProjectTag,
} from "@/lib/projects";
import {
  applyOverrides,
  applyMediaAdditions,
  applyMediaOrder,
  designModeStyleTag,
  mergeOverridesFiles,
  mergeMediaAdditions,
  mergeMediaOrder,
} from "@/lib/apply-overrides";
import designOverrides from "@/lib/design-overrides.json";
import designMediaAdditions from "@/lib/design-media-additions.json";
import designMediaOrder from "@/lib/design-media-order.json";
import type { DesignOverridesFile } from "@/lib/design-overrides.types";
import type { MediaAdditionsFile, MediaOrderFile } from "@/lib/media-additions.types";
import { designId } from "@/lib/design-ids";
import { italicizeTitles } from "@/lib/work-titles";
import { useLiveOverrides } from "@/lib/use-live-overrides";
import { DesignFrameBridge } from "@/design-mode/frame-bridge";

// Exchange Facility: the description reads as two paragraphs but only one
// of them belongs up top — the second sits below the model, directly
// before the static renderings, so it doesn't pile onto the page's opening
// before the model has a chance to show. Splitting on the sentence that
// starts the second half rather than duplicating both halves as separate
// strings keeps `project.description` the single source of truth.
function splitAt(text: string, marker: string): [string, string] {
  const i = text.indexOf(marker);
  if (i === -1) return [text, ""];
  return [text.slice(0, i).trim(), text.slice(i).trim()];
}

/**
 * Show the caption under an enlarged image in the lightbox.
 *
 * Off for now — the per-image caption copy still needs a pass and the site is
 * going public before there's time for it. The caption markup below is left
 * intact (and Design Mode still targets it), so flipping this back to `true`
 * brings the captions back with no other change.
 */
const SHOW_LIGHTBOX_CAPTIONS = false as boolean;

/**
 * The photo carousel at the foot of the Lollapalooza page.
 *
 * Off — the scrolling photo band up near the title now shows the same event
 * photos, so this repeated them. The section markup is left intact; flip to
 * `true` to bring the bottom carousel back.
 */
const SHOW_LOLLAPALOOZA_PHOTO_CAROUSEL = false as boolean;

export const Route = createFileRoute("/work/$hub/$slug")({
  /* panel=1 is set only when this page is rendered inset over the feed, which
     only happens on a wide screen. It suppresses the site nav: the wordmark
     and top-level links belong to the page showing behind the panel, and
     repeating them there reads as the site nested inside itself. Absent — a
     direct visit, and every visit on a phone — nothing changes. */
  validateSearch: (search: Record<string, unknown>): { panel?: boolean } =>
    search.panel === "1" || search.panel === true ? { panel: true } : {},
  loader: ({ params }) => {
    const project = projectBySlug(params.slug);
    if (!project || project.hub !== params.hub) throw notFound();
    return { project };
  },
  head: ({ params }) => {
    const p = projectBySlug(params.slug);
    if (!p) return { meta: [{ title: "Project — Reid Graham" }] };
    return {
      meta: [
        { title: `${p.title} — Reid Graham` },
        { name: "description", content: p.description.slice(0, 160) },
        { property: "og:title", content: `${p.title} — Reid Graham` },
        { property: "og:description", content: p.description.slice(0, 160) },
        { property: "og:image", content: p.cover },
        { name: "twitter:image", content: p.cover },
      ],
      // Antonio sets the intro subtitle (above the fold) and the credits;
      // its @font-face is `display: block`, so start the fetch right away.
      links: [
        {
          rel: "preload",
          as: "font",
          type: "font/woff2",
          href: "/fonts/antonio-variable.woff2",
          crossOrigin: "anonymous",
        },
      ],
    };
  },
  component: ProjectPage,
  notFoundComponent: () => (
    <div className="min-h-screen flex items-center justify-center px-6 text-center">
      <div>
        <p className="text-foreground/60">This project isn't part of the portfolio.</p>
        <Link to="/" className="mt-6 inline-block pill">← Back to home</Link>
      </div>
    </div>
  ),
});

// Palette + entrance tone per mood.
const MOOD_STYLES: Record<Mood, { wrap: string; enter: string }> = {
  noir: { wrap: "bg-black text-foreground", enter: "animate-fade-from-black" },
  warm: { wrap: "bg-black text-foreground", enter: "animate-reveal" },
  desert: { wrap: "bg-black text-foreground", enter: "animate-reveal" },
  cinema: { wrap: "bg-black text-foreground", enter: "animate-reveal" },
  pop: { wrap: "bg-black text-foreground", enter: "animate-pop-in" },
  concrete: { wrap: "bg-black text-foreground", enter: "animate-reveal" },
  aqua: { wrap: "bg-black text-foreground", enter: "animate-reveal" },
  theatrical: { wrap: "bg-black text-foreground", enter: "animate-fade-from-black" },
};


function CreditRow({ slug, credit }: { slug: string; credit: Credit }) {
  return (
    <li
      className="text-sm"
      data-design-id={designId.projectCredit(slug, credit.role)}
      data-design-kind="text"
    >
      <span className="text-foreground/50">{credit.role}</span>
      <br />
      <span className="text-foreground">{credit.name}</span>
    </li>
  );
}

/**
 * Inline "MY ROLE: ..." / "COLLABORATORS: role: name" pair — a compact
 * alternative to CreditRow's stacked label/name block, used on the three
 * pages (Reshuffling, Townhouse, Staging Aesthetics) whose credits sit in a
 * single info block with the description rather than a bulleted list beside
 * the hero. Label and value stay on one line with natural wrapping — no
 * dividers between multiple collaborators, just a plain space.
 */
function RoleAndCollaborators({ project }: { project: Project }) {
  const credits = (project.credits ?? []).filter((c) => !c.hidden);
  const myRole = credits.find((c) => c.name === "Reid Graham");
  const collaborators = credits.filter((c) => c.name !== "Reid Graham");
  if (!myRole && collaborators.length === 0) return null;
  // "Collaborator" doesn't fit an academic advisor — on pages where every
  // remaining credit is some flavor of advisor, drop the label and just
  // list the role(s) plainly instead.
  const allAdvisors = collaborators.length > 0 && collaborators.every((c) => /advisor/i.test(c.role));
  return (
    <div className="mt-8 md:mt-10 space-y-1 uppercase tracking-[0.15em] text-left">
      {myRole && (
        <p
          data-design-id={designId.projectCredit(project.slug, myRole.role)}
          data-design-kind="text"
          className="text-[0.65rem] md:text-lg"
        >
          <span className="text-foreground/50">MY ROLE: </span>
          <span className="text-foreground">{myRole.role}</span>
        </p>
      )}
      {collaborators.length > 0 && (
        <p className="text-[0.6rem] md:text-base max-w-2xl">
          {!allAdvisors && <span className="text-foreground/50">COLLABORATORS: </span>}
          {collaborators.map((c, i) => (
            <span
              key={c.role}
              data-design-id={designId.projectCredit(project.slug, c.role)}
              data-design-kind="text"
              className="text-foreground/50"
            >
              {i > 0 && " "}
              {c.role}: {c.name}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

/* ── Standard project intro (trial, localhost mockups only) ──
   One fixed order for every project's opening info:
   tags → title → subtitle → description → my role → collaborators.

   Two arrangements of the same content:
   - "center": the hero photo runs full-bleed across the top and the
     intro sits below it in one centered column (Garden of Earthly
     Delights, You Can't Take It With You).
   - "split": for tall portrait heroes (Reshuffling the Deck; later
     Townhouse / Staging Aesthetics). The photo holds the left of the
     screen, bleeding off the left and top edges, and the intro sits
     beside it, its lines centered on each other, with the credits
     underneath, centered on the page. Positions: `.split-hero` in
     styles.css. Below `md` it
     collapses to the same stacked, centered layout as "center".

   Keeps the site's type rules: all-caps title, caps subtitle and credits,
   the standard glass tag pills. Typeface is General Sans (self-hosted, see
   styles.css), applied page-wide by the server-rendered `.intro-font` class,
   which also sets the per-element weight variables. The `.intro-trial` wrapper cancels any old visual-editor
   nudges on these elements (see styles.css) — they were tuned for the
   previous layout. */
/* Every project page on the main site uses the standard intro. The
   Visualizations hub is left out — it isn't linked from the site yet. */
/** Phones: how far down each header photo starts (px). The header blur is
 *  58px deep, so 58 = a clean flat edge with the three lines centred in the
 *  header (21px above and below them), no fade; less
 *  lets the blur's soft bottom fade further into the photo (Reid picked each,
 *  Dec 18 — overlap suits photos with a dark top, a flat edge suits those
 *  with a strong colour at the top; 0 = the name and lines sit on the photo's
 *  own sky, as on Field House and Townhouse). Unlisted pages use 44. */
const PHONE_HERO_TOP: Record<string, number> = {
  lollapalooza: 58,
  "you-cant-take-it-with-you": 20,
  "the-exchange-facility": 58,
  "staging-aesthetics": 44,
  "reshuffling-the-deck": 20,
  "true-west": 58,
  "rags-to-riches": 58,
  "people-are-things": 44,
  "the-diary-of-anne-frank": 44,
  "field-house": 0,
  townhouse: 0,
  "tab-renaissance": 58,
};

const INTRO_PROJECTS: [hub: string, slug: string, label: string][] = [
  ["production-scenic", "lollapalooza", "Lollapalooza"],
  ["production-scenic", "you-cant-take-it-with-you", "You Can't Take It With You!"],
  ["architecture", "the-exchange-facility", "Exchange Facility"],
  ["architecture", "staging-aesthetics", "Staging Aesthetics"],
  ["production-scenic", "reshuffling-the-deck", "Reshuffling the Deck"],
  ["production-scenic", "true-west", "True West"],
  ["production-scenic", "rags-to-riches", "Rags to Riches"],
  ["production-scenic", "people-are-things", "People Are Things"],
  ["production-scenic", "the-diary-of-anne-frank", "Anne Frank"],
  ["architecture", "field-house", "Field House"],
  ["architecture", "townhouse", "Townhouse"],
  ["production-scenic", "tab-renaissance", "Garden of Earthly Delights"],
];
const INTRO_TRIAL_SLUGS = new Set(INTRO_PROJECTS.map(([, slug]) => slug));

/* Exchange Facility's top image: the Wavescapes render (a Design-Mode-added
   gallery image, see design-media-additions.json). */
const EXCHANGE_HERO_SRC = "/design-media/the-exchange-facility/EXCHANGE_WAVESCAPE_EDITEDRENDER.png";

/* Gallery images shown but not clickable into the lightbox. Staging
   Aesthetics' closing image is a composite of several sub-images; it stays
   non-clickable until it's split into separate assets. */
const NOT_ISOLATABLE_MEDIA = new Set(["media-mt3ipvcu-itx0k"]);

/* Gallery images swapped for tighter crops (2026-10) whose spacing on the
   page was tuned around the old file's empty bands. These margins give
   back exactly the trimmed space — as a share of the image's width, so it
   holds at every screen size — so the artwork stays where it was.
   - Staging's closing composite: 210px of 2240 trimmed off the top (9.375%)
     and 150 off the bottom (6.7%); its old Design-Mode -137px pull from md
     up is folded in here. */
const CROP_SPACING: Record<string, string> = {
  "media-mt3ipvcu-itx0k": "mt-[9.375%] md:mt-[calc(9.375%-137px)] mb-[6.7%]",
};

/* Half-width images shown as a matched pair: one shared shape so they line
   up top and bottom side by side (cropping a sliver off whichever edge
   differs). Exchange's Nibi Oasis (1.43:1) and Steam Sanctuary (1.29:1)
   renders meet in the middle at 1.36:1. */
const PAIR_ASPECT: Record<string, string> = {
  "media-mt3ils39-2501u": "aspect-[1.36] object-cover",
  "media-mt3imc31-91zcc": "aspect-[1.36] object-cover",
};

/* Exchange's three physical-model photos, cut from one composite
   (ExchangeFacility_PhysicalModel.png) into separate files. They follow
   the Nibi + Steam render pair as one row at a shared height — each photo's
   share of the width is its own width ÷ height, so all three come out
   exactly as tall. They stay together in that one row at every size, phones
   included. Clicking any of them opens the lightbox on all three
   together — the same three photos, side by side with the same gaps as on
   the page — rather than one at a time. */
const EXCHANGE_MODEL_ROW_AFTER = "media-mt3imc31-91zcc";
const EXCHANGE_MODEL_PHOTOS = [
  { src: "/design-media/the-exchange-facility/EXCHANGE_MODEL_1.jpg", width: 1109, height: 2491 },
  { src: "/design-media/the-exchange-facility/EXCHANGE_MODEL_2.jpg", width: 1231, height: 2491 },
  { src: "/design-media/the-exchange-facility/EXCHANGE_MODEL_3.jpg", width: 2016, height: 2491 },
];
/* Lightbox slot for the three-photo view. Not a real file — the lightbox
   recognises it and lays out EXCHANGE_MODEL_PHOTOS itself. */
const EXCHANGE_MODELS_LIGHTBOX = "exchange-physical-models";
/* Field House's two physical-model photos: shown with the same row as
   Exchange's, right after the Isometric Diagram (so before the section
   drawing), and each opens on its own in the lightbox. */
const FIELDHOUSE_MODEL_ROW_AFTER = "/design-media/field-house/CROPPED_FIELDHOUSE_AXONPERSPECTIVE.jpg";
const FIELDHOUSE_MODEL_PHOTOS = [
  { src: "/design-media/field-house/TENNISMODEL1_PSDEDIT.png", width: 2000, height: 1125 },
  { src: "/design-media/field-house/TENNISMODEL2_PSDEDIT.png", width: 2000, height: 1125 },
];
/* Their combined width ÷ height (each is 2491px tall). */
const EXCHANGE_MODELS_ASPECT = EXCHANGE_MODEL_PHOTOS.reduce((sum, p) => sum + p.width / p.height, 0);
const EXCHANGE_MODEL_BLURB =
  "Element models isolate key clusters of the building for an up-close look at its infrastructure.";

function ExchangeModelRow({ onOpen, fieldhouse = false }: { onOpen: (index: number) => void; fieldhouse?: boolean }) {
  const photos = fieldhouse ? FIELDHOUSE_MODEL_PHOTOS : EXCHANGE_MODEL_PHOTOS;
  // From md up: photos + blurb span the full gallery width, so the row's
  // edges line up with the renders above and the section below. The blurb
  // takes a narrow column on the right; that leaves the photos a width at
  // which they show whole at a shared, comfortable height — no cropping.
  // Extra space above and below sets the row apart from the renders.
  return (
    <div className="md:col-span-2 my-3 md:my-10">
    <p className={ASSET_LABEL_CLASS}>{fieldhouse ? "Physical Model" : "Physical Models"}</p>
    <figure className="md:flex md:items-end md:gap-8" aria-label="Physical models">
      {/* Field House's two wide photos stack on phones (side by side they
          shrank too small to read) and pair up from md; both are 16:9, so
          equal shares keep them the same height. Their white backgrounds
          run together, so there's no gap, and each is zoomed 1.22× inside
          its 16:9 frame to trim the wide white border: the models span
          ~74% / ~79% of the frame width, so 1.22 still leaves a little white
          around both (measured insets: media-insets.ts). The lightbox shows
          the full, uncropped photo. */}
      <div className={`flex min-w-0 md:flex-1 ${fieldhouse ? "flex-col md:flex-row" : "gap-2 sm:gap-3 md:gap-4"}`}>
        {photos.map((photo, i) => (
          <div
            key={photo.src}
            className={`min-w-0 overflow-hidden ${fieldhouse ? "bg-white aspect-[16/9] md:flex-1 md:basis-0" : "bg-secondary basis-0"}`}
            style={fieldhouse ? undefined : { flexGrow: photo.width / photo.height }}
          >
            <button
              type="button"
              onClick={() => onOpen(i)}
              className={`block w-full cursor-zoom-in ${fieldhouse ? "h-full" : ""}`}
              aria-label={fieldhouse ? `Enlarge physical model photo ${i + 1}` : "Enlarge the three physical models"}
            >
              <SubjectImage
                src={photo.src}
                width={photo.width}
                height={photo.height}
                alt={`${fieldhouse ? "Field House" : "Exchange Facility"} physical model, view ${i + 1}`}
                loading="lazy"
                decoding="async"
                className={fieldhouse ? "block h-full w-full object-cover scale-[1.22]" : "block h-auto w-full"}
              />
            </button>
          </div>
        ))}
      </div>
      {/* Same size as the render captions above (12/13px) — a note on the
          photos, kept secondary to them; sentence case so it reads as prose.
          Left-aligned (overriding the site-wide right-aligned caption rule
          in styles.css) so it starts beside the photos rather than hugging
          the far margin. */}
      {!fieldhouse && <figcaption className="mt-3 md:mt-0 md:w-[24%] md:shrink-0 !text-left font-display text-[12px] font-light leading-relaxed text-foreground/65 text-pretty md:text-[13px]">
        {EXCHANGE_MODEL_BLURB}
      </figcaption>}
    </figure>
    </div>
  );
}

/* Each top image's width ÷ height, measured from the files. The hero is
   the first thing on the page, so until its file arrives the browser would
   otherwise give it no height — everything below drew up near the top and
   then jumped down once the photo landed (most visible when stepping
   between projects in the panel, where each one loads fresh). Setting the
   aspect ratio up front reserves the right space from the first frame.
   If a hero image is ever swapped, update its ratio here (a stale value
   only changes the crop slightly; a missing one falls back to 3:2). */
const HERO_ASPECT: Record<string, number> = {
  "you-cant-take-it-with-you": 5109 / 3309,
  "the-exchange-facility": 1332 / 1101,
  "staging-aesthetics": 2000 / 1652, // tighter crop (2026-10), was 2000 / 2310
  "reshuffling-the-deck": 1989 / 2219,
  "true-west": 5632 / 3168,
  "people-are-things": 2 / 1, // file is 2200x1467; shown cropped to 2:1, mostly off the empty floor (object position below)
  "rags-to-riches": 2000 / 1340,
  "the-diary-of-anne-frank": 1612 / 1080,
  "field-house": 2400 / 1552,
  townhouse: 736 / 931,
  "tab-renaissance": 1929 / 1329,
};

type IntroAlign = "center" | "split";

/* Description: 16/20/24px General Sans Regular, sentence case, white, open
   leading. Subtitle: Antonio Regular caps in grey (the condensed face the
   credits use, see .intro-subtitle in styles.css), a step larger at
   17/21/26px since condensed caps read smaller. Both trimmed to cap height
   and baseline so the margins between blocks are the visible gaps. */
const introStatementBase =
  "text-base md:text-xl lg:text-2xl text-balance [text-box:trim-both_cap_alphabetic]";
const introSubtitleType =
  "intro-subtitle text-[17px] md:text-[21px] lg:text-[26px] text-balance [text-box:trim-both_cap_alphabetic] uppercase leading-[1.15] tracking-[0.03em]";
const introDescriptionType = `${introStatementBase} leading-[1.45]`;

/* The breathing room above and below the description (subtitle →
   description, description → credits): 48 / 64 / 96px. */
const introDescriptionGap = "mt-12 md:mt-16 lg:mt-24";

const introColumn = "mx-auto max-w-6xl text-center";

/* Width of an all-caps title in General Sans Semibold at the title's -0.03em
   tracking, in ems (see src/lib/title-metrics.ts). */
const titleEms = (text: string) => textEms(text);

function IntroHeader({ project, panel, align }: { project: Project; panel: boolean; align: IntroAlign }) {
  return (
    <div className="intro-trial mx-auto text-center">
      {project.tags && project.tags.length > 0 && (
        /* The site's standard glass pills, minus the `quiet` dimming so the
           label sits at full white. */
        <div
          className="mb-4 lg:mb-5 flex flex-wrap gap-2 justify-center animate-intro-tags motion-reduce:animate-none"
        >
          {project.tags.map((t: ProjectTag) => (
            <Link
              key={t}
              to="/work"
              search={{ tag: t }}
              target={panel ? "_top" : undefined}
              onMouseMove={trackSheen}
              className={`pointer-events-auto hub-tag-pill text-[10px] lg:text-[13px] leading-none py-[0.7em] pl-[1.15em] pr-[1.01em] border-white/25 hover:border-white/40 ${glassButton({
                sheen: true,
              })}`}
              style={{ fontWeight: "var(--intro-tags-w, 200)", borderWidth: "1px" }}
            >
              {formatTag(t)}
            </Link>
          ))}
        </div>
      )}

      {/* Centered layout: on a wide screen the title holds to one line and is
          sized in CSS to fill the column (see .intro-title-center), so
          nothing re-measures it after load. The wrapper is the size
          container its `cqi` units read, and carries the title's width in
          ems. Phones and tablets still wrap at full size. The split
          layout's column is too narrow for one line, so it keeps wrapping. */}
      <div
        data-design-id={designId.projectTitle(project.slug)}
        data-design-kind="heading"
        className="[container-type:inline-size]"
        style={
          {
            "--title-ems": titleEms(project.title).toFixed(3),
            "--word-ems": longestWordEms(project.title).toFixed(3),
          } as CSSProperties
        }
      >
        <AnimatedHeading
          text={project.title}
          fit
          playOnLoad
          className={`intro-title ${
            align === "center" ? "intro-title-center lg:whitespace-nowrap" : "intro-title-split"
          } [font-weight:var(--intro-title-w,700)] [text-box:trim-both_cap_alphabetic] uppercase leading-[0.95] lg:leading-[0.9] tracking-[-0.03em] text-balance`}
        />
      </div>
      <p
        data-design-id={designId.projectSubtitle(project.slug)}
        data-design-kind="text"
        className={`mt-[14px] ${align === "center" ? "mx-auto max-w-6xl" : ""} ${introSubtitleType} text-foreground/55 animate-intro-subtitle motion-reduce:animate-none`}
        style={{ fontWeight: "var(--intro-description-w, 400)" }}
      >
        {project.subtitle}
      </p>
      {/* Plain text, not a pill: the tags' size and light weight, kept quiet
          so it reads as part of the subtitle lockup. */}
      {project.recognition && (
        <p
          className={`mt-3 lg:mt-4 text-[10px] lg:text-[13px] leading-snug uppercase tracking-[0.14em] text-balance text-foreground/70 animate-intro-subtitle motion-reduce:animate-none ${align === "center" ? "mx-auto max-w-6xl" : ""}`}
          style={{ fontWeight: "var(--intro-tags-w, 200)" }}
        >
          {project.recognition}
        </p>
      )}
    </div>
  );
}

/* Everything after the header: the description, then the credits. The
   credits sit outside the description's RevealBlock — they run their own
   entrance (rules drawing, text fading up; see ProjectCredits). */
function IntroBody({
  project,
  description = project.description,
  credits = true,
}: {
  project: Project;
  /** False on the split pages, which place the credits themselves. */
  credits?: boolean;
  /** Defaults to the project's description. The Exchange Facility passes
   *  only its first half — the second half sits in the 3D model's overlay. */
  description?: string;
}) {
  return (
    <>
      <RevealBlock className="intro-trial">
        <div className={introColumn}>
          <p
            data-design-id={designId.projectDescription(project.slug)}
            data-design-kind="text"
            className={introDescriptionType}
            style={{ fontWeight: "var(--intro-description-w, 400)" }}
          >
            {/* Work titles in body copy are italicized (lib/work-titles.tsx). */}
            {italicizeTitles(description)}
          </p>
        </div>
      </RevealBlock>
      {credits && (
        <div className={introDescriptionGap}>
          <ProjectCredits project={project} align="center" />
        </div>
      )}
    </>
  );
}

/* Localhost-only strip for stepping through every project page that uses
   the standard intro, for review. Plain links (not router Links) so each
   page loads fresh; keeps `?panel=1` when browsing inside the project
   panel's frame. Never renders in a production build. */
const trialPill = "fixed left-4 right-4 z-[200] flex items-center gap-1 overflow-x-auto whitespace-nowrap rounded-2xl [scrollbar-width:none] [&>*]:shrink-0 border border-white/20 bg-black/85 p-1 text-[11px] text-white backdrop-blur md:right-auto";
const trialOption = (active: boolean) =>
  `rounded-full px-3 py-1 ${active ? "bg-white text-black" : "hover:bg-white/15"}`;

function IntroMockupTabs({ current, panel }: { current: string; panel: boolean }) {
  if (!import.meta.env.DEV) return null;
  return (
    <div className={`${trialPill} bottom-4`}>
      {/* Room at the foot of the page, so the strip never covers the list. */}
      <style>{"body{padding-bottom:64px}"}</style>
      <span className="px-2 uppercase tracking-[0.15em] text-white/50">Review</span>
      {INTRO_PROJECTS.map(([hub, slug, label]) => (
        <a
          key={slug}
          href={`/work/${hub}/${slug}${panel ? "?panel=1" : ""}`}
          className={trialOption(current === slug)}
        >
          {label}
        </a>
      ))}
    </div>
  );
}

/* The end-of-page project list. A "|" divider that wraps to the start of a
   line (phones, narrow windows) dangled there on its own, so any title that
   begins a new line drops its divider; dividers only ever sit between two
   titles on the same line. Dropping a divider makes its title narrower, and
   it can then fit back on the line above (without a divider); a zero-height
   line break keeps it where it wrapped. The list never changes while the
   page is open, so these extra break elements never meet React's own
   updates. Re-checked when the width changes or the webfont arrives. */
function ProjectPage() {
  /* TanStack Router reuses this same component instance across a slug
     change (Lollapalooza -> True West, say) rather than remounting it —
     only props/loader data update. CSS entrances that only play "on mount"
     (animate-slide-from-left/right, the True West dual-image grid) don't
     replay, and for a page whose structure differs a lot from whatever was
     open a moment ago, the previous page's DOM briefly sits there in the
     new page's place before React finishes reconciling it — the "wrong
     layout for an instant" flash. Keying on the slug forces a real
     unmount/remount on every project change, so each page always starts
     from a clean first paint. */
  const { slug } = Route.useParams();
  return <ProjectPageInner key={slug} />;
}

function ProjectPageInner() {
  const { project: rawProject } = Route.useLoaderData();
  const { live, liveMedia, liveMediaOrder, onLocalPatch, onLocalReset, onSyncAll } = useLiveOverrides();
  const overridesFile = mergeOverridesFiles(designOverrides as DesignOverridesFile, live);
  const mediaAdditionsFile = mergeMediaAdditions(designMediaAdditions as MediaAdditionsFile, liveMedia);
  const mediaOrderFile = mergeMediaOrder(designMediaOrder as MediaOrderFile, liveMediaOrder);
  const project = applyMediaAdditions(applyOverrides(rawProject, overridesFile), mediaAdditionsFile, overridesFile);
  const responsiveCss = designModeStyleTag(overridesFile);
  const { panel } = Route.useSearch();
  const hub = HUBS.find((h) => h.slug === project.hub)!;
  const mood = MOOD_STYLES[(project.mood ?? "concrete") as Mood];

  /* The hero photo (`project.cover`) is a separate field from `project.media`
     — most projects never put it in the array at all, so it never showed up
     in the lightbox's arrow navigation, and clicking the hero itself opened
     whatever real `media[0]` happened to be instead of the hero. Appending
     it here (once, only if it isn't already `media[0]` the way tab-renaissance
     deliberately does it) gives it a real slot in the count and the arrows
     without duplicating it in the on-page gallery grid — that grid already
     skips anything `hidden`. Every other hardcoded `media[N]` reference on
     this page is untouched: appending at the end never shifts an existing
     index. */
  /* The top image. Normally the project's cover; the Exchange Facility uses
     its Wavescapes render instead (its cover is the old composite, and the
     3D model now sits below the credits). */
  const heroSrc =
    project.slug === "the-exchange-facility" && INTRO_TRIAL_SLUGS.has(project.slug)
      ? EXCHANGE_HERO_SRC
      : project.cover;
  const lightboxMedia = [
    ...(project.media.some((m) => m.src === heroSrc)
      ? project.media
      : [...project.media, { type: "image" as const, src: heroSrc, caption: project.title, hidden: true }]),
    // Exchange: the three physical-model photos open as one side-by-side
    // view. Appended last, so no existing index moves.
    ...(project.slug === "the-exchange-facility"
      ? [{ type: "image" as const, src: EXCHANGE_MODELS_LIGHTBOX, caption: "Physical models", hidden: true }]
      : []),
    // Field House: each physical-model photo opens on its own.
    ...(project.slug === "field-house"
      ? FIELDHOUSE_MODEL_PHOTOS.map((p, i) => ({ type: "image" as const, src: p.src, caption: `Physical model, view ${i + 1}`, hidden: true }))
      : []),
  ];
  const heroLightboxIndex = lightboxMedia.findIndex((m) => m.src === heroSrc);

  const [lightbox, setLightbox] = useState<number | null>(null);
  const close = useCallback(() => setLightbox(null), []);

  /* Keyboard focus: remember what opened the lightbox (the image button)
     and hand focus back to it on close, so Escape → Escape walks out one
     layer at a time — image, then the project panel. */
  const lightboxOpener = useRef<HTMLElement | null>(null);
  const lightboxOpen = lightbox != null;
  useModalFocus(lightboxOpen, '[role="dialog"][aria-modal="true"]');
  useEffect(() => {
    if (lightboxOpen) {
      lightboxOpener.current = document.activeElement as HTMLElement | null;
      return;
    }
    const opener = lightboxOpener.current;
    lightboxOpener.current = null;
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  }, [lightboxOpen]);
  const step = useCallback(
    (delta: number) => {
      setLightbox((cur) => {
        if (cur == null) return cur;
        const n = lightboxMedia.length;
        return (cur + delta + n) % n;
      });
    },
    [lightboxMedia.length],
  );

  /* Which way the cross-fade slides — derived from whichever index the
     lightbox last held, not just from the arrows. A straight thumbnail
     click to a different photo while one is already open slides the same
     sensible direction (toward wherever that photo sits in the sequence)
     without every one of the many setLightbox(N) call sites needing to
     know or report a direction themselves. */
  const prevLightboxRef = useRef<number | null>(null);
  const [lightboxDirection, setLightboxDirection] = useState(1);
  useEffect(() => {
    const prev = prevLightboxRef.current;
    if (lightbox != null && prev != null && prev !== lightbox) {
      setLightboxDirection(lightbox > prev ? 1 : -1);
    }
    prevLightboxRef.current = lightbox;
  }, [lightbox]);

  const [zoom, setZoom] = useState(1);
  useEffect(() => setZoom(1), [lightbox]);

  useEffect(() => {
    if (lightbox == null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, close, step]);

  const pinchStart = useRef<{ dist: number; zoom: number } | null>(null);
  const onWheelZoom = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    setZoom((z) => Math.min(5, Math.max(1, z * (e.deltaY < 0 ? 1.1 : 1 / 1.1))));
  }, []);
  const onTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStart.current = { dist: Math.hypot(dx, dy), zoom };
    }
  }, [zoom]);
  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStart.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / pinchStart.current.dist;
      setZoom(Math.min(5, Math.max(1, pinchStart.current.zoom * ratio)));
    }
  }, []);
  const onTouchEnd = useCallback(() => {
    pinchStart.current = null;
  }, []);

  const isStaging = project.slug === "staging-aesthetics";
  const isTab = project.slug === "tab-renaissance";
  // Intro trial (localhost mockups): hero first, standard intro, General Sans.
  const introTrial = INTRO_TRIAL_SLUGS.has(project.slug);
  const introSplit = introTrial && project.heroPortrait === true;
  const isFieldHouse = project.slug === "field-house";
  const isTownhouse = project.slug === "townhouse";
  const isYctiwy = project.slug === "you-cant-take-it-with-you";
  const isTrueWest = project.slug === "true-west";
  const isAnneFrank = project.slug === "the-diary-of-anne-frank";
  const isReshuffling = project.slug === "reshuffling-the-deck";
  const isLollapalooza = project.slug === "lollapalooza";
  const isExchange = project.slug === "the-exchange-facility";
  const isRagsToRiches = project.slug === "rags-to-riches";
  const isPeopleAreThings = project.slug === "people-are-things";
  const isPortraitHero = project.heroPortrait === true;

  /* Shared between the two placements below — same link, same label, just
     rendered in two different spots depending on viewport. */
  /* On standard-intro pages the back button is a text button, identical to
     Projects / Let's Connect beside it (Lollapalooza included — its old retro
     arrow button is retired there). The Visualizations hub keeps the old
     style. */
  const backClass = INTRO_TRIAL_SLUGS.has(project.slug)
    ? glassButton({ sheen: true, className: "text-button text-button--sized gap-2.5" })
    : isLollapalooza
      ? "retro-btn"
      : glassButton({ touch: true, className: "gap-3" });
  const retroBack = isLollapalooza && !INTRO_TRIAL_SLUGS.has(project.slug);
  const backLink =
    project.tags && project.tags.length > 0 ? (
      <Link
        to="/work"
        search={{ tag: project.tags[0] }}
        onMouseMove={trackSheen}
        className={backClass}
      >
        {retroBack ? <span aria-hidden>←</span> : <BackChevron />}
        Back to Projects
      </Link>
    ) : (
      <Link
        to="/work/$hub"
        params={{ hub: hub.slug }}
        onMouseMove={trackSheen}
        className={backClass}
      >
        {retroBack ? <span aria-hidden>←</span> : <BackChevron />}
        Back to {hub.title}
      </Link>
    );

  // Lollapalooza's record animation renders on a near-black (~#0a0908), not
  // pure #000, so against a #000 page the scrub video reads as a separate
  // panel. Take the html/body (behind any overscroll, and the panel it can
  // open inside) to that same off-black; `.lolla-bg` handles the in-markup
  // page wrappers.
  useEffect(() => {
    if (!isLollapalooza) return;
    const prevBody = document.body.style.backgroundColor;
    const prevHtml = document.documentElement.style.backgroundColor;
    document.body.style.backgroundColor = "#0a0908";
    document.documentElement.style.backgroundColor = "#0a0908";
    return () => {
      document.body.style.backgroundColor = prevBody;
      document.documentElement.style.backgroundColor = prevHtml;
    };
  }, [isLollapalooza]);

  /* What the standard gallery should list. TaB gives its closeup video and
     both halves of the PINK FOUNTAIN drawing their own sections higher up the
     page — the opening contact sheet is the same image as the hero, so it's
     excluded here too rather than repeating the hero at the foot of the page.
     The original index travels with each item, since that's what the
     lightbox counts by. */
  // The generic two-column gallery grid's own display order can additionally
  // be overridden by a Design Mode Reorder drag (`applyMediaOrder`) — the
  // several bespoke per-project layouts below address `project.media` by
  // fixed index and never read this, so they're unaffected.
  const galleryMedia = applyMediaOrder(
    project.media
      .map((item: MediaItem, index: number) => ({ item, index }))
      .filter(
        ({ item, index }: { item: MediaItem; index: number }) =>
          !isTab &&
          !isRagsToRiches &&
          !(isLollapalooza && (item.id?.startsWith("gallery-") || item.id?.startsWith("drafting-"))) &&
          // Exchange: the Wavescapes render is the top image now, so it
          // doesn't repeat in the gallery (Nibi + Steam stay as a pair).
          !(isExchange && introTrial && item.src === EXCHANGE_HERO_SRC) &&
          !item.hidden,
      ),
    mediaOrderFile[project.slug],
  );

  /* The closing hover-row gallery's own slice of `project.media` — same
     array, same lightbox, just excluded from the standard grid above and
     given the wider hover-to-expand treatment instead. */
  const lollapaloozaGalleryMedia = isLollapalooza
    ? project.media
        .map((item: MediaItem, index: number) => ({ item, index }))
        .filter(({ item }: { item: MediaItem; index: number }) => item.id?.startsWith("gallery-") && !item.hidden)
    : [];

  /* Technical Drafting Package — same idea, its own id prefix so it can sit
     in its own section (directly above the photo row) with its own card
     styling, while still opening in the one shared lightbox. */
  const lollapaloozaDraftingMedia = isLollapalooza
    ? project.media
        .map((item: MediaItem, index: number) => ({ item, index }))
        .filter(({ item }: { item: MediaItem; index: number }) => item.id?.startsWith("drafting-") && !item.hidden)
    : [];

  const recordScrubWrapperRef = useRef<HTMLDivElement>(null);
  // The blurb pinned beside the record player fades in a beat after the
  // scrub starts, then holds. Opacity is written straight to the node from
  // the scroll-progress callback so the page doesn't re-render every frame.
  const recordCaptionRef = useRef<HTMLParagraphElement>(null);
  const updateRecordCaption = (p: number) => {
    const el = recordCaptionRef.current;
    if (!el) return;
    // Static layout (no scroll animation): the caption simply shows.
    if (recordStaticRef.current) el.style.opacity = "1";
    else el.style.opacity = String(Math.min(1, Math.max(0, (p - 0.04) / 0.12)));
  };

  // The fixed nav's own translucent/blurred backdrop sits at the very top of
  // the viewport throughout the 400vh record-scrub, over ~66px the circular
  // record itself scrolls through — reading as the animation's top getting
  // clipped by an opaque bar. Dropping the backdrop only while this section
  // is actually on screen fixes that without touching nav elsewhere on the
  // page, where the drafting sheets below are white and need it back.
  const [scrubInView, setScrubInView] = useState(false);
  useEffect(() => {
    if (!isLollapalooza) return;
    const el = recordScrubWrapperRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setScrubInView(entry.isIntersecting), {
      threshold: 0,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [isLollapalooza]);

  /* The 400vh runway only exists for the scroll animation. When the viewer
     reports it can't run (reduced motion, or the scene failed) the section
     collapses to a single static screen with the caption showing. The
     switch waits until the section is off screen, so a late failure never
     yanks the page out from under someone mid-scroll. */
  const [recordWantsStatic, setRecordWantsStatic] = useState(false);
  const [recordStatic, setRecordStatic] = useState(false);
  const recordStaticRef = useRef(false);
  recordStaticRef.current = recordStatic;
  useEffect(() => {
    if (recordWantsStatic !== recordStatic && !scrubInView) setRecordStatic(recordWantsStatic);
  }, [recordWantsStatic, recordStatic, scrubInView]);
  useEffect(() => {
    if (recordStatic && recordCaptionRef.current) recordCaptionRef.current.style.opacity = "1";
  }, [recordStatic]);

  const pageRootRef = useRef<HTMLDivElement>(null);
  useScrollImageFade(pageRootRef, project.slug);

  return (
    <RevealPaceProvider pace={project.revealPace ?? "quick"}>
    {/* `is-panel-frame` marks this document as the one rendered inside the
       panel. It's server-rendered from the panel=1 search param, so it's in
       the very first HTML the frame parses, which is what lets the stylesheet
       hide the frame's scrollbar before anything is painted. */}
    <div
      className={`relative ${mood.wrap}${isLollapalooza ? " lolla-cursor lolla-bg" : ""}${
        panel ? " is-panel-frame" : ""
      }${introTrial ? " intro-font" : ""}`}
      /* This project's own accent, exposed page-wide so controls that tint on
         hover — the hub-tag pill above the title, and anything else reading
         `--accent-color` — pick up the same colour the overlay gradient and
         the lightbox arrows use. Projects with no accent fall back to the
         site accent at the point of use. */
      style={project.accentColor ? ({ "--accent-color": project.accentColor } as React.CSSProperties) : undefined}
      ref={pageRootRef}
      data-reveal-pace={project.revealPace ?? "quick"}
    >
      {responsiveCss &&<style dangerouslySetInnerHTML={{ __html: responsiveCss }} />}
      <DesignFrameBridge
        liveOverrides={live}
        liveMedia={liveMedia}
        liveMediaOrder={liveMediaOrder}
        onLocalPatch={onLocalPatch}
        onLocalReset={onLocalReset}
        onSyncAll={onSyncAll}
      />

      {/* Intro trial: fetch General Sans with the page HTML rather than
          when the stylesheet first asks for it, so the title's first paint
          is already in the right face. React hoists this into <head>. */}
      {introTrial && (
        <link
          rel="preload"
          href="/fonts/general-sans-variable.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      )}
      {!panel && (
        <div data-design-protected="Protected navigation">
          {/* On standard-intro pages the back link rides in the header's left
              group from tablet up, right after the compact identity. Phones
              show only the identity there (Reid, Dec 14). */}
          <SiteNav
            variant={(isLollapalooza && scrubInView) || introTrial ? "top-transparent" : "top"}
            leading={introTrial ? backLink : undefined}
          />
        </div>
      )}

      {/* Back — to /work for tagged projects, to hub for visualizations.
          Dropped entirely in the panel: the panel puts its own back control in
          the chrome above the frame, where it stays put instead of scrolling
          away with the page. Outside the panel — every phone and tablet
          visit — this is the only back control, so it stays, but in two
          different spots depending on viewport:

          - Phone: fixed in the same top row as the MENU button (matching its
            own py-4), left-aligned where that row is otherwise empty (MENU
            sits right, justify-end). It used to sit below the nav in normal
            flow with a big top padding (pt-28) just to clear the fixed bar —
            that reserved a chunk of a short phone screen's height before any
            real content (the tags/title/hero) even started. Fixed instead of
            in-flow, it takes up none of that vertical space.
          - Tablet/desktop, pages with the standard intro: also fixed in the
            nav row (same padding as the bar, so it lines up with Projects /
            Let's Connect) and stays put while the page scrolls, like them.
          - Tablet/desktop, everything else (the Visualizations hub): in
            normal flow below the nav, as before — those layouts rely on it. */}
      {!panel && (
        <>
          {/* Phones: the header's identity is the way back (Reid, Dec 14).
              Pages without the standard intro keep their in-flow back link. */}
          {!introTrial && <div className="px-6 md:px-12 lg:px-16 pt-24 md:pt-32">{backLink}</div>}
        </>
      )}

      {/* Header + hero.

          Used to be two lg+ arrangements built on a sticky-pinned title: the
          title would pin over the photo for a fixed 300px "runway" while it
          scrolled underneath, then release. That scroll-linked pin-and-
          release was the actual problem — it read as glitchy rather than
          intentional, and it added a whole extra mechanism (the runway
          spacer, a negative margin pulling the image back up to cancel it,
          per-project tuning of both) just to get a title-then-image layout
          that stacking already gives you for free.

          So now every project just stacks, at every width: title in normal
          flow, image immediately after. The title's own entrance animation
          (the same left-to-right wipe/reveal already used for every heading
          on the site) is what carries the "arrival," the way it already did
          on the title-above projects (Staging Aesthetics, the Garden of
          Earthly Delights) — those never used the sticky mechanism, and are
          the model this generalizes to everyone. A title that runs to three
          lines simply pushes the image down by three lines; nothing here is
          a fixed offset a longer name could overrun.

          The title block itself now always renders full-width, above the
          portrait-hero grid rather than sharing its 8fr column — confined to
          ~60% of the page, a longer name ("The Exchange Facility",
          "Reshuffling the Deck") wrapped to two lines even with all the
          screen width a wide monitor has to spare. Full width, it has room
          to actually use that space and stay on one line, and the hero
          image + description grid below is unaffected either way.

          Garden of Earthly Delights is trialling an image-first template:
          hero on top, then title/subtitle, then the description block. A
          flex column with order-first on the hero grid swaps the two without
          duplicating either block. */}
      <div className={introTrial ? "flex flex-col" : undefined}>
      {introTrial && !introSplit && (
        <>
          <div className="relative z-10 order-2 px-6 md:px-12 lg:px-16 pt-4 lg:pt-5">
            <IntroHeader project={project} panel={!!panel} align="center" />
          </div>
          <div className="order-3 px-6 md:px-12 lg:px-16 pt-12 md:pt-16 lg:pt-24 pb-14 md:pb-20">
            <IntroBody
              project={project}
              description={
                isExchange
                  ? splitAt(project.description, "The Exchange facility enables the systemic circulation")[0]
                  : undefined
              }
            />
          </div>
          {/* Lollapalooza: its event-photo band is the top image (in the
              hero slot), so the day/night render carousel — its old hero —
              follows the intro instead of sitting between the photos and
              the title. Same media, same order, title just moves up. */}
          {isLollapalooza && (
            <figure className="order-4 px-6 md:px-12 lg:px-16 pb-4 md:pb-4">
              <LollaRenderCarousel />
            </figure>
          )}
          {/* Exchange Facility: the Wavescapes render is the top image, and
              the explorable 3D model (with its "Explore in 3D" controls and
              the second half of the description in its overlay) follows the
              credits at its usual full size. */}
          {isExchange && (
            <div className="order-4">
              <ExchangeViewer
                description={
                  splitAt(project.description, "The Exchange facility enables the systemic circulation")[1]
                }
              />
            </div>
          )}
        </>
      )}
      {introTrial && (
        <IntroMockupTabs
          current={project.slug}
          panel={!!panel}
        />
      )}
      {!introTrial && (
      <div className="relative z-10">
          <div
            className={`bg-gradient-to-b from-black via-black/70 to-transparent ${
              panel
                ? "pt-9 md:pt-10"
                : /* Phone: the back link is now fixed in the nav row rather
                     than in normal flow (see above), so this is the only
                     thing clearing the fixed bar — needs real height, not
                     just a small gap. Tablet/desktop unchanged: the back
                     link still sits in flow above this with its own pt-32. */
                  "pt-24 md:pt-14"
            } ${
              /* Lollapalooza title lockup, desktop only. Tighter top
                 padding, pulling the black title area in by about 17%
                 without touching the title's own scale.

                 Still scoped to this one project rather than promoted to all
                 of them: it's an approved composition for Lollapalooza, and
                 applying it site-wide would restyle every other project's
                 title block, which is its own decision. lg-gated, so phone
                 and tablet are untouched either way. */
              isLollapalooza ? "lg:pt-8" : ""
            } pb-2 px-6 md:px-12 lg:px-16`}
          >
            {project.tags && project.tags.length > 0 && (
              /* Lollapalooza desktop: the tag sits ~40% closer to the title,
                 so the three lines read as one lockup rather than three
                 stacked items.

                 The same glass-pill surface as the tag filters on /work and
                 every other real link styled as a button — before this it
                 was plain tracked-out text with only a hover color change,
                 which read as a caption rather than a working link to its
                 hub. `glassButton()` is the shared class string for exactly
                 this case: a real `<Link>` that needs to look like one of
                 the site's buttons.

                 `target="_top"` only inside the panel: this page can be
                 rendered two ways — as itself, or inset in an iframe inside
                 the panel over the feed (`?panel=1`). A plain in-app Link
                 navigates whichever document it's actually running in, so
                 without this, clicking the tag while inside the panel
                 navigated the *iframe* to /work — opening the whole feed,
                 panel and all, nested inside the panel already open one
                 level up. `_top` breaks out and navigates the real window
                 instead, landing on the actual filtered feed with the panel
                 closed, the same as clicking it from the full page does. */
              <div className={`mb-2 flex flex-wrap gap-2 ${isLollapalooza ? "lg:mb-1" : ""}`}>
                {project.tags.map((t: ProjectTag) => (
                  <Link
                    key={t}
                    to="/work"
                    search={{ tag: t }}
                    target={panel ? "_top" : undefined}
                    onMouseMove={trackSheen}
                    className={`pointer-events-auto hub-tag-pill ${glassButton({
                      quiet: true,
                      touch: true,
                      sheen: true,
                    })}`}
                  >
                    {formatTag(t)}
                  </Link>
                ))}
              </div>
            )}

            {/* One continuous ramp from phone to the lg hand-off, rather than
                a step at md: 11vw capped at 3rem meant every width from 437px
                up to the tablet break rendered at exactly 48px and then jumped
                to 65px, which is why a long name broke to three lines on a
                phone and stayed there. 8vw between 2.25 and 4.75rem tracks the
                screen the whole way, and takes the longest title in the
                portfolio — "You Can't Take It With You!" — from three lines to
                two without it reading as shrunken. Desktop is untouched. */}
            <div data-design-id={designId.projectTitle(project.slug)} data-design-kind="heading">
              <AnimatedHeading
                text={project.title}
                fit
                className="project-hero-title font-display font-black uppercase leading-[0.95] lg:leading-[0.9] tracking-[-0.03em] text-balance"
              />
            </div>

            {/* Lollapalooza desktop: pulled up under the title so the lockup
                closes, and lifted from 50% to 70% opacity — still clearly
                secondary to the display type, but no longer receding into
                the black at 10px. */}
            <p
              data-design-id={designId.projectSubtitle(project.slug)}
              data-design-kind="text"
              className={`mt-4 font-display font-light uppercase tracking-[0.15em] text-sm md:text-base ${
                isLollapalooza
                  ? "text-foreground/50 lg:mt-2 lg:text-foreground/70"
                  : "text-foreground/50"
              }`}
            >
              {project.subtitle}
            </p>

            {project.notes && project.notes.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-2">
                {project.notes.map((n: string, i: number) => (
                  <li
                    key={i}
                    className="pill pill-wrap"
                    data-design-id={`project.${project.slug}.note.${i}`}
                    data-design-kind="text"
                  >
                    {n}
                  </li>
                ))}
              </ul>
            )}
          </div>
      </div>
      )}

      {/* Hero image (+ description, for portrait heroes) — the grid this
          used to share with the title. Now it only holds the image itself
          (and, for the portrait layout, the description beside it), so its
          8fr/5fr split no longer constrains how wide the title above it can
          run. */}
      <div
        className={`${
          introSplit
            ? "split-hero relative"
            : isPortraitHero
            ? "relative md:grid md:grid-cols-[8fr_5fr] md:gap-8 lg:gap-12 md:px-12 lg:px-16"
            : "relative"
        }${
          /* Field House: the light theme used for the rest of its body (see
             the light-zone wrapper further down) starts here instead, right
             at the hero, so the page's black only reads as a band behind the
             nav/title and doesn't run down behind the photo too.

             bg-background + a real padding-top (not the figure's own margin
             below) is what actually paints that transition white: a margin
             on the figure collapses through this wrapper since nothing else
             separates them, so the gap it made was rendering as the page's
             plain black, not the light zone's white — which is why the hero
             read as pressed straight against the black title block instead
             of eased into it. */
          isFieldHouse && !introTrial ? " light-zone bg-background pt-6 md:pt-8" : ""
        }${
          /* Image-first trial (Garden of Earthly Delights): move the hero
             above the title, flush to the top edge of the window/panel. */
          introTrial ? " order-1" : ""
        }`}
        data-split={introSplit ? project.slug : undefined}
        data-panel={panel || undefined}
      >
      <div className={`relative${introSplit ? " split-photo" : ""}`}>
        {/* Lollapalooza — the gallery-* event photos as an endless, clickable
            band between the title and the hero. The same photos still sit in
            the carousel at the foot of the page (kept for now); this is the
            up-front showcase. Tapping one opens the shared lightbox by its
            real media index. */}
        {isLollapalooza && lollapaloozaGalleryMedia.length > 0 && (
          /* Standard intro: this band is the page's top image, so it sits
             flush at the top rather than padded like a mid-page strip. */
          <div className={introTrial ? (panel ? "pb-2" : "pb-2 max-md:pt-[58px]") /* phones: a flat edge under the header (PHONE_HERO_TOP, Reid Dec 18) */ : "py-8 md:py-12"}>
            <ImageAutoSlider
              speedSeconds={22}
              paused={lightbox != null}
              /* Bigger than the default cards: this band is the page's hero,
                 so it's sized close to the other heroes (~60% of the window
                 height on a laptop, 70% of the width on a phone) to give the
                 event photos their moment. */
              imageClassName="h-[68vw] w-[68vw] sm:h-80 sm:w-80 md:h-96 md:w-96 lg:h-[min(60svh,36rem)] lg:w-[min(60svh,36rem)]"
              imageSizes="(min-width: 1024px) min(60svh, 576px), (min-width: 768px) 384px, (min-width: 640px) 320px, 68vw"
              /* Tile-sized square copies (see strip-thumbs.ts); the
                 full-size photos still open in the lightbox. */
              images={lollapaloozaGalleryMedia.map(({ item }: { item: MediaItem }) => stripThumb(item.src).src)}
              imageSrcSets={lollapaloozaGalleryMedia.map(
                ({ item }: { item: MediaItem }) => stripThumb(item.src).srcSet ?? "",
              )}
              imageAlts={lollapaloozaGalleryMedia.map(
                ({ item }: { item: MediaItem }) => item.caption?.trim() || "Club Magenta event photo",
              )}
              onImageClick={(i: number) => setLightbox(lollapaloozaGalleryMedia[i].index)}
            />
          </div>
        )}

        {/* Lollapalooza — description + MY ROLE / COLLABORATORS between the
            gallery carousel above and the hero photo below, rather than
            below either. Kept out of the shared description+credits section
            further down (see the `!isLollapalooza` guard there) so it
            doesn't repeat. The CD-player paragraph that used to live in
            this same description field now sits in `extendedDescription`,
            pinned beside the record-player scroll-scrub farther down
            instead of up here. */}
        {isLollapalooza && !introTrial && (
          <section className="px-6 md:px-12 lg:px-16 pb-6 md:pb-8 text-center">
            <RevealBlock>
              <p
                data-design-id={designId.projectDescription(project.slug)}
                data-design-kind="text"
                className="font-display font-light text-xl md:text-3xl leading-snug tracking-tight text-balance"
              >
                {italicizeTitles(project.description)}
              </p>
              <RoleAndCollaborators project={project} />
            </RevealBlock>
          </section>
        )}

        {/* Exchange Facility — no static hero photo. The live 3D model fills
            this slot instead (rendered further down, directly under the
            description), so nothing repeats a rendering the model already
            shows moving. With the standard intro the model itself is the
            top image instead. Lollapalooza's render carousel moves below
            the intro (see the intro block above). */}
        {(!isExchange || introTrial) && !(introTrial && isLollapalooza) && (
        <figure
          className={`z-0 relative ${
            /* Phones: the header photo starts PHONE_HERO_TOP px down (set per
               project), so the header blur fades into it as far as suits
               that photo (Reid, Dec 18). `!` beats the per-page pull-ups
               below, which are tuned for wider screens. */
            panel ? "" : "max-md:!mt-[var(--phone-hero-top)]" /* the inset project window has no page header */
          } ${
            /* Same margins as every other image/text block on the page, in
               the panel or out of it — the hero used to go edge-to-edge
               specifically inside the panel (to avoid a double-border look
               against that frame), but that just made it read as a
               different, cropped-in version of the same photo depending on
               how you got to the project. Consistent now. */
            introTrial
              ? "px-0" /* intro trial: edge to edge (split: bleeds off the left) */
              : isPortraitHero ? "px-6 md:px-0" : "px-6 md:px-12 lg:px-16"
          } ${
            /* Several of these header photos have their own dead space baked
               into the top of the file itself — stage rigging/headroom above
               the set, or a dark gallery backdrop around a model — which,
               now that the gap below the subtitle is tight, was pushing the
               actual photo content too far down the page. Pulling the image
               up by a share of its own rendered width (not a fixed px value,
               so it scales with viewport) tucks that dead space in behind
               the title/subtitle instead. figure is z-0 and the title block
               above it is z-10, so the overlap reads as the image sitting
               behind the text, not on top of it. Magnitudes are graduated by
               how much of each photo is genuinely empty at the top.

               YCTIWY, Anne Frank and True West are non-portrait heroes, so
               their height is capped (max-h-[70svh]/[75svh], below) on a
               wide-but-short screen — width keeps growing there while
               rendered height stays flat, so a plain width-based percentage
               overshoots once that cap is active and starts eating into
               real photo content, not just the dead space above it. min()
               caps the pull at a share of the viewport's height too, so it
               backs off to whichever is smaller once the image stops
               growing with the viewport width. Reshuffling and Staging are
               portrait heroes (no height cap at any width), so a plain
               width percentage is safe for them. */
            introTrial
              ? "mt-0" /* intro trial: the hero starts flush at the top */
              : isYctiwy
              ? "mt-[calc(-1*min(18%,10svh))]"
              : isReshuffling
                ? "-mt-[14%]"
                : isStaging
                  ? "-mt-[8%]"
                  : isAnneFrank
                    ? "mt-[calc(-1*min(5%,3svh))]"
                    : isTrueWest
                      ? /* True West's photo has the same kind of stage-
                           rigging headroom at the top of the frame as the
                           other Deerfield/Newman/Duderstadt stage photos
                           above — it just hadn't been given the same
                           compensation, so the title-to-photo gap read as
                           much bigger than every sibling page. */
                        "mt-[calc(-1*min(7%,8svh))]"
                      : /* Field House's black-to-white transition breathing
                           room now lives as real padding on the light-zone
                           wrapper above (so it actually paints white) —
                           nothing extra needed here. */
                        "mt-0"
          }`}
          style={{ "--phone-hero-top": `${PHONE_HERO_TOP[project.slug] ?? 44}px` } as CSSProperties}
        >
          {isLollapalooza ? <LollaRenderCarousel /> : <button
            type="button"
            onClick={() => {
              // Phones: the header photo doesn't enlarge — taps near the
              // name kept opening it instead of going home (Reid, Dec 18).
              if (window.matchMedia("(max-width: 767.98px)").matches) return;
              setLightbox(heroLightboxIndex);
            }}
            className={`block w-full h-auto overflow-hidden group max-md:pointer-events-none max-md:cursor-default ${
              /* The current render is framed tighter around the house than
                 the render it replaced (less sky above, less street below),
                 so at the same width it reads as more zoomed in even though
                 nothing is actually being cropped. Padding the image inside
                 its own box, on the page's own background, gives it back
                 that breathing room without touching the source file. */
              isTownhouse && !introSplit ? "bg-background p-4 md:p-8" : "bg-secondary"
            } ${
              /* On a wide screen the 8fr grid column stretches this well
                 past 900px, reading as oversized against the rest of the
                 page — the title above it, at its own capped size, only
                 ever runs to about 620px. 720px keeps the hero a bit larger
                 than that (its own presence, not identical to the title)
                 without ballooning further just because a wide monitor has
                 the room. Only kicks in at lg — narrower than that the
                 column is already this size or smaller on its own. */
              isTownhouse && !introSplit ? "lg:max-w-[720px]" : ""
            }`}
            aria-label={`Enlarge ${project.title}`}
          >
            <SubjectImage
              data-design-id={designId.projectMedia(project.slug, project.media[0]?.id ?? "0")}
              data-design-kind="image"
              data-design-role="header"
              data-design-project={project.slug}
              src={heroSrc}
              alt={project.title}
              style={introTrial ? { aspectRatio: String(HERO_ASPECT[project.slug] ?? 1.5) } : undefined}
              className={`w-full h-auto object-cover group-hover:scale-[1.01] transition-transform duration-1000 ease-cinematic ${
                /* Field House's render is mostly sky (the building sits in
                   the bottom third of the frame) — center object-position,
                   the default, cropped a window that landed entirely in the
                   sky at the capped hero height below, so the building never
                   showed at all. Anchoring the crop to the bottom keeps the
                   building in frame first, cropping away from the sky
                   instead of through the subject. */
                isFieldHouse ? "object-bottom" : isPeopleAreThings ? "object-[50%_25%]" : ""
              } ${
                /* Full-width heroes render at whatever height their natural
                   aspect ratio produces at the page's content width — fine
                   at ordinary desktop widths, but on a very wide monitor
                   that width alone can push the image past 900-1000px tall,
                   reading as oversized rather than "prominent." Capped to a
                   share of the viewport's own height so it scales down on
                   short viewports too, instead of just wide ones. Portrait
                   heroes are deliberately tall-and-narrow already (that's
                   the point of that layout) so this is scoped to everyone
                   else. */
                isPortraitHero ? "" : "max-h-[75svh] md:max-h-[70svh]"
              } ${isYctiwy ? "animate-image-drift-up" : mood.enter}`}
            />
          </button>}
        </figure>
        )}

      </div>

      {/* Portrait heroes (Townhouse, Staging Aesthetics): description +
          MY ROLE / COLLABORATORS sits beside the image on a wide viewport,
          filling the space a tall hero leaves empty, and stacks below it on
          narrower ones — the grid this sits in (md:grid-cols-[8fr_5fr],
          above) collapses to a single column below md for free. Sized as a
          normal paragraph rather than stretched to match the hero's
          height — it reads as body copy, not a second headline. */}
      {introSplit && (
        /* Intro trial, split: the standard intro beside the portrait hero.
           Stacks below it (centered) under md, like the "center" layout.
           Positions and spacing: `.split-hero` in styles.css. */
        <>
          <aside className="split-text px-6 md:px-0 pt-4">
            <IntroHeader project={project} panel={!!panel} align="split" />
            {isTownhouse && (
              <div className={`split-gap ${introDescriptionGap}`}>
                <IntroBody project={project} credits={false} />
              </div>
            )}
          </aside>
          {!isTownhouse && (
            <div className={`split-description split-gap px-6 md:px-0 ${introDescriptionGap}`}>
              <IntroBody project={project} credits={false} />
            </div>
          )}
          <div className={`split-credits px-6 md:px-0 pb-14 md:pb-16 ${introDescriptionGap}`}>
            <ProjectCredits project={project} align="center" />
          </div>
        </>
      )}
      {isPortraitHero && !introSplit && (
        <aside className="px-6 md:px-0 pt-8 md:pt-14 pb-4 md:pb-0">
          <div>
            <p
              data-design-id={designId.projectDescription(project.slug)}
              data-design-kind="text"
              className="font-display font-light text-xl md:text-3xl leading-snug tracking-tight text-balance"
            >
              {italicizeTitles(project.description)}
            </p>
            <RoleAndCollaborators project={project} />
          </div>
        </aside>
      )}
      </div>
      </div>

      {/* YCTIWY, True West, Anne Frank — description + MY ROLE /
          COLLABORATORS below the hero, same compact centered info block as
          the other redesigned pages. Each project's existing atmospheric
          line (pullQuote, plus True West's dualityLines) is untouched and
          keeps rendering in its own existing spot farther down the page —
          only the top-of-page description slot changes here. */}
      {(isYctiwy || isTrueWest || isAnneFrank) && !introTrial && (
        <section className="px-6 md:px-12 lg:px-16 pt-6 md:pt-8 pb-2 md:pb-4 text-center">
          <RevealBlock>
            <p
              data-design-id={designId.projectDescription(project.slug)}
              data-design-kind="text"
              className="font-display font-light text-xl md:text-3xl leading-snug tracking-tight text-balance"
            >
              {italicizeTitles(project.description)}
            </p>
            <RoleAndCollaborators project={project} />
          </RevealBlock>
        </section>
      )}

      {/* TaB: Renaissance — closeup animation, directly under the hero.
          Presented as a moving image rather than an embedded video: no
          controls, no play badge, no poster affordance. It runs once when
          scrolled into view and then holds on its last frame, so for most of
          the time on screen it simply reads as a still. Clicking opens it in
          the lightbox like any other media on the page. */}
      {isTab && (
        <section className="px-6 md:px-12 lg:px-16 pt-2 md:pt-4 pb-4 md:pb-6">
          {/* A straight half-and-half split: the closeup animation fills the
              left half (just under half the page), the longer Bosch/
              marketing passage holds the right half on its own — the text
              column is a fixed half, not sized off the video. That passage
              used to be the back half of the top-of-page description; it's
              its own field now (extendedDescription) so it can sit here,
              beside the imagery it actually explains, without also being
              duplicated in the short intro above. */}
          {/* The animation is a tall portrait (1358×2066); at a full half
              column it ran a whole screen tall. Its width is capped so it
              stands about 55% of the viewport high (36svh wide × 1.52), and
              the passage beside it sits on its bottom edge — it describes
              the marketing materials the animation ends on. The two share the
              row half-and-half, meeting at the centre: the video pushed to the right
              of its half and the passage kept to 3–4 lines in the other, so wide screens
              don't leave it pinned to the left with empty space beside. */}
          <div className={`${ASSET_GROUP_CLASS} md:grid md:grid-cols-2 md:gap-10 lg:gap-16 md:items-end`}>
            <figure className="group">
              <button
                type="button"
                onClick={() => setLightbox(1)}
                className="mx-auto md:mr-0 block w-full max-w-[min(100%,36svh)] overflow-hidden bg-secondary"
                aria-label="Enlarge TaB closeup animation"
              >
                <InViewVideo
                  src="/tab-closeup-animation.mp4"
                  playOnce
                  className="w-full h-auto object-cover group-hover:scale-[1.01] transition-transform duration-700 ease-cinematic"
                />
              </button>
            </figure>

            <div className="mt-6 md:mt-0">
              <RevealBlock>
                <p className="body-statement md:max-w-[42rem] font-display font-light text-xl md:text-3xl leading-snug tracking-tight text-balance">
                  {italicizeTitles(project.extendedDescription)}
                </p>
              </RevealBlock>
            </div>
          </div>
        </section>
      )}

      {/* TaB: Renaissance — full-bleed graphic marking the black-to-white transition.
          The graphic's own bottom portion is solid white; whatever comes after this
          section should start white too, so the seam is hidden behind the graphic
          rather than appearing as a visible hard cut. */}
      {isTab && (
        <div className="w-full bg-black">
          {/* The artwork never rises into the top 110 of its 1080 units, so
              that strip only added black between the closeup animation and
              the graphic. The view window starts below it instead. */}
          <InlineAnimatedSvg
            src={tabAnimation}
            viewBox="0 110 1920 970"
            aspectRatio="1920 / 970"
            className="block w-full [&>svg]:block [&>svg]:w-full [&>svg]:h-auto"
          />
        </div>
      )}

      {/* Everything past the TaB transition graphic sits in a light region:
          that graphic's lower half is solid white, so the page is meant to
          stay white from there down. .light-zone redefines the theme tokens
          for this subtree, so the sections inside adapt without each needing
          its own light styling. A no-op on every other project — except
          Field House, which uses the same light theme for its whole body
          with no transition graphic (its hero sits above this point and
          stays on the site's usual dark chrome). */}
      <div className={isTab || isFieldHouse || isTownhouse ? "light-zone" : undefined}>

      {/* Field House — the project blurb sits directly under the hero image,
          at the same size and weight as the descriptive lines on True West /
          YCTIWU. Its own media[0] caption (which repeated this text with an
          "01 — " index) was dropped, and it's skipped in the generic
          description section below, so it shows here once. */}
      {isFieldHouse && !introTrial && (
        <section className="px-6 md:px-12 lg:px-16 pt-8 md:pt-10 pb-2 md:pb-4">
          <RevealBlock>
            <p
              data-design-id={designId.projectDescription(project.slug)}
              data-design-kind="text"
              className="font-display font-light text-xl md:text-3xl leading-snug text-balance text-center"
            >
              {italicizeTitles(project.description)}
            </p>
            <RoleAndCollaborators project={project} />
          </RevealBlock>
        </section>
      )}

      {/* Exchange Facility — only the first half of the description sits
          under the title; the model (full-bleed, directly below) is meant
          to be visible right away rather than sitting under a tall block of
          text. The second half moves below the model, just before the
          static renderings — see the block right before the media gallery.
          Skipped in the generic description+credits band further down so
          it doesn't repeat. */}
      {isExchange && !introTrial && (
        <section className="px-6 md:px-12 lg:px-16 pt-6 md:pt-8 pb-2 md:pb-4">
          <RevealBlock>
            <p
              data-design-id={designId.projectDescription(project.slug)}
              data-design-kind="text"
              className="font-display font-light text-base md:text-lg leading-snug tracking-tight text-balance max-w-2xl"
            >
              {splitAt(
                project.description,
                "The Exchange facility enables the systemic circulation",
              )[0]}
            </p>
            <RoleAndCollaborators project={project} />
          </RevealBlock>
        </section>
      )}
      {/* The closing half of the description now lives inside the model
          itself (the "Entire Facility" view's own bottom-left overlay)
          rather than a separate section here — removing that section
          brings the static renderings up sooner. */}
      {isExchange && !introTrial && (
        <ExchangeViewer
          description={
            splitAt(
              project.description,
              "The Exchange facility enables the systemic circulation",
            )[1]
          }
        />
      )}

      {/* TaB: Renaissance — the PINK FOUNTAIN technical drawing, directly under
          the transition animation where the page turns white. One image now
          (the two exported halves rejoined into tab-drawing-merged.jpg), so it
          reads and enlarges as a single sheet. */}
      {isTab && (
        <section className="px-6 md:px-12 lg:px-16 pt-4 md:pt-6 pb-8 md:pb-12">
          <figure className={`${ASSET_GROUP_CLASS} group`}>
            <button
              type="button"
              onClick={() => setLightbox(2)}
              className="block w-full"
              aria-label={`Enlarge ${project.media[2].caption}`}
            >
              <SubjectImage
                src={project.media[2].src} {...mediaDims(project.media[2].src)}
                alt={project.media[2].caption?.trim() || project.title}
                loading="lazy"
                className="w-full h-auto"
              />
            </button>
          </figure>
        </section>
      )}

      {/* Lollapalooza — record-player scroll-controlled 3D, full-bleed background
          with the project blurb pinned in the black space beside it (desktop). */}
      {isLollapalooza && (
        <div
          ref={recordScrubWrapperRef}
          className={`relative w-full lolla-bg ${recordStatic ? "" : "h-[400vh]"}`}
          data-record-player-section
          data-mode={recordStatic ? "static" : "animated"}
        >
          {/* svh, not vh: on a phone the sticky frame must fit the space that's
              actually visible with the address bar showing, or its bottom is cut
              off. vh measures the tall viewport the bar is hidden in. In the
              static layout it's just one screen, no runway to stick through. */}
          <div className={`record-player-frame ${recordStatic ? "relative" : "sticky top-0"} h-[100svh] w-full overflow-hidden`}>
            <RecordPlayerViewer
              wrapperRef={recordScrubWrapperRef}
              onProgress={updateRecordCaption}
              onModeChange={(mode) => setRecordWantsStatic(mode === "static")}
            />
            {/* The blurb, pinned inside the sticky frame so it holds its spot
                for the whole scrub; opacity is driven by scroll progress (see
                recordCaptionRef above) so it fades in just after the
                animation starts and then stays.

                Desktop (lg+) keeps the original side placement, in the black
                space beside the model's narrow column. Below that the model
                widens to fill the frame (see `.record-player-stage`'s mobile/
                tablet-portrait rules) to avoid leaving empty bands above and
                below it, which no longer leaves room beside it for text — so
                there the model's column is shortened instead to leave a
                dedicated band at the bottom of the frame, and the caption
                moves there with a scrim behind it for legibility over the
                model. */}
            <p
              ref={recordCaptionRef}
              style={{ opacity: 0 }}
              className="record-player-caption body-statement absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-6 pb-8 pt-16 font-display text-white lg:inset-x-auto lg:left-[60%] lg:top-[46%] lg:bottom-auto lg:max-w-[30rem] lg:-translate-y-1/2 lg:bg-none lg:px-0 lg:pb-0 lg:pt-0"
            >
              {italicizeTitles(project.extendedDescription)}
            </p>
          </div>
        </div>
      )}

      {/* Description + credits — skipped on portrait-hero pages, where both
          already appear in the column beside the hero, and on TaB, where both
          now sit up beside the closeup animation. Field House renders its
          blurb directly under the hero (above) and has no credits, so the
          whole band is skipped for it rather than sitting empty. Lollapalooza
          likewise: its blurb is pinned on the record-player animation and its
          credits sit up by the hero, so nothing is left for this band.
          Reshuffling has its own info block directly below the hero (above)
          now that it's no longer a portrait hero — skipped here too, or it
          would render twice. YCTIWY, True West and Anne Frank each have
          their own info block below the hero too now — skipped here for
          the same reason. */}
      {!introTrial && !isPortraitHero && !isTab && !isFieldHouse && !isLollapalooza && !isExchange && !isRagsToRiches && !isReshuffling && !isYctiwy && !isTrueWest && !isAnneFrank && (
      <section className="px-6 md:px-12 lg:px-16 py-6 md:py-8 grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-8">
          <RevealBlock>
            <p
              data-design-id={designId.projectDescription(project.slug)}
              data-design-kind="text"
              className="font-display font-light text-xl md:text-3xl leading-snug tracking-tight text-balance"
            >
              {italicizeTitles(project.description)}
            </p>
          </RevealBlock>
        </div>
        {/* Lollapalooza's credits render up beside the hero instead. */}
        {project.credits && project.credits.length > 0 && !isLollapalooza && (
          <RevealBlock className="md:col-span-4" delay={0.1}>
            <ul className="space-y-3">
              {project.credits.filter((c: Credit) => !c.hidden).map((c: Credit) => (
                <CreditRow key={c.role} slug={project.slug} credit={c} />
              ))}
            </ul>
          </RevealBlock>
        )}
      </section>
      )}

      {/* Rags to Riches — description + MY ROLE / COLLABORATORS below the
          hero, same compact info block as the other redesigned pages. The
          photo-op sentence that used to be the back half of this same
          description now moves to the blurb beside the honky-tonk photo
          directly below, where it's actually about the pictured image. */}
      {isRagsToRiches && !introTrial && (
        <section className="px-6 md:px-12 lg:px-16 pt-6 md:pt-8 pb-2 md:pb-4 text-center">
          <RevealBlock>
            <p
              data-design-id={designId.projectDescription(project.slug)}
              data-design-kind="text"
              className="font-display font-light text-xl md:text-3xl leading-snug tracking-tight text-balance"
            >
              {italicizeTitles(project.description)}
            </p>
            <RoleAndCollaborators project={project} />
          </RevealBlock>
        </section>
      )}

      {/* Rags to Riches — first blurb beside the honky-tonk photo op,
          directly under the hero. Only top padding on this and the next two
          sections — each pair used to carry both a bottom and a top padding,
          which stacked additively into a much looser rhythm than the rest
          of the page (48-64px at every boundary, three times in a row).
          md:items-center (not the default md:items-start) so the caption
          sits centered against the photo's height rather than pinned to
          its top edge. */}
      {isRagsToRiches && (
        <section className="px-6 md:px-12 lg:px-16 pt-6 md:pt-8">
          <div className={`${ASSET_GROUP_CLASS} grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 lg:gap-16 md:items-center`}>
            <RevealBlock>
              {/* Right-aligned from md up, against the photo it describes. */}
              <p className="body-statement font-display text-balance md:text-right">
                A photo op that nods to Nashville's honky-tonk culture,
                complete with an Opry-style ribbon microphone.
              </p>
            </RevealBlock>
            <RevealBlock delay={0.1}>
              <figure className="group">
                <button
                  type="button"
                  onClick={() => setLightbox(1)}
                  className="block w-full overflow-hidden bg-secondary"
                  aria-label={project.media[1].caption?.trim() || project.title}
                >
                  <SubjectImage
                    data-design-id={designId.projectMedia(project.slug, project.media[1].id ?? "1")}
                    data-design-kind="image"
                    src={project.media[1].src} {...mediaDims(project.media[1].src)}
                    alt={project.media[1].caption?.trim() || project.title}
                    loading="lazy"
                    className="w-full h-auto object-cover group-hover:scale-[1.01] transition-transform duration-700 ease-cinematic"
                  />
                </button>
              </figure>
            </RevealBlock>
          </div>
        </section>
      )}

      {/* Rags to Riches — Cash Cow (the smaller image) paired with the
          "luck and money" blurb beside it, ahead of the wide carnival photo
          now closing the page — Cash Cow used to sit after that closing
          image with this blurb stranded on its own between them. */}
      {isRagsToRiches && (
        <section className="px-6 md:px-12 lg:px-16 pt-6 md:pt-8">
          <div className={`${ASSET_GROUP_CLASS} grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 lg:gap-16 md:items-center`}>
            <RevealBlock>
              <figure className="group">
                <button
                  type="button"
                  onClick={() => setLightbox(2)}
                  className="block w-full overflow-hidden bg-secondary"
                  aria-label={project.media[2].caption?.trim() || project.title}
                >
                  <SubjectImage
                    data-design-id={designId.projectMedia(project.slug, project.media[2].id ?? "2")}
                    data-design-kind="image"
                    src={project.media[2].src} {...mediaDims(project.media[2].src)}
                    alt={project.media[2].caption?.trim() || project.title}
                    loading="lazy"
                    className="w-full h-auto object-cover group-hover:scale-[1.01] transition-transform duration-700 ease-cinematic"
                  />
                </button>
              </figure>
            </RevealBlock>
            <RevealBlock delay={0.1}>
              <p className="body-statement font-display font-light text-xl md:text-3xl leading-snug tracking-tight text-balance">
                At the "Rags to Riches" country carnival, every game revolves
                around luck and money. The main attraction: a blinged-out,
                Zoltar-inspired "Cash Cow" dispenses your financial fortunes.
              </p>
            </RevealBlock>
          </div>
        </section>
      )}

      {/* Rags to Riches — full-width closing image, now last on the page. */}
      {isRagsToRiches && (
        <section className="px-6 md:px-12 lg:px-16 pt-6 md:pt-8 pb-6 md:pb-8">
          <RevealBlock>
            <figure className={`group ${ASSET_GROUP_CLASS}`}>
              <button
                type="button"
                onClick={() => setLightbox(3)}
                className="block w-full overflow-hidden bg-secondary"
                aria-label={project.media[3].caption?.trim() || project.title}
              >
                <SubjectImage
                  data-design-id={designId.projectMedia(project.slug, project.media[3].id ?? "3")}
                  data-design-kind="image"
                  src={project.media[3].src} {...mediaDims(project.media[3].src)}
                  alt={project.media[3].caption?.trim() || project.title}
                  loading="lazy"
                  className="w-full h-auto object-cover group-hover:scale-[1.01] transition-transform duration-700 ease-cinematic"
                />
              </button>
            </figure>
          </RevealBlock>
        </section>
      )}

      {/* Pull quote — skipped on Anne Frank and YCTIWY, whose pullQuote
          instead sits in their own bespoke gallery layouts below (under the
          sketch / under the set photo). */}
      {project.pullQuote && !isAnneFrank && !isYctiwy && (
        <section
          className={`px-6 md:px-12 lg:px-16 ${
            /* True West runs this straight into the image trio below it, so
               the quote reads as their caption rather than a stranded line
               with a screen of black under it. */
            isTrueWest ? "pt-8 md:pt-10 pb-2 md:pb-3" : "py-8 md:py-10"
          }`}
        >
          <RevealBlock>
            <blockquote
              data-design-id={designId.projectPullQuote(project.slug)}
              data-design-kind="text"
              className={`${ASSET_GROUP_CLASS} body-statement font-display text-balance`}
            >
              {italicizeTitles(project.pullQuote)}
            </blockquote>
          </RevealBlock>
        </section>
      )}

      {/* Special: True West — dual-world comparison + plan diagrams */}
      {isTrueWest && (
        <>
          <section className="px-6 md:px-12 lg:px-16 pt-3 md:pt-4 pb-6 md:pb-8">
            <div className={`${ASSET_GROUP_CLASS} grid grid-cols-1 md:grid-cols-[55fr_45fr] gap-3 md:gap-4`}>
              <figure className="group h-full animate-slide-from-left">
                <button
                  type="button"
                  onClick={() => setLightbox(1)}
                  className="block h-full w-full overflow-hidden bg-secondary"
                  aria-label={project.media[1].caption?.trim() || "True West — second act"}
                >
                  <SubjectImage
                    data-design-id={designId.projectMedia(project.slug, project.media[1].id ?? "1")}
                    data-design-kind="image"
                    src={project.media[1].src} {...mediaDims(project.media[1].src)}
                    alt={project.media[1].caption?.trim() || project.title}
                    loading="lazy"
                    className="h-full w-full object-cover group-hover:scale-[1.01] transition-transform duration-700 ease-cinematic"
                  />
                </button>
              </figure>

              <div className="flex flex-col">
                <figure className="group animate-slide-from-right">
                  <button
                    type="button"
                    onClick={() => setLightbox(2)}
                    className="block w-full overflow-hidden bg-secondary"
                    aria-label={project.media[2].caption?.trim() || "Rendered model study"}
                  >
                    <SubjectImage
                      data-design-id={designId.projectMedia(project.slug, project.media[2].id ?? "2")}
                      data-design-kind="image"
                      src={project.media[2].src} {...mediaDims(project.media[2].src)}
                      alt={project.media[2].caption?.trim() || project.title}
                      loading="lazy"
                      className="w-full h-auto object-cover group-hover:scale-[1.01] transition-transform duration-700 ease-cinematic"
                    />
                  </button>
                </figure>
                <figure className="group animate-slide-from-right" style={{ animationDelay: "0.15s" }}>
                  <button
                    type="button"
                    onClick={() => setLightbox(3)}
                    className="block w-full overflow-hidden bg-secondary"
                    aria-label={project.media[3].caption?.trim() || "Rendered model study"}
                  >
                    <SubjectImage
                      data-design-id={designId.projectMedia(project.slug, project.media[3].id ?? "3")}
                      data-design-kind="image"
                      src={project.media[3].src} {...mediaDims(project.media[3].src)}
                      alt={project.media[3].caption?.trim() || project.title}
                      loading="lazy"
                      className="w-full h-auto object-cover group-hover:scale-[1.01] transition-transform duration-700 ease-cinematic"
                    />
                  </button>
                </figure>
              </div>
            </div>

          </section>

          <section className="px-6 md:px-12 lg:px-16 pt-4 md:pt-6 pb-8 md:pb-10">
            {project.dualityLines && (
              /* The two worlds, each above its own half of the groundplan:
                 Suburbia (dualityLines[1]) starts where the left Pantone
                 swatch starts, Wild West (dualityLines[0]) where the right
                 one does — 0% and 951/2048 = 46.4355% of the drawing, per
                 true-west-groundplan.css. Same box as the drawing below, so
                 the percentages line up at every width. Stacked on phones. */
              /* Wild West sits in the next row, so it starts on the line
                 right after Suburbia's last line ("…greenery.") — wherever
                 that wraps — while keeping its rightward start. */
              <div className={`${ASSET_GROUP_CLASS} mb-6 md:mb-8 grid grid-cols-1 gap-3 md:grid-cols-[46.4355%_1fr] md:gap-0`}>
                <p className="body-statement font-display text-pretty md:col-start-1 md:row-start-1 md:pr-[6%]">{italicizeTitles(project.dualityLines[1])}</p>
                <p className="body-statement font-display text-pretty md:col-start-2 md:row-start-2 md:pr-[6%]">{italicizeTitles(project.dualityLines[0])}</p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setLightbox(4)}
              className={`${ASSET_GROUP_CLASS} block text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4`}
              aria-label="Enlarge Suburbia and Wild West groundplan comparison"
            >
              <TrueWestGroundplan />
            </button>
          </section>
        </>
      )}


      {/* Special: Staging Aesthetics — native video + philosophy cards + tilted layout */}
      {isStaging && (
        <>
          {/* The physical-model video, then the Kennedy Center passage right
              after it — was rendering the other way around (`project.video`
              here was always undefined, a leftover from before this video
              lived in `project.media`; the real clip actually rendered much
              further down, inside the generic gallery, well after this
              description). Pulling the real video up into its own section
              here, ahead of the description, puts them in the intended
              order without duplicating the clip (it's `hidden` in
              `project.media` now, so the generic gallery below skips it). */}
          {(() => {
            const videoIndex = project.media.findIndex((m) => m.id === "staging-model-video");
            const video = videoIndex === -1 ? null : project.media[videoIndex];
            return video ? (
              /* Centered, and a bit bigger than the first pass at this —
                 that landed too small on a wide monitor. Still capped
                 rather than full-bleed (the hero photo above already reads
                 as too large edge-to-edge with a lot of negative space —
                 separate issue, image's own problem to fix later). The
                 description below is deliberately its own, wider max-width
                 rather than matching the video's: at the video's narrower
                 width the Kennedy Center passage was wrapping into a tall,
                 cramped column instead of reading as a normal paragraph.
                 Cut pt-16/24 down to pt-4/6: that was on top of the
                 description-block above already ending in its own padding,
                 which is what stacked into an oversized gap before the
                 video ever showed up. */
              <section className="px-6 md:px-12 lg:px-16 pt-4 md:pt-6 pb-16 md:pb-24">
                <div className={ASSET_GROUP_CLASS}>
                  {/* A silent, looping, autoplaying-on-scroll moving image with
                      no frame around it. Hover brings up a thin scrub bar and
                      a play/pause mark (fading away again after); clicking
                      the footage opens it, with sound, in the lightbox. */}
                  <figure>
                    <HoverScrubVideo
                      src={video.src}
                      onOpen={() => setLightbox(videoIndex)}
                      label={`Enlarge ${project.title} video`}
                    />
                  </figure>
                  {video.caption && (
                    <p className="mt-1.5 font-display text-[12px] font-extralight uppercase leading-normal tracking-[0.12em] text-foreground/55 md:text-[13px] text-center">
                      {italicizeTitles(video.caption)}
                    </p>
                  )}
                </div>
                {project.extendedDescription && (
                  <RevealBlock>
                    <p
                      data-design-kind="text"
                      className={`${ASSET_GROUP_CLASS} body-statement mt-6 md:mt-[45px] lg:mt-8 font-display text-balance text-center`}
                    >
                      {italicizeTitles(project.extendedDescription)}
                    </p>
                  </RevealBlock>
                )}
              </section>
            ) : null;
          })()}

          {project.philosophyCards && (
            <section className="px-6 md:px-12 lg:px-16 py-20 md:py-28">
              <p className="text-[10px] tracking-[0.3em] uppercase text-foreground/50 mb-4">
                Time / Space
              </p>
              <h2 className="font-display font-black uppercase tracking-tight text-3xl md:text-5xl mb-12">
                Five projected aesthetics
              </h2>
              <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {project.philosophyCards.map((c: PhilosophyCard, i: number) => (
                  <li
                    key={c.title}
                    className="relative rounded-md border border-border bg-background/40 p-6 md:p-7 animate-twitch"
                    style={{
                      transform: `rotate(${(i % 2 === 0 ? -1 : 1) * (1 + (i % 3) * 0.4)}deg)`,
                      animationDelay: `${i * 0.6}s`,
                    }}
                  >
                    <p className="text-[10px] tracking-[0.3em] uppercase text-accent mb-3">
                      0{i + 1}
                    </p>
                    <h3 className="font-display font-black uppercase tracking-tight text-2xl md:text-3xl mb-4">
                      {c.title}
                    </h3>
                    <p className="text-[10px] tracking-[0.3em] uppercase text-foreground/50 mb-1">
                      Time
                    </p>
                    <p className="text-sm text-foreground/80 mb-4">{c.time}</p>
                    <p className="text-[10px] tracking-[0.3em] uppercase text-foreground/50 mb-1">
                      Space
                    </p>
                    <p className="text-sm text-foreground/80">{c.space}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {/* Media gallery */}
      {/* Townhouse — the longer passage sits under the 3D model, centered
          on the page like Staging's under its video (Reid, Dec 27). The small
          pull-up cancels the empty hint line under the view buttons, so the
          passage has equal space above and below. */}
      {isTownhouse && <TownhouseViewer />}
      {isTownhouse && project.extendedDescription && (
        <section className="px-6 md:px-12 lg:px-16 -mt-2 md:-mt-[9px] pb-8 md:pb-10">
          <RevealBlock>
            <p
              data-design-kind="text"
              className={`${ASSET_GROUP_CLASS} body-statement font-display text-balance text-center`}
            >
              {italicizeTitles(project.extendedDescription)}
            </p>
          </RevealBlock>
        </section>
      )}
      {isLollapalooza && <LollaViewer />}
      {/* People Are Things — model study, production photos + blurb, then the drawing row. */}
      {isPeopleAreThings && <PeopleModelFrame />}
      {isPeopleAreThings && <PeopleProductionPair blurb={project.extendedDescription} />}
      {isPeopleAreThings && <PeopleDrawingStrip />}
      {/* Skipped where every media item already appears in a bespoke layout
          above, which would otherwise repeat the whole set — and, for the
          default (non-bespoke) branch, where there's simply nothing left in
          `galleryMedia` to show, so the section doesn't sit there as an
          empty band of padding. Reshuffling's two painted-backdrop stills
          flow through this default branch now that it's a portrait hero
          again (media[0], the same photo as the hero, is hidden so it
          doesn't repeat). */}
      {!isTrueWest && (isAnneFrank || isYctiwy || isTownhouse || galleryMedia.length > 0) && (
      /* YCTIWU: no top padding, and pulled up a further 24px from md — its
         images follow the credits closely (56px at desktop). */
      <section className={`px-6 md:px-12 lg:px-16 ${isYctiwy ? "pb-8 md:-mt-6 md:pb-10" : "py-8 md:py-10"}`}>
        {/* Every layout in this section keeps to the shared asset footprint. */}
        <div className={ASSET_GROUP_CLASS}>
        {isAnneFrank ? (
          /* Anne Frank layout, per the supplied reference:
             upper band — conceptual sketch left (sitting higher), kitchen
             closeup right (dropped lower). Lower band — the two technical
             drawings side by side, each independently clickable but sharing
             a row so they read as a matched pair. The caption that used to
             sit under the sketch (the same text as the old description) now
             lives in `pullQuote`, rendered once via the shared pull-quote
             section instead of duplicated here. */
          <div className="space-y-10 md:space-y-16">
            {/* Back to an even split — the wider 5fr/9fr run made the photo
                read too large against the sketch. Sketch and photo still
                fade in from opposite sides (RevealBlock's `from` prop) on
                scroll into view; only the column proportions changed. */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10 lg:gap-14 md:items-start">
              {/* Left: sketch, then the pull-quote beneath it. Nudged down a
                  bit more than the old md:pt-4 — the description + MY ROLE /
                  COLLABORATORS block above it (in its own separate section)
                  was landing close enough to the sketch's top edge that a
                  two-line collaborators credit touched or overlapped the
                  drawing. Scoped to this column only, so the kitchen photo
                  and the technical drawings below keep their existing
                  spacing exactly as it was. */}
              <div className="relative z-10 pt-4 md:pt-14 lg:pt-16">
                <RevealBlock from="left">
                  {/* The sketch file is trimmed to the drawing itself
                      (anne-frank-sketch-trim.png, 2026-10-13): no empty
                      strip on the left, so the drawing fills the column and
                      its left edge sits on the content margin. The top margin
                      still holds its old spot (18%, plus the old Design-Mode
                      pull from md up); below it, only a normal gap to the
                      quote — the old 16.5% spacer read as dead black space. */}
                  <figure className="group mt-[18%] md:mt-[calc(18%-207px)]">
                    <button
                      type="button"
                      onClick={() => setLightbox(1)}
                      className="block w-full overflow-hidden"
                      aria-label={project.media[1].caption?.trim() || "Conceptual sketch"}
                    >
                      <SubjectImage
                        data-design-id={designId.projectMedia(project.slug, project.media[1].id ?? "1")}
                        data-design-kind="image"
                        src={project.media[1].src} {...mediaDims(project.media[1].src)}
                        alt={project.media[1].caption?.trim() || project.title}
                        loading="lazy"
                        className="w-full h-auto object-contain group-hover:scale-[1.01] transition-transform duration-700 ease-cinematic"
                      />
                    </button>
                  </figure>
                </RevealBlock>
                {project.pullQuote && (
                  <RevealBlock>
                    <p
                      data-design-id={designId.projectPullQuote(project.slug)}
                      data-design-kind="text"
                      className="body-statement mt-8 md:mt-12 font-display font-light text-xl md:text-3xl leading-snug tracking-tight text-balance text-foreground/85 text-center"
                    >
                      {italicizeTitles(project.pullQuote)}
                    </p>
                  </RevealBlock>
                )}
              </div>

              {/* Right: kitchen closeup, dropped lower than the sketch. From
                  md up it's ~16% wider than its column, growing leftward
                  under the "rawness…" blurb — the photo's top-left corner is
                  black, so the white text still reads over it (the left
                  column sits above it, z-10). */}
              <RevealBlock from="right" className="relative z-0 md:mt-24 md:-ml-[16%] lg:mt-32">
                <figure className="group">
                  <button
                    type="button"
                    onClick={() => setLightbox(2)}
                    className="block w-full overflow-hidden bg-secondary"
                    aria-label={project.media[2].caption?.trim() || "Set closeup"}
                  >
                    <SubjectImage
                      data-design-id={designId.projectMedia(project.slug, project.media[2].id ?? "2")}
                      data-design-kind="image"
                      src={project.media[2].src} {...mediaDims(project.media[2].src)}
                      alt={project.media[2].caption?.trim() || project.title}
                      loading="lazy"
                      className="w-full h-auto object-cover group-hover:scale-[1.01] transition-transform duration-700 ease-cinematic"
                    />
                  </button>
                </figure>
              </RevealBlock>
            </div>

            {/* Technical drawings — separate images so each opens on its own,
                in one row at a shared height: each takes its own width ÷
                height share of the row, so the two come out exactly as tall
                (their ratios differ, 1.97 vs 2.09) and their captions line
                up. Whole drawings, nothing cropped. Stacked on phones. */}
            <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-10">
              {[3, 4].map((idx) => {
                const { width = 2, height = 1 } = mediaDims(project.media[idx].src);
                return (
                <figure key={idx} className="group min-w-0 md:basis-0" style={{ flexGrow: width / height }}>
                  <button
                    type="button"
                    onClick={() => setLightbox(idx)}
                    className="block w-full overflow-hidden"
                    aria-label={project.media[idx].caption?.trim() || `Technical drawing ${idx - 2}`}
                  >
                    <SubjectImage
                      data-design-id={designId.projectMedia(project.slug, project.media[idx].id ?? String(idx))}
                      data-design-kind="image"
                      src={project.media[idx].src} {...mediaDims(project.media[idx].src)}
                      alt={project.media[idx].caption?.trim() || project.title}
                      loading="lazy"
                      className="w-full h-auto object-contain animate-image-fade group-hover:scale-[1.01] transition-transform duration-700 ease-cinematic"
                    />
                  </button>
                  {/* Scenic groundplan (left) / scenic elevation (right) —
                      the site's standard gallery caption treatment. */}
                  {project.media[idx].caption && (
                    <figcaption
                      data-design-id={designId.projectMediaCaption(project.slug, project.media[idx].id ?? String(idx))}
                      data-design-kind="text"
                      className="mt-1.5 font-display text-[12px] font-extralight uppercase leading-normal tracking-[0.12em] text-foreground/55 md:text-[13px] text-right"
                    >
                      {italicizeTitles(project.media[idx].caption)}
                    </figcaption>
                  )}
                </figure>
                );
              })}
            </div>
          </div>
        ) : isYctiwy ? (
          // Custom YCTIWU layout. Top row: the set photo (left) beside the
          // sketch with the "Slanted walls…" blurb under it (right) — the
          // right column stretches to the photo's height and centres the
          // sketch + blurb pair in it (equal space above and below; the blurb
          // text centred in the column). Below, centred under the
          // pair: the technical drawing. Sketch + drawing are cropped display
          // copies (see display-copies.ts); the lightbox opens the originals.
          <div className="space-y-3 md:space-y-0">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
            {/* Left: the set photo. */}
            {!project.media[1]?.hidden && (
            <figure className="group">
              <button
                type="button"
                onClick={() => setLightbox(1)}
                className="block w-full overflow-hidden bg-secondary"
                aria-label={project.media[1].caption?.trim() || "Enlarge the set closeup"}
              >
                <SubjectImage
                  data-design-id={designId.projectMedia(project.slug, project.media[1].id ?? "1")}
                  data-design-kind="image"
                  src={project.media[1].src} {...mediaDims(project.media[1].src)}
                  alt={project.media[1].caption?.trim() || project.title}
                  loading="lazy"
                  className="w-full h-auto object-cover animate-image-fade group-hover:scale-[1.01] transition-transform duration-700 ease-cinematic"
                />
              </button>
              {/* Only when there's text — an empty caption still added its
                  margin under the photo and threw off the bottom alignment. */}
              {project.media[1].caption?.trim() && (
              <figcaption
                data-design-id={designId.projectMediaCaption(project.slug, project.media[1].id ?? "1")}
                data-design-kind="text"
                className="mt-1.5 font-display text-[12px] font-extralight uppercase leading-normal tracking-[0.12em] text-foreground/55 md:text-[13px]"
              >
                {italicizeTitles(project.media[1].caption)}
              </figcaption>
              )}
            </figure>
            )}

            {/* Right: the sketch and the blurb under it, centred together in
                the column — the space above the sketch equals the space
                below the blurb's last line, both measured against the photo. */}
            <div className="flex flex-col gap-4 md:justify-center md:gap-8">
              {!project.media[2]?.hidden && (
              <div>
              <figure className="group w-full">
                <button
                  type="button"
                  onClick={() => setLightbox(2)}
                  className="block w-full overflow-hidden bg-black"
                  aria-label={project.media[2].caption?.trim() || "Sketch"}
                >
                  <SubjectImage
                    data-design-id={designId.projectMedia(project.slug, project.media[2].id ?? "2")}
                    data-design-kind="image"
                    src={displayCopy(project.media[2].src)} {...mediaDims(displayCopy(project.media[2].src))}
                    alt={project.media[2].caption?.trim() || project.title}
                    loading="lazy"
                    className="w-full h-auto object-contain animate-image-fade group-hover:scale-[1.01] transition-transform duration-700 ease-cinematic"
                  />
                </button>
              </figure>
              </div>
              )}
              {project.pullQuote && (
                <RevealBlock>
                  <p
                    data-design-id={designId.projectPullQuote(project.slug)}
                    data-design-kind="text"
                    className="body-statement font-display text-pretty text-center"
                  >
                    {italicizeTitles(project.pullQuote)}
                  </p>
                </RevealBlock>
              )}
            </div>
          </div>

          {/* The technical drawing, centred under the pair, with the same
              56px of visible space above it as there is between the credits
              and the pair. Its display copy keeps a black margin of 58/1554
              of its width over the artwork (≈3.17% of the column at 85%
              width), so the gap is 56px less that — exact at every width. */}
          {!project.media[3]?.hidden && (
          <figure className="group mx-auto md:!mt-[calc(56px-3.17%)] md:w-[85%]">
            <button
              type="button"
              onClick={() => setLightbox(3)}
              className="block w-full overflow-hidden bg-black"
              aria-label={project.media[3].caption?.trim() || "Drawing"}
            >
              <SubjectImage
                data-design-id={designId.projectMedia(project.slug, project.media[3].id ?? "3")}
                data-design-kind="image"
                src={displayCopy(project.media[3].src)} {...mediaDims(displayCopy(project.media[3].src))}
                alt={project.media[3].caption?.trim() || project.title}
                loading="lazy"
                className="w-full h-auto object-contain animate-image-fade group-hover:scale-[1.01] transition-transform duration-700 ease-cinematic"
              />
            </button>
          </figure>
          )}
          </div>
        ) : isTownhouse ? (
          // Custom Townhouse layout (its longer passage now sits above the
          // 3D model, further up): the axonometric upright on the left, the three renders stacked
          // as a column on the right — nothing else follows it. The axon is
          // shown at its own natural proportions (w-full h-auto, no
          // object-cover and no fixed aspect-ratio box), so it can never be
          // cropped whatever the file's real dimensions. The 19/10 column
          // split is tuned so the portrait axon renders about as tall as the
          // three stacked squares beside it — it fills the row rather than
          // ending short and leaving black beside the lower renders.
          // items-start keeps both columns starting on the same line.
          <>
          <div className="grid grid-cols-1 md:grid-cols-[19fr_10fr] gap-6 md:gap-10 md:items-start">
            {!project.media[0]?.hidden && (
              <figure className="group overflow-hidden lg:mt-[150px]">
                <button
                  type="button"
                  onClick={() => setLightbox(0)}
                  className="block w-full"
                  aria-label={project.media[0].caption?.trim() || "Axonometric"}
                >
                  <SubjectImage
                    data-design-id={designId.projectMedia(project.slug, project.media[0].id ?? "0")}
                    data-design-kind="image"
                    src={project.media[0].src} {...mediaDims(project.media[0].src)}
                    alt={project.media[0].caption?.trim() || project.title}
                    loading="lazy"
                    /* Real desktop only (lg+): the axon runs narrower than its
                       column and nudged slightly, a composition tuned at wide
                       viewports. A Design Mode edit used to apply this from
                       768px up — the same threshold tablet shares with real
                       desktop — so the tablet-width column (much narrower
                       than what this was tuned against) got the same 150px
                       drop and 66% shrink and the axon read as missing,
                       stranded well below the renders beside it. lg-gating it
                       here, the way the TaB hero's stray offset was fixed,
                       keeps tablet at its natural full-width/no-shift layout. */
                    className="w-full h-auto lg:w-[66%] lg:translate-x-[2px] lg:-translate-y-[10px] group-hover:scale-[1.03] transition-transform duration-700 ease-cinematic"
                  />
                </button>
              </figure>
            )}

            {/* Squares fill their column's own width exactly (no inner
                max-width) so there's no blank margin between the two
                columns beyond the grid gap itself. */}
            <div className="flex flex-col gap-4 md:gap-6">
              {[1, 2, 3].map(
                (idx) =>
                  !project.media[idx]?.hidden && (
                    <figure key={idx} className="group">
                      <button
                        type="button"
                        onClick={() => setLightbox(idx)}
                        className="block w-full aspect-square overflow-hidden bg-secondary"
                        aria-label={project.media[idx].caption?.trim() || `Render ${idx}`}
                      >
                        <SubjectImage
                          data-design-id={designId.projectMedia(project.slug, project.media[idx].id ?? String(idx))}
                          data-design-kind="image"
                          src={project.media[idx].src} {...mediaDims(project.media[idx].src)}
                          alt={project.media[idx].caption?.trim() || project.title}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-700 ease-cinematic"
                        />
                      </button>
                      {project.media[idx].caption && (
                        <figcaption
                          data-design-id={designId.projectMediaCaption(project.slug, project.media[idx].id ?? String(idx))}
                          data-design-kind="text"
                          /* Townhouse only: one step smaller and Regular rather
                             than ExtraLight, so the captions read cleanly on
                             this page's white background. */
                          className="mt-1.5 font-display text-[11px] font-normal uppercase leading-normal tracking-[0.12em] text-foreground/55 md:text-[12px] text-right"
                        >
                          {italicizeTitles(project.media[idx].caption)}
                        </figcaption>
                      )}
                    </figure>
                  ),
              )}
            </div>
          </div>
          </>
        ) : galleryMedia.length === 0 ? null : (
          // grid-cols-2 lets a "half" item's md:col-span-1 sit next to
          // another half item automatically (standard grid auto-flow) while
          // a "full" item's md:col-span-2 takes the whole row — no manual
          // pairing logic needed, and every hand-authored item (no `layout`
          // set, treated as full) renders exactly as before.
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
            {galleryMedia.map(({ item: m, index: i }, pos) => {
              const mediaId = designId.projectMedia(project.slug, m.id!);
              const isolatable = !NOT_ISOLATABLE_MEDIA.has(m.id ?? "");
              const isHalf = m.layout === "half";
              const role = m.addedByDesignMode ? (isHalf ? "half-width image" : "full-width image") : "gallery image";
              const mediaEl =
                m.type === "video" ? (
                  <video
                    data-design-id={mediaId}
                    data-design-kind="image"
                    data-design-role={role}
                    data-design-project={project.slug}
                    data-design-layout={m.layout ?? "full"}
                    data-design-added={m.addedByDesignMode ? "1" : undefined}
                    data-design-link={m.link}
                    data-design-media-id={m.addedByDesignMode ? m.id : undefined}
                    data-design-caption={m.caption}
                    src={m.src}
                    muted
                    loop
                    playsInline
                    autoPlay
                    className="w-full h-auto object-cover"
                  />
                ) : (
                  <SubjectImage
                    data-design-id={mediaId}
                    data-design-kind="image"
                    data-design-role={role}
                    data-design-project={project.slug}
                    data-design-layout={m.layout ?? "full"}
                    data-design-added={m.addedByDesignMode ? "1" : undefined}
                    data-design-link={m.link}
                    data-design-media-id={m.addedByDesignMode ? m.id : undefined}
                    data-design-caption={m.caption}
                    data-design-decorative={m.decorative ? "1" : undefined}
                    src={m.src} {...mediaDims(m.src)}
                    alt={m.decorative ? "" : (m.alt?.trim() || m.caption?.trim() || project.title)}
                    loading="lazy"
                    className={`block w-full h-auto object-cover ${PAIR_ASPECT[m.id ?? ""] ?? ""} ${
                      isolatable ? "group-hover:scale-[1.01] transition-transform duration-700 ease-cinematic" : ""
                    }`}
                  />
                );
              return (
                <Fragment key={m.id}>
                {m.sectionLabel && (
                  /* Full-width row; the negative margin cancels the grid gap
                     so the label sits the same distance above its images as
                     the "Physical Models" label does. A label partway down
                     the gallery opens a new group, so it gets the same extra
                     space above it as the physical-models row. */
                  <div className={`md:col-span-2 -mb-3 md:-mb-4 ${pos > 0 ? "mt-3 md:mt-10" : ""}`}>
                    <p className={ASSET_LABEL_CLASS}>{m.sectionLabel}</p>
                  </div>
                )}
                <figure
                  className={`group ${CROP_SPACING[m.id ?? ""] ?? ""} ${isHalf ? "md:col-span-1" : "md:col-span-2"} ${
                    isStaging ? `transform ${i % 2 === 0 ? "-rotate-1" : "rotate-1"}` : ""
                  }`}
                >
                  {/* A link makes the media clickable to navigate instead of
                      opening the lightbox — never both, since an anchor
                      can't legally wrap another interactive control. Design
                      Mode's own click handling still takes over during
                      Content/Arrange, so a link never fights selection while
                      editing. */}
                  {m.link ? (
                    <a href={m.link} className="block w-full overflow-hidden bg-secondary">
                      {mediaEl}
                    </a>
                  ) : !isolatable ? (
                    <div className="block w-full overflow-hidden bg-secondary">{mediaEl}</div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setLightbox(i)}
                      className="block w-full overflow-hidden bg-secondary"
                      aria-label={m.caption?.trim() || `Media ${i + 1}`}
                    >
                      {mediaEl}
                    </button>
                  )}
                  {m.caption && (
                    <figcaption
                      className={`mt-1.5 font-display text-[12px] font-extralight uppercase leading-normal tracking-[0.12em] text-foreground/55 md:text-[13px] ${
                        // Field House and Exchange match the plain, un-numbered,
                        // right-aligned caption style established on Townhouse —
                        // the numbered "01 — " prefix is this generic gallery's
                        // own default, not something every project should carry.
                        // Reshuffling's "SCENE 1/2" captions number themselves.
                        isFieldHouse || isExchange || isReshuffling ? "text-right" : ""
                      }`}
                    >
                      {!m.addedByDesignMode && !isFieldHouse && !isExchange && !isReshuffling && `${String(i + 1).padStart(2, "0")} — `}
                      <span
                        data-design-id={designId.projectMediaCaption(project.slug, m.id!)}
                        data-design-kind="text"
                      >
                        {italicizeTitles(m.caption)}
                      </span>
                    </figcaption>
                  )}
                </figure>
                {isExchange && m.id === EXCHANGE_MODEL_ROW_AFTER && (
                  <ExchangeModelRow onOpen={() => setLightbox(lightboxMedia.findIndex((x) => x.src === EXCHANGE_MODELS_LIGHTBOX))} />
                )}
                {isFieldHouse && m.src === FIELDHOUSE_MODEL_ROW_AFTER && (
                  <ExchangeModelRow fieldhouse onOpen={(n) => setLightbox(lightboxMedia.findIndex((x) => x.src === FIELDHOUSE_MODEL_PHOTOS[n].src))} />
                )}
                </Fragment>
              );
            })}
          </div>
        )}
        </div>
      </section>
      )}


      {isLollapalooza && lollapaloozaDraftingMedia.length > 0 && (
        <section className="px-6 md:px-12 lg:px-16 pt-10">
          <DrawingCarousel slug={project.slug} items={lollapaloozaDraftingMedia} />
        </section>
      )}

      {/* Lollapalooza — closing beat. Real event photography from Club
          Magenta, shown one at a time: the spring-slide carousel on desktop,
          the plain swipe carousel on mobile. Mixed portrait/landscape, each
          at its own aspect ratio and centred so the page's black frames it.
          Tapping a photo opens the shared lightbox; the drafting sheets above
          don't, since there's nothing extra to see.

          Off (SHOW_LOLLAPALOOZA_PHOTO_CAROUSEL) — the scrolling band up by the
          title carries these same photos now. */}
      {SHOW_LOLLAPALOOZA_PHOTO_CAROUSEL && isLollapalooza && lollapaloozaGalleryMedia.length > 0 && (
        <section className="px-6 md:px-12 lg:px-16 pb-12">
          <div className="md:hidden">
            <SwipeGallery
              slug={project.slug}
              items={lollapaloozaGalleryMedia}
              onOpen={setLightbox}
              slideClassName="overflow-hidden bg-secondary"
            />
          </div>

          <div className="hidden md:block">
            <FramerCarousel
              className="mx-auto max-w-[1200px]"
              count={lollapaloozaGalleryMedia.length}
              thumbnails={lollapaloozaGalleryMedia.map(({ item }) => item.src)}
              renderSlide={(i, ctrl) => {
                const { item: m, index } = lollapaloozaGalleryMedia[i];
                return (
                  <div className="flex w-full justify-center py-8">
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setLightbox(index)}
                        aria-label={m.caption?.trim() || "Open photo"}
                        className="block overflow-hidden bg-secondary shadow-lg transition-transform duration-300 hover:scale-[1.01]"
                      >
                        <SubjectImage
                          data-design-id={designId.projectMedia(project.slug, m.id!)}
                          data-design-kind="image"
                          src={m.src} {...mediaDims(m.src)}
                          alt={m.caption?.trim() || project.title}
                          loading="lazy"
                          className="block max-h-[74vh] w-auto max-w-[min(1000px,84vw)] object-contain"
                        />
                      </button>
                      {ctrl.isActive && (
                        <>
                          <button
                            type="button"
                            onClick={ctrl.goPrev}
                            disabled={ctrl.isFirst}
                            aria-label="Previous photo"
                            className="nav-arrow absolute right-full top-1/2 mr-3 h-10 w-10 -translate-y-1/2 disabled:pointer-events-none disabled:opacity-30"
                          >
                            <NavChevron dir="prev" />
                          </button>
                          <button
                            type="button"
                            onClick={ctrl.goNext}
                            disabled={ctrl.isLast}
                            aria-label="Next photo"
                            className="nav-arrow absolute left-full top-1/2 ml-3 h-10 w-10 -translate-y-1/2 disabled:pointer-events-none disabled:opacity-30"
                          >
                            <NavChevron dir="next" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              }}
            />
          </div>
        </section>
      )}

      </div>{/* end light-zone */}

      {/* The old "Return to All Projects" / "Next [project]" block used to
          sit right here, directly above the flowing all-projects list
          below — two different "browse everything else" navigations
          stacked back to back, which read as a mistake rather than two
          intentional features (worse on mobile, where they're close enough
          together to look like a duplicated section). The flowing list
          already closes with "All Projects" and includes every other
          project by name, so it alone covers what the removed block did;
          removed rather than kept as a redundant duplicate. */}

      {/* Every other project, as a flowing block of titles — the pattern on
          brycrasch.com/jack at the foot of each project page. The point is
          exactly what Reid asked for: someone who scrolls to the end of one
          project lands on more ways to keep browsing instead of a dead stop,
          so they keep moving through the site rather than leaving it. Gray
          by default, full white on hover (this site's --foreground, not
          Bry's own styling — only the behavior is borrowed), thin weight to
          match the "| creative designer" tagline rather than the bold
          headings elsewhere on the page. A "|" between each title (same
          mark as the tagline's) rather than a bare gap, so two adjacent
          titles don't visually run together into one phrase. "All Projects"
          ends the list — no separate discipline-filter pills here, just
          the names, in the same wording as the "← All Projects" link above.
          Kept outside the light-zone div above so it always reads on the
          dark theme.

          Unlike the Back/Next section above, this one is NOT suppressed in
          the panel — the panel is desktop-only, so this is the one place
          most visitors actually reach the end of a project, and hiding it
          there meant almost nobody ever saw it. `target="_top"` (same escape
          hatch the hub-tag pill above uses) breaks each link out of the
          iframe so it navigates the real window instead of nesting a page
          inside the panel already open one level up.

          From inside the panel, a project link goes to `/?project=<slug>` —
          the same search param the homepage grid uses to open the panel —
          rather than straight to `/work/$hub/$slug`. Landing on the bare
          full page there was the actual bug reported: it swapped the
          tinted, panel-framed view for a plain page with no accent gradient
          around it, so clicking a title through this list looked like a
          different, broken version of the project instead of the same
          panel simply switching which project it's showing. */}
      <ProjectIndexFooter panel={panel} />

      {/* Lightbox — deliberately outside the light region so it stays dark.
          `--accent-color` drives the Prev/Next arrows' hover tint (see
          `.nav-arrow`) — this project's own accent, same as the panel view's
          gradient, so stepping through photos here and shuffling projects in
          the panel read as the same control everywhere it appears. */}
      {lightbox != null && (
        <div
          /* Fully opaque. At bg-black/60 the page behind — a project's
             description, its other images — bled through the blur and read as
             ghost text and shapes over the enlarged photo. An image opened
             full-screen should show nothing but that image.
             z-[200]: above the site nav (z-[110]), which otherwise covered
             the counter and close button (fixed Dec 18 2026; matches the
             Sphere Zone and People Are Things viewers). */
          className="fixed inset-0 z-[200] bg-black flex flex-col cursor-zoom-out animate-fade-in-fast"
          style={project.accentColor ? ({ "--accent-color": project.accentColor } as React.CSSProperties) : undefined}
          onClick={close}
          role="dialog"
          aria-modal="true"
        >
          <div className="flex items-center justify-between px-6 py-5">
            <span className="text-[10px] tracking-[0.3em] uppercase text-foreground/70">
              {String(lightbox + 1).padStart(2, "0")} / {String(lightboxMedia.length).padStart(2, "0")}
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

          <div
            className="flex-1 relative flex items-center justify-center px-6 md:px-16 pb-6 group/lb overflow-hidden"
            onWheel={onWheelZoom}
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
          >
            {/* Cross-fade + slide between photos on arrow/thumbnail
                navigation, instead of the old hard cut straight from one
                image to the next. mode="wait" lets the outgoing image
                finish its exit before the incoming one starts, so they
                never double up mid-transition; the direction (which side
                each slides from/to) comes from lightboxDirection above. */}
            <AnimatePresence mode="wait">
              {lightboxMedia[lightbox].type === "video" ? (
                /* Enlarged video: gains a minimal, auto-hiding play/pause +
                   scrub bar here — the one place a project video is a player
                   rather than a moving image. Clicking it toggles play/pause,
                   so closing is via the ✕ or the dark margin. */
                <motion.div
                  key={lightbox}
                  initial={{ opacity: 0, x: lightboxDirection * 32 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -lightboxDirection * 32 }}
                  transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
                  className="contents"
                >
                  <LightboxVideo
                    src={lightboxMedia[lightbox].src}
                    zoom={zoom}
                    animateZoom={!pinchStart.current}
                  />
                </motion.div>
              ) : lightboxMedia[lightbox].src === EXCHANGE_MODELS_LIGHTBOX ? (
                /* Exchange: the three model photos together, at one shared
                   height with the same gaps as on the page. */
                <motion.div
                  key={lightbox}
                  initial={{ opacity: 0, x: lightboxDirection * 32 }}
                  animate={{ opacity: 1, x: 0, scale: zoom }}
                  exit={{ opacity: 0, x: -lightboxDirection * 32 }}
                  transition={{ duration: 0.28 }}
                  onClick={close}
                  className="flex cursor-zoom-out select-none gap-3 md:gap-4"
                  style={{ width: `min(100%, calc((100dvh - 160px) * ${EXCHANGE_MODELS_ASPECT} + 2rem))` }}
                >
                  {EXCHANGE_MODEL_PHOTOS.map((photo, i) => (
                    <SubjectImage
                      key={photo.src}
                      src={photo.src}
                      width={photo.width}
                      height={photo.height}
                      alt={`Exchange Facility physical model, view ${i + 1}`}
                      draggable={false}
                      className="block h-auto min-w-0 basis-0"
                      style={{ flexGrow: photo.width / photo.height }}
                    />
                  ))}
                </motion.div>
              ) : isTrueWest && lightboxMedia[lightbox].src === project.media[4].src ? (
                <motion.div
                  key={lightbox}
                  initial={{ opacity: 0, x: lightboxDirection * 32 }}
                  animate={{ opacity: 1, x: 0, scale: zoom }}
                  exit={{ opacity: 0, x: -lightboxDirection * 32 }}
                  transition={{ duration: 0.28 }}
                  onClick={close}
                  className="cursor-zoom-out"
                  style={{ width: "min(100%, calc((100dvh - 160px) * 2048 / 1032))" }}
                >
                  <TrueWestGroundplan animate={false} />
                </motion.div>
              ) : (
                <motion.img
                  key={lightbox}
                  src={lightboxMedia[lightbox].src}
                  alt={lightboxMedia[lightbox].caption?.trim() || project.title}
                  onClick={close}
                  initial={{ opacity: 0, x: lightboxDirection * 32 }}
                  animate={{ opacity: 1, x: 0, scale: zoom }}
                  exit={{ opacity: 0, x: -lightboxDirection * 32 }}
                  transition={{
                    opacity: { duration: 0.28, ease: [0.32, 0.72, 0, 1] },
                    x: { duration: 0.28, ease: [0.32, 0.72, 0, 1] },
                    scale: { duration: pinchStart.current ? 0 : 0.12, ease: "easeOut" },
                  }}
                  className="max-h-full max-w-full object-contain cursor-zoom-out select-none"
                  draggable={false}
                />
              )}
            </AnimatePresence>

            {/* Chevron arrows over image */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                step(-1);
              }}
              aria-label="Previous"
              className="nav-arrow absolute left-4 md:left-8 top-1/2 -translate-y-1/2 h-12 w-12 md:h-14 md:w-14 opacity-0 group-hover/lb:opacity-100 focus:opacity-100 [@media(hover:none)]:opacity-100"
            >
              <NavChevron dir="prev" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                step(1);
              }}
              aria-label="Next"
              className="nav-arrow absolute right-4 md:right-8 top-1/2 -translate-y-1/2 h-12 w-12 md:h-14 md:w-14 opacity-0 group-hover/lb:opacity-100 focus:opacity-100 [@media(hover:none)]:opacity-100"
            >
              <NavChevron dir="next" />
            </button>
          </div>

          {SHOW_LIGHTBOX_CAPTIONS && lightboxMedia[lightbox].caption && (
            <p
              className="text-xs md:text-sm text-foreground/80 text-center px-6 pb-6"
              onClick={(e) => e.stopPropagation()}
              data-design-id={designId.projectMediaCaption(
                project.slug,
                lightboxMedia[lightbox].id ?? String(lightbox),
              )}
              data-design-kind="text"
            >
              {italicizeTitles(lightboxMedia[lightbox].caption)}
            </p>
          )}
        </div>
      )}

    </div>
    </RevealPaceProvider>
  );
}
