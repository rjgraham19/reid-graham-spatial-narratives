import { createFileRoute } from "@tanstack/react-router";
import SphereZonePage from "@/components/sphere-zone/sphere-zone-page";

/**
 * THE SPHERE ZONE (LVGP). A static route, so it outranks /work/$hub/$slug:
 * this page is its own component (3D viewer, photo band, lightbox) rather
 * than the shared project template. Its projects.ts entry ("sphere-zone")
 * drives the homepage tile, the inset panel and the nav.
 */
const DESCRIPTION =
  "The T-Zone at the Sphere is a hub for fan experiences throughout race week—with a T-Mobile Stage, viewing lounge, and premium trackside views.";
const COVER = "/design-media/sphere-zone/hero-purple-crop.jpg";

export const Route = createFileRoute("/work/production-scenic/sphere-zone")({
  /* panel=1: opened inset over the homepage, like the other projects. */
  validateSearch: (search: Record<string, unknown>): { panel?: boolean } =>
    search.panel === "1" || search.panel === true ? { panel: true } : {},
  head: () => ({
    meta: [
      { title: "The Sphere Zone — Reid Graham" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "The Sphere Zone — Reid Graham" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:image", content: COVER },
      { name: "twitter:image", content: COVER },
    ],
    links: [
      {
        rel: "preload",
        as: "font",
        type: "font/woff2",
        href: "/fonts/antonio-variable.woff2",
        crossOrigin: "anonymous",
      },
    ],
  }),
  component: SphereZoneRoute,
});

function SphereZoneRoute() {
  const { panel } = Route.useSearch();
  return <SphereZonePage panel={!!panel} />;
}
