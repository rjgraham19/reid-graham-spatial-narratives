import hero from "@/assets/rg/hero.jpg.asset.json";
import heroPayphone from "@/assets/rg/hero-payphone.jpg";
import ycttiwy from "@/assets/rg/p2_2.jpg.asset.json";
import ycttiwyDet from "@/assets/rg/p2_3.jpg.asset.json";
import yctFull from "@/assets/rg/yctiwy-fullview.jpg";
import yctClose from "@/assets/rg/yctiwy-closeup.jpg";
import yctSketch from "@/assets/rg/yctiwy-sketch.png";
import yctDrawing from "@/assets/rg/yctiwy-drawing.png";
import trueWest from "@/assets/rg/true-west-full.jpg";
import trueWestDet from "@/assets/rg/true-west-detail.jpg";
import trueWestRender1 from "@/assets/rg/true-west-render1.jpg";
import trueWestRender2 from "@/assets/rg/true-west-render2.jpg";
import peopleAreThingsHero from "@/assets/rg/people-are-things-hero.webp"; // IMG_7036, via the Codex project draft
const trueWestDiagram = "/design-media/true-west/TRUEWEST_DRAWING_4096.png";
import anne from "@/assets/rg/anne-frank-full.jpg";
import anneDet from "@/assets/rg/anne-frank-detail.jpg";
import anneSketch from "@/assets/rg/anne-frank-sketch-trim.png"; // trimmed to the drawing (2026-10-13); from anne-frank-sketch-crop.png
import anneDrawingLeft from "@/assets/rg/anne-frank-drawing-left-trim.png"; // empty border trimmed (2026-10-13)
import anneDrawingRight from "@/assets/rg/anne-frank-drawing-right-trim.png"; // empty border trimmed (2026-10-13)
import reshuf from "@/assets/rg/reshuffling-full.jpg";
import reshufView1 from "@/assets/rg/reshuffling-view1.jpg";
import reshufView2 from "@/assets/rg/reshuffling-view2.jpg";
import tab from "@/assets/rg/tab-full.jpg";
// The PINK FOUNTAIN drawing, rejoined (2026-10-13) from its two exported
// halves (tab-drawing-left/right.jpg, kept) into one image so it shows and
// enlarges as a single sheet.
import tabDrawing from "@/assets/rg/tab-drawing-merged.jpg";
import ragsRichesFull from "@/assets/rg/rags-riches-full.jpg";
import ragsRichesZoltar from "@/assets/rg/rags-riches-zoltar.jpg";
import ragsRichesCountryClose from "@/assets/rg/rags-riches-country-close.jpg";
import ragsRichesCountryFull from "@/assets/rg/rags-riches-country-full.jpg";
import lollaClubMagenta from "@/assets/rg/lollapalooza-clubmagenta.jpg";
import lollaGalleryDj from "@/assets/rg/lollapalooza-gallery-dj-booth.jpg";
import lollaGalleryLoungePath from "@/assets/rg/lollapalooza-gallery-lounge-path.jpg";
import lollaGalleryRecordInstall from "@/assets/rg/lollapalooza-gallery-record-install.jpg";
import lollaGalleryLoungeInterior from "@/assets/rg/lollapalooza-gallery-lounge-interior.jpg";
import lollaGalleryFriendsGroup from "@/assets/rg/lollapalooza-gallery-friends-group.jpg";
import lollaDraftingBackBar from "@/assets/rg/lollapalooza-drafting-back-bar.png";
import lollaDraftingFrontBarViews from "@/assets/rg/lollapalooza-drafting-front-bar-views.png";
import lollaDraftingFrontBarOverview from "@/assets/rg/lollapalooza-drafting-front-bar-overview.png";
import lollaDraftingMirrorWall from "@/assets/rg/lollapalooza-drafting-mirror-wall.jpg";
import lollaDraftingRecordPlayer from "@/assets/rg/lollapalooza-drafting-record-player.jpg";
import lollaDraftingSofaGroundplan from "@/assets/rg/lollapalooza-drafting-sofa-groundplan.jpg";

// Square-thumbnail highlight images (full/uncropped; framed via CSS).
import hlTrueWest from "@/assets/rg/highlight-true-west.jpg";
import hlFieldHouse from "@/assets/rg/highlight-field-house.jpg";
import hlTownhouse from "@/assets/rg/highlight-townhouse.jpg";
// Was highlight-exchange.jpg — swapped for the Wavescapes vessel interior
// render, which is the current, accurate image for this project's tile.
import hlExchange from "@/assets/rg/exchange-wavescape-render.png";
import hlStaging from "@/assets/rg/highlight-staging.jpg";
import hlRenderings from "@/assets/rg/highlight-renderings.jpg";
import hlDrafting from "@/assets/rg/highlight-drafting.jpg";
import hlIllustration from "@/assets/rg/highlight-illustration.jpg";
import hlPhysicalModels from "@/assets/rg/highlight-physical-models.jpg";

