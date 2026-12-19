import { Link, useRouterState } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";

import { glassButton, trackSheen } from "./glass-button";
import { useModalFocus } from "@/hooks/use-modal-focus";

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
  /* ── Phone menu ───────────────────────────────────────────────────────

     Below md the bar is just the name and a three-line button (Reid, Dec 18,
     after brycrasch.com's phone menu). The button opens a small glass pop-up
     under it holding PROJECTS, its three disciplines and CONTACT, over the
     page you're on (Reid, Dec 18: the earlier full-screen black page felt
     disconnected). Tapping anywhere outside it, scrolling or Escape closes it. */
  const [menuOpen, setMenuOpen] = useState(false);
  // PROJECTS' sub-list inside the pop-up; folds again whenever the menu closes.
  const [subOpen, setSubOpen] = useState(false);
  useEffect(() => {
    if (!menuOpen) setSubOpen(false);
  }, [menuOpen]);
  useEffect(() => setMenuOpen(false), [href]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    // Widening past phone size folds it away (the menu doesn't exist there).
    const wide = window.matchMedia("(min-width: 768px)");
    const onWide = () => wide.matches && setMenuOpen(false);
    // Scrolling the page folds it away rather than leaving it floating.
    const startY = window.scrollY;
    const onScroll = () => Math.abs(window.scrollY - startY) > 24 && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    wide.addEventListener("change", onWide);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [menuOpen]);
  // Tab stays within the name, the close button and the menu while open.
  useModalFocus(menuOpen, "nav.site-nav");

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
          /* From md up the bar's edges line up with the page's own margins
             (48px, 64px from lg) — the homepage's large name and the project
             grid — so LET'S CONNECT! no longer sticks out past them (Reid,
             Dec 18; was 40px). */
          "site-nav fixed top-0 left-0 w-full z-[110] px-4 sm:px-6 md:px-12 lg:px-16 py-4 md:py-6 flex items-center justify-end gap-3 md:gap-6 pointer-events-none"
        }
      >
        {/* Phone menu pop-up. First in the bar so the close button draws over
            its tap-away layer, and so its first link takes focus on open.
            Kept mounted (inert while closed) so it can fade both ways. */}
        <div
          id="phone-menu"
          className="phone-menu md:hidden"
          data-open={menuOpen ? "true" : "false"}
          inert={!menuOpen}
          aria-hidden={!menuOpen}
        >
          {/* Clear layer over the page: a tap anywhere outside the pop-up
              closes it (the page stays fully visible underneath). */}
          <div className="phone-menu__away" onClick={() => setMenuOpen(false)} aria-hidden />
          {/* The pop-up reaches up to enclose the three lines, so the close
              X sits inside its top-right corner (Reid, Dec 18). Its width
              follows the buttons, so it always ends before the name. The
              buttons are the site's own glass buttons (`text-button`), the
              same as the homepage pills. */}
          <div className="phone-menu__panel">
            {/* Room for the X in the corner (no label — Reid, Dec 18). */}
            <span className="phone-menu__top" aria-hidden />
            <ul className="phone-menu__list">
              <li>
                {onHome ? (
                  /* The homepage already shows the three disciplines at its
                     top, so here PROJECTS just takes you back up to them
                     rather than repeating them (Reid, Dec 18). */
                  <Link
                    to="/"
                    onClick={(e) => {
                      e.preventDefault();
                      setMenuOpen(false);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className={glassButton({ className: "text-button glass-button--simple phone-menu__row" })}
                  >
                    <span>PROJECTS</span>
                  </Link>
                ) : (
                  <>
                    <button
                      type="button"
                      className={glassButton({ className: `text-button glass-button--simple phone-menu__row${subOpen ? " is-active" : ""}` })}
                      aria-expanded={subOpen}
                      aria-controls="phone-menu-projects"
                      onClick={() => setSubOpen((o) => !o)}
                    >
                      <span>PROJECTS</span>
                      {/* The project galleries' arrow, turned to point down,
                          sitting right beside the label. */}
                      <svg className="phone-menu__chevron" viewBox="0 0 16 16" width="14" height="14" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3.5 6 8 10.5 12.5 6" />
                      </svg>
                    </button>
                    <div id="phone-menu-projects" className="phone-menu__sub" data-open={subOpen ? "true" : "false"} inert={!subOpen}>
                      <ul className="phone-menu__sub-inner">
                        {NAV.projects.map((p) => (
                          <li key={p.tag}>
                            <Link
                              to="/"
                              search={{ tag: p.tag }}
                              onClick={() => setMenuOpen(false)}
                              className={glassButton({ className: "text-button glass-button--simple phone-menu__subitem" })}
                            >
                              {p.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </>
                )}
              </li>
              <li>
                <Link
                  to="/contact"
                  onClick={() => setMenuOpen(false)}
                  className={glassButton({ className: "text-button glass-button--simple phone-menu__row" })}
                  activeProps={{ className: glassButton({ className: "text-button glass-button--simple phone-menu__row is-active" }) }}
                >
                  {/* CONTACT here rather than LET'S CONNECT! (Reid, Dec 18). */}
                  <span>CONTACT</span>
                </Link>
              </li>
            </ul>
          </div>
        </div>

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


        {/* Phones: a three-line button that turns into a close mark and
            opens the menu page above (Reid, Dec 18 — replaces the stacked
            PROJECTS / CONNECT buttons of Dec 14). */}
        <button
          type="button"
          className="phone-menu-toggle md:hidden pointer-events-auto"
          data-open={menuOpen ? "true" : "false"}
          aria-expanded={menuOpen}
          aria-controls="phone-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span aria-hidden />
          <span aria-hidden />
          <span aria-hidden />
        </button>

        {/* From md up: PROJECTS (with its dropdown) and LET'S CONNECT!. */}
        <ul className="hidden md:flex shrink-0 flex-row items-center justify-end gap-3 pointer-events-auto">
          <li ref={projectsRef} className="nav-projects">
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
                className: glassButton({ sheen: true, className: "text-button text-button--sized is-active" }),
              }}
              onMouseMove={trackSheen}
              className={glassButton({ sheen: true, className: "text-button text-button--sized" })}
              aria-label="Let's connect"
            >
              LET'S CONNECT!
            </Link>
          </li>
        </ul>
      </nav>

    </>
  );
}
