import { useModalFocus } from '@/hooks/use-modal-focus';
import { Link, useRouterState } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";

import { CloseMark, GlassButton, glassButton, trackSheen } from "./glass-button";

/** Everything the nav offers, in one place, so the desktop bar and the phone
 *  overlay can't drift apart. `sub` items are the discipline filters that hang
 *  off PROJECTS — a hover dropdown on desktop, indented pills on the phone. */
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
   *  identity (tablet and up) — the project pages' Back to Projects. */
  leading?: React.ReactNode;
  /** legacy prop, ignored */
  mixBlend?: boolean;
}) {
  /* "top-transparent" is the homepage (and the Sphere Zone page): the header
     starts restrained over the hero — but only while the large identity is on
     screen, so the compact one never sits on bare imagery — and takes its full backing once the
     page is scrolled. Everywhere else it has its full backing from the start. */
  const isTransparent = variant === "top-transparent";
  const [menuOpen, setMenuOpen] = useState(false);

  /* Any navigation closes the overlay. Watching the router rather than
     handling it link-by-link means back/forward and the wordmark close it too. */
  useModalFocus(menuOpen, "#site-menu");
  const location = useRouterState({ select: (s) => s.location });
  const href = location.href;
  const pathname = location.pathname;
  const activeTag = (location.search as { tag?: string }).tag;
  useEffect(() => setMenuOpen(false), [href]);

  // Escape closes, and the page behind is held still while it's open.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);

    /* Turning the phone to landscape can cross into md, where the overlay is
       display:none but its scroll lock would still be in force — the page
       behind would be frozen with nothing on screen explaining why. Crossing
       the breakpoint closes it. */
    const mq = window.matchMedia("(min-width: 768px)");
    const onCross = () => {
      if (mq.matches) setMenuOpen(false);
    };
    mq.addEventListener("change", onCross);

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onCross);
      document.body.style.overflow = previous;
    };
  }, [menuOpen]);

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
          /* Single row at every width. Below md the links collapse into one
             MENU control, which keeps the bar one row high everywhere.

             The bar is pointer-events-none and only its controls opt back in,
             so its empty middle never swallows clicks meant for the page
             underneath (the hero wordmark sits right under it). */
          "fixed top-0 left-0 w-full z-[110] px-6 md:px-10 py-4 md:py-6 flex items-center justify-end gap-4 md:gap-6 pointer-events-none"
        }
      >
        {/* Compact identity — the way home from anywhere. Hidden (and taken
            out of the tab order) while the homepage's own large identity is
            still on screen, so there is only ever one. */}
        <div
          className={`site-nav-leading mr-auto flex items-center gap-6${leading ? " site-nav-leading--with-control" : ""}`}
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

        {/* Phone — one control, opening the full-screen menu below. */}
        <GlassButton
          onClick={() => setMenuOpen(true)}
          aria-expanded={menuOpen}
          aria-label="Open menu"
          className="text-button text-button--sized md:hidden pointer-events-auto"
        >
          MENU
        </GlassButton>

        {/* Tablet and up — the full bar. */}
        <ul className="hidden md:flex items-center justify-end gap-2 md:gap-3 pointer-events-auto">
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
            >
              LET'S CONNECT!
            </Link>
          </li>
        </ul>
      </nav>

      {/* Phone menu. Full screen and solid black, so it reads as the site
          stepping aside rather than as a tray over it. The destinations are set
          in the display face at headline scale — the same type the pages use —
          and enter with the site's one text motion, the left-to-right wipe,
          staggered down the list. The discipline filters stay pills, matching
          the dropdown they replace. */}
      {menuOpen && (
        <div
          id="site-menu"
          className="fixed inset-0 z-[120] bg-background md:hidden flex flex-col animate-fade-in-fast"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          {/* Mirrors the bar it opened from — no wordmark there either now. */}
          <div className="flex items-center justify-end gap-4 px-6 py-4">
            <GlassButton
              quiet
              sheen
              onMouseMove={trackSheen}
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
              className="glass-button--touch"
            >
              <CloseMark />
            </GlassButton>
          </div>

          <div className="flex-1 overflow-y-auto px-6 pb-16 pt-8">
            <ul className="flex flex-col gap-7">
              <li>
                <Link
                  to="/"
                  activeOptions={{ exact: true }}
                  className="font-display font-black uppercase tracking-[-0.02em] leading-none text-4xl hover:text-accent transition-colors animate-title-lr block"
                >
                  Projects
                </Link>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {NAV.projects.map((p, i) => (
                    <li key={p.tag}>
                      <Link
                        to="/"
                        search={{ tag: p.tag }}
                        onMouseMove={trackSheen}
                        className={glassButton({
                          sheen: true,
                          className: "text-button text-button--sized animate-title-lr",
                        })}
                        style={{ animationDelay: `${0.08 + i * 0.06}s` }}
                      >
                        {p.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="font-display font-black uppercase tracking-[-0.02em] leading-none text-4xl hover:text-accent transition-colors animate-title-lr block"
                  style={{ animationDelay: "0.26s" }}
                >
                  Connect
                </Link>
                {/* Same pattern as Projects: a pill under the heading, then
                    the email as a plain tappable mailto link (upright, in the
                    site face — it used to sit far below in the old serif
                    italic). */}
                <ul className="mt-4 flex flex-wrap gap-2">
                  <li>
                    <Link
                      to="/contact"
                      hash="about"
                      onMouseMove={trackSheen}
                      className={glassButton({
                        sheen: true,
                        className: "text-button text-button--sized animate-title-lr",
                      })}
                      style={{ animationDelay: "0.32s" }}
                    >
                      About Me
                    </Link>
                  </li>
                </ul>
                <a
                  href="mailto:reidjgraham@gmail.com"
                  className="mt-4 block text-lg text-foreground/70 underline underline-offset-4 decoration-foreground/25 hover:text-accent transition-colors animate-title-lr"
                  style={{ animationDelay: "0.38s" }}
                >
                  reidjgraham@gmail.com
                </a>
              </li>
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