// Full uncropped versions of the above, used as the wide hero on their project pages.
import fieldHouseFull from "@/assets/rg/field-house-full.jpg";
import townhouseFull from "@/assets/rg/townhouse-full.webp";
import stagingFull from "@/assets/rg/staging-full.jpg";
import fieldHouse from "@/assets/rg/p3_2.jpg.asset.json";
import fieldHouseDet from "@/assets/rg/p3_3.jpg.asset.json";
import townHouse from "@/assets/rg/p3_4.jpg.asset.json";
import townHouseDet from "@/assets/rg/p3_5.jpg.asset.json";
import exchange from "@/assets/rg/exchange-render.jpg";
import staging from "@/assets/rg/p3_7.jpg.asset.json";
import drafting from "@/assets/rg/p4_2.jpg.asset.json";
import illustration from "@/assets/rg/p4_3.jpg.asset.json";
import models from "@/assets/rg/p4_4.jpg.asset.json";
import renderings from "@/assets/rg/p4_5.jpg.asset.json";

export const HERO_URL = heroPayphone;
export const LEGACY_HERO_URL = hero.url;
// silence unused
void ycttiwy; void ycttiwyDet;

export type Hub = "production-scenic" | "architecture" | "visualizations";

export type ProjectTag = "Experiential" | "Production/Scenic" | "Architecture";

/**
 * Display order of the discipline filters — on the /work filter row and in
 * the PROJECTS nav dropdown (SiteNav mirrors this order). Purely presentational:
 * every filter matches projects by tag value (`p.tags.includes(tag)`), so
 * reordering here never changes which projects a tag pulls up.
 */
export const PROJECT_TAGS: ProjectTag[] = [
  "Experiential",
  "Production/Scenic",
  "Architecture",
];

