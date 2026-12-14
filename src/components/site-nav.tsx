import { Link, useRouterState } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";

import { glassButton, trackSheen } from "./glass-button";

/** The discipline filters that drop down beneath PROJECTS. */
const NAV = {
  projects: [
    { label: "Experiential", tag: "Experiential" as const },
    { label: "Production / Scenic", tag: "Production/Scenic" as const },
    { label: "Architecture", tag: "Architecture" as const },
  ],
};

export function SiteNav({
  variant = "top",
  leading,
}: {
  variant?: "top" | "top-transparent";
  /** A page's own control for the header's left group, after the compact
   *  identity (tablet and up only; phones show just the identity there) —
   *  the project pages' Back to Projects. */
  leading?: React.ReactNode;
  /** legacy prop, ignored */
  mixBlend?: boolean;
}) {
  /* "top-transparent" is the homepage (and the Sphere Zone page): the header
     starts restrained over the hero — but only while the large identity is on
     screen, so the compact one never sits on bare imagery — and takes its full backing once the
     page is scrolled. Everywhere else it has its full backing from the start. */
  const isTransparent = variant === "top-transparent";
  const location = useRouterState({ select: (s) => s.location });
  const href = location.href;
  const pathname = location.pathname;
  const activeTag = (location.search as { tag?: string }).tag;

  /* ── Header state ─────────────────────────────────────────────────────

     scrolled   — the page has moved, so the header takes its full backing.
     panelOpen  — a project window is open over the feed. ProjectPanel marks
                  <html data-panel-open> and sets --header-accent there; the
                  CSS tints the header from that, so all this needs to know
                  is that a project is up (the compact identity shows). */
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [panelOpen, setPanelOpen] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setPanelOpen(root.hasAttribute("data-panel-open"));
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["data-panel-open"] });
    return () => mo.disconnect();
  }, []);

  /* The compact REID GRAHAM name (the subtitle stays with the large
     identity only — Reid, December 14). Where a page carries
     the large stacked identity (the homepage hero, marked
     data-hero-identity), the compact one only appears once that has
     scrolled fully up under the header — so the two are never on screen
     together. Pages without one show it from the start. */
  const [heroGone, setHeroGone] = useState(variant === "top");
  useEffect(() => {
    const hero = document.querySelector("[data-hero-identity]");
    if (!hero) {
      setHeroGone(true);
      return;
    }
    const io = new IntersectionObserver(([entry]) => setHeroGone(!entry.isIntersecting), {
      rootMargin: "-64px 0px 0px 0px",
    });
    io.observe(hero);
    return () => io.disconnect();
  }, [pathname]);
  const showIdentity = heroGone || panelOpen;

  /* ── PROJECTS reveal ──────────────────────────────────────────────────

     Clicking PROJECTS drops the three disciplines down beneath it as a
     short stack, each sliding and fading in, top first. PROJECTS and LET'S
     CONNECT! hold their places — the stack is absolutely positioned, so
     nothing else on the page moves. (Reid chose the stack over unfolding
     them sideways along the row, December 14.) */
  const [projectsOpen, setProjectsOpen] = useState(false);
  const projectsRef = useRef<HTMLLIElement>(null);
  const projectsButtonRef = useRef<HTMLButtonElement>(null);

  const closeProjects = useCallback((refocus = false) => {
    setProjectsOpen(false);
    if (refocus) projectsButtonRef.current?.focus();
  }, []);

  // Navigating anywhere folds it away.
  useEffect(() => setProjectsOpen(false), [href]);

  // Outside click and Escape close it.
  useEffect(() => {
    if (!projectsOpen) return;
    const onPointer = (e: PointerEvent) => {
      if (!projectsRef.current?.contains(e.target as Node)) closeProjects();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeProjects(true);
      }
    };
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [projectsOpen, closeProjects]);

  const onHome = pathname === "/";
  const projectsActive = projectsOpen || (onHome && !activeTag);

  return (
    <>
      {/* The header's backing: a progressive blur that is strongest at the
          top edge and dissolves into the page, with a soft wash and a
          localized shade behind the buttons. Purely visual and never
          interactive. Its styling, and the project tint it takes while a
          project window is open, live in styles.css under "Site header". */}
      <div
        className="site-header-backdrop"
        data-restrained={isTransparent && !scrolled && !showIdentity ? "true" : "false"}
        data-reveal={projectsOpen ? "open" : "closed"}
        aria-hidden
      >
        <span className="site-header-backdrop__blur site-header-backdrop__blur--1" />
        <span className="site-header-backdrop__blur site-header-backdrop__blur--2" />
        <span className="site-header-backdrop__blur site-header-backdrop__blur--3" />
        <span className="site-header-backdrop__blur site-header-backdrop__blur--4" />
        <span className="site-header-backdrop__local site-header-backdrop__local--1" />
        <span className="site-header-backdrop__local site-header-backdrop__local--2" />
        <span className="site-header-backdrop__wash" />
        <span className="site-header-backdrop__shade" />
      </div>

      <nav
        className={
          /* Single row at every width: identity left, PROJECTS and LET'S
             CONNECT! right — phones included.

             The bar is pointer-events-none and only its controls opt back in,
             so its empty middle never swallows clicks meant for the page
             underneath (the hero wordmark sits right under it). */
          "fixed top-0 left-0 w-full z-[110] px-4 sm:px-6 md:px-10 py-4 md:py-6 flex items-start md:items-center justify-end gap-3 md:gap-6 pointer-events-none"
        }
      >
        {/* Compact identity — the way home from anywhere. Hidden (and taken
            out of the tab order) while the homepage's own large identity is
            still on screen, so there is only ever one. */}
        <div
          className="site-nav-leading mr-auto flex min-w-0 items-center gap-6 max-md:h-[26px]"
        >
        <Link
          to="/"
          className="site-identity"
          data-visible={showIdentity ? "true" : "false"}
          aria-hidden={!showIdentity}
          tabIndex={showIdentity ? undefined : -1}
          aria-label="Reid Graham Design — home"
        >
          <span className="site-identity__name">Reid Graham</span>{" "}
          <span className="site-identity__suffix">Design</span>
        </Link>
        {leading && (
          <div className="hidden md:flex pointer-events-auto">
            {leading}
          </div>
        )}
        </div>


        {/* The same bar at every size (Reid, Dec 14: the phone's old MENU and
            its full-screen page felt like a separate site). Phones stack
            PROJECTS over LET'S CONNECT!, equal width, beside the name; there
            PROJECTS goes to the top of the homepage — the feed and its three
            category buttons — instead of opening the dropdown. */}
        <ul className="flex shrink-0 flex-col items-stretch gap-1.5 md:flex-row md:items-center justify-end md:gap-3 pointer-events-auto">
          <li className="md:hidden">
            <Link
              to="/"
              onClick={(e) => {
                if (onHome && !activeTag) {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              className={glassButton({
                sheen: true,
                className: `text-button text-button--sized w-full justify-center${onHome && !activeTag ? " is-active" : ""}`,
              })}
            >
              PROJECTS
            </Link>
          </li>
          <li ref={projectsRef} className="nav-projects hidden md:block">
            <button
              ref={projectsButtonRef}
              type="button"
              onClick={() => setProjectsOpen((open) => !open)}
              onMouseMove={trackSheen}
              aria-expanded={projectsOpen}
              aria-controls="nav-project-categories"
              className={glassButton({
                sheen: true,
                className: `text-button text-button--sized${projectsActive ? " is-active" : ""}`,
              })}
            >
              PROJECTS
            </button>
            {/* After the button in the DOM, so Tab moves from PROJECTS into
                the disciplines; drawn beneath it by CSS.
                Inert while folded, so the hidden links can't be reached. */}
            <ul
              id="nav-project-categories"
              className="nav-reveal"
              data-open={projectsOpen ? "true" : undefined}
              inert={!projectsOpen}
            >
              {NAV.projects.map((p, i) => (
                <li key={p.tag} style={{ "--i": i } as React.CSSProperties}>
                  <Link
                    to="/"
                    search={{ tag: p.tag }}
                    onClick={() => closeProjects()}
                    onMouseMove={trackSheen}
                    className={glassButton({
                      sheen: true,
                      className: `text-button text-button--sized w-full justify-center${
                        onHome && activeTag === p.tag ? " is-active" : ""
                      }`,
                    })}
                  >
                    {p.label}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
          {/* Visualizations: nav entry pulled while that section is still a
              work in progress. The route, its pages, and every link into it
              from elsewhere on the site are untouched — this only removes
              the one path a visitor browsing normally would find it through.
              Restore by putting this <li> back. */}
          <li>
            <Link
              to="/contact"
              activeProps={{
                className: glassButton({ sheen: true, className: "text-button text-button--sized max-md:w-full max-md:justify-center is-active" }),
              }}
              onMouseMove={trackSheen}
              className={glassButton({ sheen: true, className: "text-button text-button--sized max-md:w-full max-md:justify-center" })}
              aria-label="Let's connect"
            >
              {/* Phones say CONNECT (Reid, Dec 14). */}
              <span className="hidden md:inline">LET'S CONNECT!</span>
              <span className="md:hidden" aria-hidden>CONNECT</span>
            </Link>
          </li>
        </ul>
      </nav>

    </>
  );
}
