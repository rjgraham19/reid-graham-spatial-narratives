import { ASSET_GROUP_CLASS } from "@/components/asset-frame";
import { RevealBlock } from "@/components/animated-text";
import { italicizeTitles } from "@/lib/work-titles";

/**
 * People Are Things — the violet production photo beside the supporting
 * blurb, between the model study and the Technical Drafting row.
 *
 * Text left (right-aligned from md up, against the photo, as on Rags to
 * Riches), photo right (Reid, Dec 18): the photo takes the larger share
 * (2:3) since the page has room for it; same gaps as the site's other
 * text/image splits. Stacks below md: photo, then the blurb centred.
 *
 * Reid, Dec 18 2026: the two white-light photos (production-1 / production-3,
 * still in public/design-media/people-are-things) are off the page until he
 * re-edits them to match; the violet photo will be re-edited too.
 */
const VIOLET = {
  src: "/design-media/people-are-things/production-2.webp",
  w: 1989,
  h: 1192,
  alt: "A performer in a grey coat standing inside the box, lit violet by an LED strip along its frame",
};

export function PeopleProductionPair({ blurb }: { blurb?: string }) {
  return (
    <section className="px-6 md:px-12 lg:px-16 pt-2 md:pt-4" aria-label="Production photo">
      <div className={`${ASSET_GROUP_CLASS} grid grid-cols-1 md:grid-cols-[2fr_3fr] gap-8 md:gap-12 lg:gap-16 md:items-center`}>
        {blurb && (
          <RevealBlock>
            <p data-design-kind="text" className="body-statement font-display text-balance text-center md:text-right">
              {italicizeTitles(blurb)}
            </p>
          </RevealBlock>
        )}
        <RevealBlock delay={0.1} className="order-first md:order-none">
          <img
            src={VIOLET.src}
            alt={VIOLET.alt}
            width={VIOLET.w}
            height={VIOLET.h}
            loading="lazy"
            decoding="async"
            className="block h-auto w-full"
          />
        </RevealBlock>
      </div>
    </section>
  );
}
