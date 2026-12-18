import { Fragment, type ReactNode } from "react";

/**
 * Titles of standalone creative works (plays, films, novels, paintings,
 * publications, named artworks) that are set in italics wherever they appear
 * in body copy — descriptions, supporting blurbs, captions.
 *
 * Site-wide editorial rule (Reid, Dec 18 2026). Not applied to standalone
 * project headings, navigation, category labels or credits: those keep their
 * own styling, so only pass body text through `italicizeTitles`.
 *
 * Add a title here once and it is italicized everywhere it is written.
 * Original and translated titles are listed separately, so the parentheses
 * between them stay upright: *Les Cartes Vivantes* (*The Living Playing Cards*).
 */
export const WORK_TITLES = [
  // Plays and performance sources
  "You Can't Take It With You",
  "True West",
  "The Diary of Anne Frank",
  "The Secret Garden",
  // Novels
  "Otages",
  // Films (original + translated title)
  "Les Cartes Vivantes",
  "The Living Playing Cards",
  // Paintings and artworks
  "The Garden of Earthly Delights",
  "An Alley in Puerto Rico",
  // Publications
  "Michigan Daily",
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/* Longest first, so a title containing a shorter one wins; whole-word only,
   so a title never matches inside a longer word. */
const PATTERN = new RegExp(
  `(?<![\\p{L}\\p{N}])(${[...WORK_TITLES].sort((a, b) => b.length - a.length).map(escape).join("|")})(?![\\p{L}\\p{N}])`,
  "gu",
);

/** Returns the text with every listed work title wrapped in <em>. */
export function italicizeTitles(text: string | undefined | null): ReactNode {
  if (!text) return text ?? null;
  const parts = text.split(PATTERN);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    i % 2 === 1 ? <em key={i}>{part}</em> : <Fragment key={i}>{part}</Fragment>,
  );
}