export function tagToSlug(tag: ProjectTag): string {
  return tag.toLowerCase().replace(/\//g, "-");
}

export function slugToTag(slug: string): ProjectTag | undefined {
  return PROJECT_TAGS.find((t) => tagToSlug(t) === slug);
}

/** Per-project mood tokens drive palette + entrance animation. */
export type Mood =
  | "noir" // dark, moody, fade-from-black (Anne Frank)
  | "warm" // playful warm (You Can't Take It With You)
  | "desert" // dry, cool cyc (True West)
  | "cinema" // virtual production, cool teal (Reshuffling)
  | "pop" // saturated Bosch palette (TaB)
  | "concrete" // architectural neutral
  | "aqua" // water/speculative (Exchange)
  | "theatrical"; // staging aesthetics

export type MediaItem = {
  /** Stable ID for Design Mode overrides. Only populated on the V1 pilot project so far. */
  id?: string;
  type: "image" | "video";
  src: string;
  poster?: string;
  caption?: string;
  alt?: string;
  /** Explicitly no meaningful alt text needed — set by Design Mode only. */
  decorative?: boolean;
  /** Optional click-through destination, set by Design Mode only. */
  link?: string;
  /**
   * Set by Design Mode overrides only. Never remove hidden items from the
   * `media` array itself — several project pages address media by fixed
   * index, so splicing would silently corrupt unrelated images.
   */
  hidden?: boolean;
  /**
   * Layout width in the generic gallery grid. Only meaningful there — the
   * hand-composed per-project layouts (True West, Anne Frank, ...) ignore
   * it. Absent on every hand-authored item, which keeps their existing
   * full-width rendering exactly as it was; only Design-Mode-added items
   * set this explicitly.
   */
  layout?: "full" | "half";
  /** A section label (same style as "Physical Models") shown across the
   *  full gallery width just above this item, e.g. over a pair of halves.
   *  Generic gallery only. */
  sectionLabel?: string;
  /** True when Design Mode added this item — never true for hand-authored media. */
  addedByDesignMode?: boolean;
};

export type Credit = {
  id?: string;
  role: string;
  name: string;
  hidden?: boolean;
  /** Reid's credit only: a comma-separated list shown under his role. */
  deliverables?: string;
};

export type PhilosophyCard = {
  title: string;
  time: string;
  space: string;
};

export type Project = {
  slug: string;
  hub: Hub;
  title: string;
  subtitle: string;
  /** An award or honour, shown as a small plain line under the subtitle. */
  recognition?: string;
  year?: string;
  credits?: Credit[];
  description: string;
  pullQuote?: string;
  /**
   * A second, longer passage of description text placed farther down the
   * page alongside later imagery — for projects whose top-of-page
   * description is deliberately short (Townhouse, Staging Aesthetics).
   */
  extendedDescription?: string;
  notes?: string[];
  cover: string;
  media: MediaItem[];
  /** Extra images used for the hover-collage preview on hub landing pages. */
  collage?: string[];
  mood?: Mood;
  /**
   * How content reveals on scroll. "slow" = soft image fades + line-by-line
   * text, for the moodier design projects; default "quick" = the original
   * snappy fade-up. See RevealPaceProvider in components/animated-text.tsx.
   */
  revealPace?: "quick" | "slow";
  /** Optional native HTML5 video (used on Staging Aesthetics). */
  video?: { src: string; poster?: string; caption?: string };
  /** Optional callout cards (used on Staging Aesthetics). */
  philosophyCards?: PhilosophyCard[];
  /** Direction the hero image "weighs" — drives entrance animation. */
  weight?: "left" | "right";
  /** Discipline tags — a project can span multiple. */
  tags?: ProjectTag[];
  /** Two-line thematic duality statement (used on True West). */
  dualityLines?: [string, string];
  /**
   * Full, uncropped image used for the square grid thumbnail. Framing is
   * done in CSS via object-fit: cover + highlightPosition — the source
   * file is never cropped.
   */
  highlight?: string;
  /** CSS object-position for the square thumbnail crop. Defaults to center. */
  highlightPosition?: string;
  /**
   * Hero image is taller than it is wide. At full width such a hero becomes
   * enormously tall, so these pages use a narrower hero column with the
   * description set beside it instead of below.
   */
  heroPortrait?: boolean;
  /**
   * Title block sits directly above the hero image rather than overlaying
   * it. For compositions where the top of the photo carries subject matter
   * that shouldn't be covered. Sticky behaviour is unchanged either way.
   */
  heroTitleAbove?: boolean;
  /**
   * The project's accent, as a hex colour. One value drives everything that
   * carries this project's colour:
   *
   *   · the tinted glass surrounding it when it opens as an inset panel —
   *     the wash against the panel, the side highlights, the deepening tone
   *     out to the window edges, and the glow off the panel itself
   *   · its title's hover colour on the projects grid
   *
   * The tones are derived in CSS with color-mix, so changing this hex changes
   * both places and nothing else needs editing.
   *
   * Omit it and the project keeps the neutral fallback: grey smoked glass in
   * the overlay, and the site accent on the title.
   */
  accentColor?: string;
};

/**
 * The accent as a title-hover colour.
 *
 * Normally the accent exactly as given. The exception is a colour too dark to
 * read as a hover against the tile's darkened lower edge: below 42% lightness
 * it's lifted to 58% with its hue and saturation intact, so it stays that
 * project's colour rather than becoming a different one.
 *
 * No current accent trips it — the darkest in use is #9c00e1 at 44%. It's kept
 * as a guard on future ones, and applied uniformly from the stored value
 * rather than as a per-project override. The overlay always uses the stored
 * colour exactly; only this hover reading is ever lifted.
 */
const MIN_HOVER_LIGHTNESS = 0.42;

export function accentTitleColor(hex?: string): string | undefined {
  if (!hex) return undefined;
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (l >= MIN_HOVER_LIGHTNESS) return hex;

  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === r) h = 60 * (((g - b) / d) % 6);
    else if (max === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  if (h < 0) h += 360;
  return `hsl(${h.toFixed(1)} ${(s * 100).toFixed(1)}% 58%)`;
}

export const HUBS: {
  slug: Hub;
  chapter: string;
  title: string;
  tagline: string;
  description: string;
  cover: string;
}[] = [
  {
    slug: "production-scenic",
    chapter: "I",
    title: "Production / Scenic",
    tagline: "Sets, staging, and world-building for theatre, film, and immersive events.",
    description:
      "Scenic environments where architecture becomes performance — walls that lean, floors that hold weather, spaces engineered for the story that will happen inside them.",
    cover: yctFull,
  },
  {
    slug: "architecture",
    chapter: "II",
    title: "Architecture",
    tagline: "Field houses, town houses, and speculative infrastructure.",
    description:
      "Speculative and built architectural work — field houses, town houses, and speculative infrastructure that stages politics, ecology, and inhabitation.",
    cover: fieldHouseFull,
  },
  {
    slug: "visualizations",
    chapter: "III",
    title: "Visualizations",
    tagline: "Renderings, construction drafting, illustration, and physical models.",
    description:
      "The technical and visual craft behind the built work — rendered atmospheres, orthographic drawings, hand illustration, and chipboard models.",
    cover: renderings.url,
  },
];

export const PROJECTS: Project[] = [
  // ─── Experiential highlights (Sphere Zone first, then Lollapalooza) ────
  {
    /* The page itself is its own route and component —
       src/routes/work.production-scenic.sphere-zone.tsx and
       src/components/sphere-zone/ (3D viewer in public/sphere-zone/). This
       entry drives the homepage tile, the inset panel and the nav. The tile
       reads "Sphere Zone"; the page heading keeps "THE SPHERE ZONE". */
    slug: "sphere-zone",
    hub: "production-scenic",
    title: "Sphere Zone",
    subtitle: "Formula 1: Las Vegas Grand Prix",
    tags: ["Experiential"],
    credits: [
      { role: "Experiential Designer", name: "Reid Graham", deliverables: "Renderings, 3D Model for Interactive Wayfinding App, Technical Drawings, Fabrication Design Intent Deck, Moodboard + Materiality Palette" },
      { role: "Art Director", name: "Juli Isman" },
      { role: "Brand Design Lead", name: "Matt Plaia" },
      { role: "Graphic Designer", name: "Crystal Kim" },
      { role: "Fabrication", name: "Two Eighteen" },
    ],
    description:
      "The T-Zone at the Sphere is a hub for fan experiences throughout race week—with a T-Mobile Stage, viewing lounge, and premium trackside views. An immersive 3D wayfinding SmartMap allows fans to digitally navigate the Las Vegas Strip Circuit on the Official Formula 1 Las Vegas Grand Prix App.",
    /* LVGP_PORT_HIGHLIGHT_PURPLE (Reid, Dec 7). Wide photo: the centred
       square crop keeps the stage and both helmet banners. */
    cover: "/design-media/sphere-zone/hero-purple.jpg",
    highlightPosition: "50% 50%",
    /* Purple: sampled from the hero photo Dec 7, adjusted to #AC00B9 by Reid Dec 14 — tile hover + panel glass. */
    accentColor: "#AC00B9",
    media: [],
  },
  {
    slug: "lollapalooza",
    heroTitleAbove: true,
    /* Y2K magenta. Drives the overlay and the title hover from this one value. */
    accentColor: "#E20074",
    hub: "production-scenic",
    title: "Lollapalooza",
    subtitle: "T-Mobile Club Magenta, Chicago, Illinois",
    mood: "pop",
    weight: "right",
    tags: ["Experiential"],
    credits: [
      { role: "Experiential Designer", name: "Reid Graham", deliverables: "Technical Drawings, Renderings, 3D Model, Fabrication Design Intent Deck, On-Site Fabrication Coordination" },
      { role: "Art Director", name: "Rachel Roth" },
      { role: "Creative Director", name: "Bry Crasch" },
      { role: "Brand Design Lead", name: "Matt Plaia" },
      { role: "Graphic Designer", name: "Celine To" },
      { role: "Fabrication", name: "Revel Decor" },
    ],
    description:
      "Inspired by the reflective metallic material of Chicago’s Bean and Lollapalooza’s brand identity of stars and spirals, this cosmic lounge elevates the festival experience with prime views of the main stage.",
    // Longer passage, pinned beside the record-player scroll-scrub farther
    // down instead of up top, so it sits with the CD-player imagery it
    // actually describes.
    extendedDescription:
      "A giant Y2K CD player with a spinning translucent magenta compact disc becomes an oversized photo backdrop for festivalgoers. At night, its chrome and brushed aluminum finishes come to life with a glowing crescent moon inside the flipped-open lid.",
    cover: lollaClubMagenta,
    // The CGI render (formerly project.media[0]) that used to open the
    // gallery grid was cut — it's the same view as the hero image up top
    // (which reads `cover`, not `media`, so removing it here doesn't touch
    // the hero) and, once the real event photos existed, just repeated
    // itself a second time immediately above them.
    media: [
      // Closing gallery row — real event photography. Stable `id`s so the
      // hover-row section below can find them by name rather than by
      // position, and kept out of the standard gallery grid by the
      // `isLollapalooza` index exclusion in work.$hub.$slug.tsx. The wide
      // daytime tent shot from this same batch is deliberately not included
      // here — it's the same view as the hero render was, just as a photo
      // instead of a render, so adding it made the row open with a repeat.
      { id: "gallery-1", type: "image", src: lollaGalleryDj, caption: "DJ set at Club Magenta" },
      { id: "gallery-2", type: "image", src: lollaGalleryLoungePath, caption: "Lounge seating along the entry path" },
      { id: "gallery-3", type: "image", src: lollaGalleryRecordInstall, caption: "The record-player photo installation" },
      { id: "gallery-4", type: "image", src: lollaGalleryLoungeInterior, caption: "Lounge interior, under the tent" },
      { id: "gallery-5", type: "image", src: lollaGalleryFriendsGroup, caption: "Festivalgoers on the record-player stage" },
      // Technical Drafting Package — CAA's own construction drawings for the
      // build, rendered from the source PDFs. Same id-prefix convention as
      // the photo row above (kept out of the standard grid the same way),
      // shown in its own section directly above the photos.
      // Both "Front Bar" sheets lead the row, left to right, ahead of the
      // Back Bar and the rest.
      { id: "drafting-1", type: "image", src: lollaDraftingFrontBarOverview, caption: "Front Bar — Overview" },
      { id: "drafting-2", type: "image", src: lollaDraftingFrontBarViews, caption: "Front Bar — Additional Views" },
      { id: "drafting-3", type: "image", src: lollaDraftingBackBar, caption: "Back Bar — Overview" },
      { id: "drafting-4", type: "image", src: lollaDraftingMirrorWall, caption: "Activation Mirror Wall" },
      { id: "drafting-5", type: "image", src: lollaDraftingRecordPlayer, caption: "CD Record Player" },
      { id: "drafting-6", type: "image", src: lollaDraftingSofaGroundplan, caption: "Built-In Sofa Cap Groundplan" },
    ],
  },

  // ─── /work grid order — hand-set. Mostly Production/Scenic first, then
  //     Architecture, but Reid has swapped a few across that line for the grid
  //     composition (Staging Aesthetics sits here; Anne Frank sits below). ──
  {
    slug: "you-cant-take-it-with-you",
    accentColor: "#68691c",
    hub: "production-scenic",
    title: "You Can't Take It With You!",
    subtitle: "Deerfield Performing Arts Center",
    mood: "warm",
    weight: "right",
    credits: [
      { id: "director", role: "Director", name: "Helen Crowley" },
      { id: "scenic-designer", role: "Scenic Designer", name: "Reid Graham", deliverables: "Technical Drawings, Scenic Painting, Concept Sketches" },
      { id: "technical-director", role: "Technical Director", name: "Michael Clack" },
    ],
    description: "A set design for Hart & Kaufman's Pulitzer Prize–winning comedy.",
    pullQuote:
      "Slanted walls, adorned with tortoise shells and quirky clocks, transform the space into its own character, mirroring the playful heart of the Sycamore family.",
    cover: yctFull,
    collage: [yctSketch, yctDrawing],
    media: [
      { id: "full", type: "image", src: yctFull, caption: "Full stage — Sycamore family living room" },
      { id: "closeup", type: "image", src: yctClose, caption: "Slanted walls, adorned with tortoise shells and quirky clocks, transform the space into its own character, mirroring the playful heart of the Sycamore family." },
      { id: "sketch", type: "image", src: yctSketch, caption: "Conceptual sketch — slanted architecture and furniture layout" },
      { id: "drawing", type: "image", src: yctDrawing, caption: "Wall elevations F / G / H — technical drafting" },
    ],
  },
  {
    slug: "the-exchange-facility",
    revealPace: "slow",
    accentColor: "#b89bec",
    heroTitleAbove: true,
    highlight: hlExchange,
    highlightPosition: "55% 60%",
    hub: "architecture",
    tags: ["Architecture", "Experiential"],
    title: "The Exchange Facility",
    subtitle: "A Speculative Future: Reimagining the Post Office",
    mood: "aqua",
    weight: "left",
    credits: [
      { role: "World Builder", name: "Reid Graham", deliverables: "Physical Models, 3D Model, Renderings, Technical Diagrams" },
      { role: "Professor Advisor", name: "Dawn Gilpin" },
    ],
    description:
      "As rapid technological advancement accelerates the exchange of information—transforming the core function of the post office—The Exchange Facility imagines how, in a future grappling with water scarcity, the pursuit of progress might ultimately revive human reverence for water's powers and facilitating interconnection between living bodies: that of the human and that of the water. The Exchange facility enables the systemic circulation of bodies through a network of infrastructural vessels. Facilitating the flow of water and staging its communicative and transformational properties, these vessels shape space for the exchange of vitality, rejuvenation and power.",
    cover: exchange,
    // media[0] (the old hero render) stays out of the gallery loop now that
    // the live 3D model fills that slot — kept in the array (not deleted)
    // since other code addresses media by fixed index. The three static
    // renderings themselves are already present as Design Mode-added media
    // (see design-media-additions.json) in a clustered half-width layout;
    // their captions are set via design-overrides.json rather than here, to
    // avoid a second, duplicate copy of the same three images.
    media: [
      { type: "image", src: exchange, caption: "River-status map, Algae Purification Station, section and interior vessels (RIBI Oasis, Wavescapes, Steam Sanctuary)", hidden: true },
    ],
  },
  {
    slug: "staging-aesthetics",
    revealPace: "slow",
    accentColor: "#008bff",
    heroTitleAbove: true,
    heroPortrait: true,
    highlight: hlStaging,
    highlightPosition: "50% 55%",
    hub: "architecture",
    title: "Staging Aesthetics",
    subtitle: "Projecting the Politics of Time + Space",
    recognition: "Recognized by the Wallenberg Foundation Awards",
    mood: "theatrical",
    weight: "right",
    tags: ["Experiential", "Architecture"],
    description:
      "Projecting national culture, the John F. Kennedy Center for the Performing Arts is a contentious site onto which competing visions of cultural identity are cast. This interactive installation utilizes projection mapping technology to explore alternative facades for the building, immersing viewers in the political stakes of architectural aesthetics.",
    credits: [
      { role: "Exhibition Designer", name: "Reid Graham", deliverables: "Physical Model, Projection Mapping Design, Animated Motion Graphics, Technical Drawings, Architectural Illustrations" },
      { role: "Faculty Advisor", name: "Peter Halquist" },
    ],
    // Longer passage, placed farther down alongside the physical-model video
    // rather than up top — the top-of-page description stays short.
    extendedDescription:
      "Historical architectural aesthetics, each chosen for its serious engagement with the political territories of its own time and space, are explored in alternative facades for the building. Through projection, these past aesthetics come alive again with present agency. To project culture is to project the immaterial—the ever-evolving ideas, values, and artistic expressions of the people.",
    cover: stagingFull,
    media: [
      { type: "image", src: stagingFull, caption: "Physical model — day condition and night projection-mapped facade" },
      // Physical-model video, sits in the gallery between the hero image and
      // the closing still. Served from public/ like the other project videos
      // (TaB, Lollapalooza); the gallery loop already renders `type: "video"`
      // as a muted, looping, autoplaying clip.
      // Hidden from the generic gallery grid — it gets its own bespoke
      // section (with the extended description right after it) instead.
      { id: "staging-model-video", type: "video", src: "/staging-model.mp4", hidden: true },
    ],
  },
  {
    slug: "reshuffling-the-deck",
    revealPace: "slow",
    accentColor: "#A79E95",
    heroPortrait: true,
    hub: "production-scenic",
    title: "Reshuffling the Deck",
    subtitle: "Duderstadt Video Studio @ the University of Michigan",
    mood: "cinema",
    weight: "left",
    credits: [
      { role: "Thesis Director", name: "Rose Albayat" },
      { role: "Production Designer", name: "Reid Graham", deliverables: "Virtual Production Environment Design, Scenic Painting Elevations" },
    ],
    description:
      "A short film reimagining of Georges Méliès’ Les Cartes Vivantes (The Living Playing Cards). The production design combines virtual video backgrounds with traditional hand-painted freestanding flats in the foreground, using scenographic layering to bring the theatrical illusions of early silent cinema to life.",
    cover: reshuf,
    tags: ["Production/Scenic", "Experiential"],
    media: [
      // Same photo as `cover` — hidden so the generic gallery grid below
      // doesn't repeat the hero image a second time.
      { type: "image", src: reshuf, caption: "On-set: virtual production stage with painted flats and camera rig", hidden: true },
      // Scene captions per Reid — layout: "half" puts these two side by side
      // in the generic gallery grid on wide viewports instead of each taking
      // a full-width row.
      { type: "image", src: reshufView2, layout: "half", caption: "SCENE 1: ENCHANTED GARDEN", sectionLabel: "Camera Views" },
      { type: "image", src: reshufView1, layout: "half", caption: "SCENE 2: CRYSTAL PALACE" },
      // Paint elevations for the two backdrops, in the same scene order.
      { type: "image", src: "/design-media/reshuffling-the-deck/RESHUFFLING_ELEVATION1.png", layout: "half", alt: "Paint elevation, Scene 1: Garden", sectionLabel: "Drawings" },
      { type: "image", src: "/design-media/reshuffling-the-deck/RESHUFFLING_ELEVATION2.png", layout: "half", alt: "Paint elevation, Scene 2: Palace" },
    ],
  },
  {
    slug: "true-west",
    revealPace: "slow",
    accentColor: "#c28127",
    highlight: hlTrueWest,
    highlightPosition: "50% 50%",
    hub: "production-scenic",
    title: "True West",
    subtitle: "Newman Studio @ the University of Michigan",
    mood: "desert",
    weight: "left",
    credits: [
      { role: "Director", name: "Nick Alexander" },
      { role: "Scenic Designer", name: "Reid Graham", deliverables: "Technical Drawings, Renderings, 3D Model, Scenic Painting" },
      { role: "Technical Director", name: "Elliot Reid" },
    ],
    description: "A set design for Sam Shepard's American classic.",
    pullQuote:
      "A 1980s suburban kitchen unravels as the wild west comes pouring in...",
    dualityLines: [
      "The Wild West is honest—untamed and uncivilized.",
      "Suburbia shelters us in its artificial lushness, built on astroturf and synthetic greenery.",
    ],
    cover: trueWest,
    collage: [trueWestDet],
    media: [
      { type: "image", src: trueWest, caption: "Full set — the suburban kitchen at rest" },
      { type: "image", src: trueWestDet, caption: "Second act — the wild west pours in" },
      { type: "image", src: trueWestRender1, caption: "Rendered model study — axonometric view" },
      { type: "image", src: trueWestRender2, caption: "Rendered model study — second axonometric view" },
      { type: "image", src: trueWestDiagram, caption: "Suburbia — Artificial Lushness / Wild West — Natural: plan comparison" },
    ],
  },

  // ─── Architecture (Anne Frank, Production/Scenic, is slotted in here) ────
  {
    slug: "rags-to-riches",
    accentColor: "#5baaff",
    hub: "production-scenic",
    title: "Rags to Riches",
    subtitle: "Country Music Festival, Nashville, TN",
    tags: ["Experiential"],
    highlight: ragsRichesCountryClose,
    credits: [
      { role: "Experiential Designer", name: "Reid Graham", deliverables: "Renderings, 3D Model, Moodboard + Materiality Palette" },
      { role: "Art Director", name: "Juli Isman" },
      { role: "Creative Director", name: "Bry Crasch" },
    ],
    description:
      "A winning concept in a competitive bid for client business, this activation introduces a personal banking app to festivalgoers through a country-themed experience.",
    cover: ragsRichesCountryFull,
    media: [
      { type: "image", src: ragsRichesCountryFull, caption: "Rags to Riches — country carnival activation" },
      {
        type: "image",
        src: ragsRichesCountryClose,
        caption: "Honky-tonk photo op with Opry-style ribbon microphone",
      },
      { type: "image", src: ragsRichesZoltar, caption: "Cash Cow — Zoltar-inspired fortune booth" },
      { type: "image", src: ragsRichesFull, caption: "Rags to Riches — closing view" },
    ],
  },
  {
    /* Devised directorial thesis. Beyond the standard intro, the page adds
       the three-part model study (an isolated iframe of the Codex viewer in
       public/people-are-things-model/) and the four technical drawings as
       one proportional row (components/people-drawing-strip.tsx). */
    slug: "people-are-things",
    revealPace: "slow",
    accentColor: "#c8c6d2",
    hub: "production-scenic",
    title: "People Are Things",
    subtitle: "Walgreen Drama Center",
    weight: "left",
    credits: [
      { role: "Director", name: "Tiara Partsch" },
      { role: "Scenic Designer", name: "Reid Graham", deliverables: "Technical Drawings, 3D Model, Scenic Painting, Moodboard" },
      { role: "Technical Director", name: "Chris Mulville" },
      { role: "Lighting Designer", name: "William Webster" },
    ],
    description:
      "A devised theatrical performance and spatial installation inspired by Nina Bouraoui’s Otages.",
    // Shown beside the violet photo, above Technical Drafting (people-production-pair.tsx).
    extendedDescription:
      "The structure begins as a tightly contained box, its framework gradually unraveling over the course of the performance in a transformation and deconstruction of space.",
    cover: peopleAreThingsHero,
    // Grid thumbnail: square crop of the original violet photo (Reid, Dec 18) —
    // box centred, stage floor beneath it where the tile title sits.
    highlight: "/design-media/people-are-things/tile-violet.webp",
    // The hero only, hidden so the generic gallery has nothing to repeat.
    media: [
      { type: "image", src: peopleAreThingsHero, alt: "A performer tending the garden within the built set", hidden: true },
    ],
  },
  {
    slug: "the-diary-of-anne-frank",
    revealPace: "slow",
    accentColor: "#d7d9e6",
    hub: "production-scenic",
    title: "The Diary of Anne Frank",
    subtitle: "Deerfield Performing Arts Center",
    mood: "noir",
    weight: "right",
    credits: [
      { role: "Director", name: "Helen Crowley" },
      { role: "Scenic Designer", name: "Reid Graham", deliverables: "Technical Drawings, Scenic Painting, Concept Sketches" },
      { role: "Technical Director", name: "Michael Clack" },
    ],
    description:
      "Rooted in the architectural details of the Secret Annex, the set design pays tribute to Anne and her diary’s enduring legacy.",
    // Trimmed to drop its second sentence, which now just repeats the
    // top-of-page description above almost word for word. Rendered under
    // the sketch in the bespoke gallery layout below (not the generic
    // pull-quote section, so it doesn't also appear as a second tagline).
    pullQuote:
      "The rawness of the space is conveyed through skeletal framing and deteriorating wood slatting.",
    cover: anne,
    collage: [anneDet],
    // Order matters: the custom layout on this page addresses these by index.
    media: [
      { type: "image", src: anne, caption: "Full attic set — skeletal framing over the annex" },
      { type: "image", src: anneSketch, caption: "Conceptual sketch by Reid Graham" },
      { type: "image", src: anneDet, caption: "Kitchen detail — stove, sink and stacked slatting" },
      { type: "image", src: anneDrawingLeft, caption: "Scenic groundplan" },
      { type: "image", src: anneDrawingRight, caption: "Scenic elevation" },
    ],
  },
  {
    slug: "field-house",
    revealPace: "slow",
    accentColor: "#98A633",
    highlight: hlFieldHouse,
    highlightPosition: "70% 50%",
    hub: "architecture",
    title: "Field House",
    subtitle: "Taubman College of Architecture, Studio II",
    mood: "concrete",
    weight: "left",
    credits: [
      { role: "Architectural Designer", name: "Reid Graham", deliverables: "Physical Model, Technical Drawings, 3D Model, Architectural Diagrams" },
      { role: "Academic Advisor", name: "Athar Mufreh" },
    ],
    description:
      "A community tennis and recreational building designed for accessibility and inclusive play, with ramps that thread through the courts so watching the game feels as dynamic as playing it.",
    cover: fieldHouseFull,
    collage: [fieldHouseDet.url],
    media: [
      {
        type: "image",
        src: "/design-media/field-house/FIELDHOUSE_ILLUSTRATION.jpg",
        layout: "half",
        caption: "Illustration Rendering",
      },
      {
        type: "image",
        src: "/design-media/field-house/CROPPED_FIELDHOUSE_AXONPERSPECTIVE.jpg",
        layout: "half",
        caption: "Isometric Diagram",
      },
      { type: "image", src: "/design-media/field-house/FIELDHOUSE_CROPPEDSECTION.jpg", caption: "Section Drawing" },
      { type: "image", src: "/design-media/field-house/FIELDHOUSE_RESIZED_GP1.jpg", layout: "half" },
      { type: "image", src: "/design-media/field-house/FIELDHOUSE_RESIZED_GP2.jpg", layout: "half" },
    ],
  },
  {
    slug: "townhouse",
    accentColor: "#3c9aab",
    heroPortrait: true,
    highlight: hlTownhouse,
    highlightPosition: "50% 50%",
    hub: "architecture",
    title: "Townhouse",
    subtitle: "Taubman College of Architecture, Studio I",
    mood: "concrete",
    weight: "right",
    description:
      "A residential design inspired by W.G. Clark and Charles Menefee's Croffead House.",
    credits: [
      { role: "Architectural Designer", name: "Reid Graham", deliverables: "Renderings, 3D Model, Technical Drawings" },
      { role: "Academic Advisor", name: "Colin Garnett" },
    ],
    // Longer passage, placed farther down alongside the axon/renders rather
    // than up top — the top-of-page description stays short.
    extendedDescription:
      "Portals of varying transparency—from solid concrete to translucent glass block to clear glass—explore the boundary between public and private space.",
    cover: townhouseFull,
    collage: [townHouseDet.url],
    media: [
      { type: "image", src: "/design-media/townhouse/TOWNHOUSE_AXON_UPRIGHT.jpg", caption: "Axonometric" },
      { type: "image", src: "/design-media/townhouse/TOWNHOUSE_RENDER1.jpg", caption: "Front Exterior Entry" },
      { type: "image", src: "/design-media/townhouse/TOWNHOUSE_RENDER12.jpg", caption: "First Floor Interior" },
      { type: "image", src: "/design-media/townhouse/TOWNHOUSE_RENDER3.jpg", caption: "Exterior View of Dining Room" },
    ],
  },
  {
    slug: "tab-renaissance",
    accentColor: "#9c00e1",
    heroTitleAbove: true,
    hub: "production-scenic",
    title: "The Garden of Earthly Delights",
    subtitle: "Renaissance - Taubman Architecture Ball",
    mood: "pop",
    weight: "right",
    credits: [
      { role: "Creative Director", name: "Reid Graham", deliverables: "Brand Design Package, Graphic Designs + Illustrations, Social Media Marketing, Spatial Diagrams, Event Production Coordination" },
      { role: "Event Coordinator", name: "Irem Hatipoglu" },
      { role: "Technical Coordinator", name: "Erin Hobbs" },
      { role: "Installation Design Team", name: "Keeran Cross, Chloe Erickson, Maggie Laakso, Elliot Reid" },
    ],
    description:
      "An immersive, experiential design for Taubman College's annual Beaux-Arts Ball, reimagining the Renaissance as a timeless expression of creative transformation and continual innovation.",
    // Longer passage, kept exactly as it read before — now sits beside the
    // closeup animation farther down instead of up top, alongside the
    // imagery it explains (the Bosch-inspired branding/graphics).
    extendedDescription:
      "Inspired by The Garden of Earthly Delights by Hieronymus Bosch, the creative marketing team drew upon the painting's color scheme and whimsicality for the event's branding, graphics, and promotional materials.",
    cover: tab,
    tags: ["Production/Scenic", "Experiential"],
    media: [
      { type: "image", src: tab, caption: "Installation, branding, PINK FOUNTAIN diagram, and TaB Soda pop-up" },
      { type: "video", src: "/tab-closeup-animation.mp4" },
      { type: "image", src: tabDrawing, caption: "PINK FOUNTAIN — components, modular seating types, and exploded assembly" },
    ],
  },

  // ─── Visualizations (order per spec: Renderings first) ───────────
  {
    slug: "renderings",
    highlight: hlRenderings,
    highlightPosition: "55% 50%",
    hub: "visualizations",
    title: "Renderings",
    subtitle: "Immersion",
    mood: "cinema",
    weight: "left",
    description:
      "A rendered atmospheric environment — a payphone booth in overgrown, neon-lit terrain — designed as a VR experience. Cinematic light, foliage, and infrastructure staged for a first-person walk-through.",
    notes: ["Scan the QR code to experience an immersive virtual reality environment."],
    cover: renderings.url,
    media: [
      { type: "image", src: renderings.url, caption: "Immersive VR environment — payphone booth in neon-lit overgrowth. Scan the QR code to experience an immersive virtual reality environment." },
    ],
  },
  {
    slug: "construction-drafting",
    highlight: hlDrafting,
    highlightPosition: "50% 30%",
    hub: "visualizations",
    title: "Construction Drafting",
    subtitle: "Building Enclosures + Drafting for the Entertainment World",
    weight: "right",
    description:
      "Two bodies of technical drawing. Building Enclosure: a 2D wall section from foundation to roof, paired with 3D axonometric drawings. Drafting for the Entertainment World: furniture fabrication specifications, scenic groundplan samples, and scenic elevation samples — the orthographic language that lets a design get built.",
    cover: drafting.url,
    media: [
      { type: "image", src: drafting.url, caption: "Wall section + axonometric · scenic elevations, ground plan, furniture fabrication spec" },
    ],
  },
  {
    slug: "illustration",
    highlight: hlIllustration,
    highlightPosition: "50% 50%",
    hub: "visualizations",
    title: "Illustration",
    subtitle: "Editorial Graphics · Drawing + Painting Samples",
    weight: "left",
    description:
      "Editorial graphics for the Michigan Daily Newspaper alongside a portfolio of drawing and painting samples: a 4'×8' scenic painting final composition in acrylics, An Alley in Puerto Rico (11\"×17\", Copic markers), a Wood Block Materiality Drawing (11\"×17\", graphite), and a Medallion Painting (2'×2', acrylics).",
    cover: illustration.url,
    media: [
      { type: "image", src: illustration.url, caption: "Editorial graphics + scenic painting, alley study, wood-block drawing and medallion" },
    ],
  },
  {
    slug: "physical-models",
    highlight: hlPhysicalModels,
    highlightPosition: "50% 50%",
    hub: "visualizations",
    title: "Physical Models",
    subtitle: "Form Study · Stage Model for The Secret Garden",
    weight: "right",
    description:
      "From museum-board, foam-core, and chipboard form studies exploring pure mass, to a 1/4\"=1'-0\" stage model for The Secret Garden by Frances Hodgson Burnett. Venue: Power Center for the Performing Arts, Ann Arbor, MI. Scene: Interior of Misselthwaite Manor Grand Hall. Location: North Yorkshire Moors, England. Architectural Period: Jacobean (1603–1625).",
    cover: models.url,
    media: [
      { type: "image", src: models.url, caption: "Form-study chipboard series + The Secret Garden stage model" },
    ],
  },
];

// Seed each project's tags from its current hub. Multi-tagging is refined
// manually per project later.
const HUB_TAG: Partial<Record<Hub, ProjectTag>> = {
  "production-scenic": "Production/Scenic",
  architecture: "Architecture",
};
for (const p of PROJECTS) {
  if (!p.tags || p.tags.length === 0) {
    const seed = HUB_TAG[p.hub];
    p.tags = seed ? [seed] : [];
  }
}

export function projectsByHub(hub: Hub) {
  return PROJECTS.filter((p) => p.hub === hub);
}

export function projectBySlug(slug: string) {
  return PROJECTS.find((p) => p.slug === slug);
}

/** Projects displayed on the unified /work feed (everything that carries a tag). */
export function taggedProjects(): Project[] {
  return PROJECTS.filter((p) => (p.tags?.length ?? 0) > 0);
}

export function projectsByTag(tag: ProjectTag): Project[] {
  return PROJECTS.filter((p) => p.tags?.includes(tag));
}

