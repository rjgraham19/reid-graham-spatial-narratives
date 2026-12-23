import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { PROJECTS } from "@/lib/projects";

/**
 * Every other project, as a flowing block of titles, at the foot of each
 * project page (see the long note above <ProjectIndexFooter /> in
 * src/routes/work.$hub.$slug.tsx). Shared so pages with their own layout
 * (The Sphere Zone) end the same way as the standard project template.
 */
export function ProjectIndexFooter({ panel = false }: { panel?: boolean }) {
  return (
    <section className="px-6 md:px-12 lg:px-16 py-16 md:py-24 border-t border-border">
        <ProjectIndexRow className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-3 font-display font-thin uppercase tracking-tight text-xl md:text-3xl leading-tight text-center">
          {[
            // All Projects closes the list, as the catch-all (Reid, Dec 23).
            ...PROJECTS.filter((p) => p.tags && p.tags.length > 0),
            { slug: "__home", title: "All Projects", to: "/" as const },
          ].map((p, i) => (
            <span key={p.slug} className="flex items-baseline gap-x-3">
              {i > 0 && (
                <span className="text-foreground/25" aria-hidden data-divider>
                  |
                </span>
              )}
              {"to" in p ? (
                <Link
                  to={p.to}
                  target={panel ? "_top" : undefined}
                  className="text-foreground/55 hover:text-foreground transition-colors"
                >
                  {p.title}
                </Link>
              ) : panel ? (
                <Link
                  to="/"
                  search={{ project: p.slug }}
                  target="_top"
                  className="text-foreground/55 hover:text-foreground transition-colors"
                >
                  {p.title}
                </Link>
              ) : (
                <Link
                  to="/work/$hub/$slug"
                  params={{ hub: p.hub, slug: p.slug }}
                  className="text-foreground/55 hover:text-foreground transition-colors"
                >
                  {p.title}
                </Link>
              )}
            </span>
          ))}
        </ProjectIndexRow>
    </section>
  );
}

function ProjectIndexRow({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.querySelectorAll(":scope > [data-line-break]").forEach((b) => b.remove());
      const items = [...el.children] as HTMLElement[];
      const dividers = items.map((it) => it.querySelector<HTMLElement>("[data-divider]"));
      dividers.forEach((d) => d && (d.style.display = ""));
      const rowGap = parseFloat(getComputedStyle(el).rowGap) || 0;
      // Top to bottom: each decision only moves the items after it.
      const startsLine = (i: number) =>
        items[i].getBoundingClientRect().top >= items[i - 1].getBoundingClientRect().bottom - 1;
      for (let i = 1; i < items.length; i++) {
        const d = dividers[i];
        if (!d || !startsLine(i)) continue;
        d.style.display = "none";
        if (startsLine(i)) continue;
        const br = document.createElement("span");
        br.dataset.lineBreak = "";
        br.setAttribute("aria-hidden", "true");
        // Full-width and zero-height: a line of its own, with the row gap it
        // adds cancelled so the spacing between lines stays even.
        br.style.cssText = `flex-basis:100%;height:0;margin-top:${-rowGap}px`;
        el.insertBefore(br, items[i]);
      }
    };
    fit();
    document.fonts?.ready.then(fit);
    let width = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      fit();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
