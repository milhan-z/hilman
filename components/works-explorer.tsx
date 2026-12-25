"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { AnimatePresence, LayoutGroup, LazyMotion, m, useReducedMotion } from "framer-motion";
import { ProjectCard } from "./project-card";
import { STREAMS, type Project, type Stream, type TagRow } from "@/lib/types";
import { cn } from "@/lib/utils";
import { fieldAddress, fieldFrom, shelves, toolsIn } from "@/lib/works-fields";
import { frontOf, places } from "@/lib/works-places";

const STREAM_ACCENT: Record<Stream, string> = {
  "visual-design": "var(--pen)",
  "visual-stories": "var(--red)",
  "digital-lab": "var(--cyan)",
};

const EASE = [0.16, 1, 0.3, 1] as const;

/** Which card was opened, for as long as this tab is. */
const OPENED = "hilman:opened";
const browserSession = () => {
  try {
    return window.sessionStorage;
  } catch {
    return null; // Switched off: then Back is only a page, as it always was.
  }
};

/** The animation engine arrives after the grid does — see components/motion-features.ts. */
const loadMotionFeatures = () => import("./motion-features").then((mod) => mod.default);

/** Before the paint in a browser; on the server there is no paint to be before. */
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * From how many works a search field is worth its space. Under it the list is
 * its own index: three shelves, and every work on them in two or three screens.
 */
const ENOUGH_TO_SEARCH = 16;

/**
 * Works, on three shelves: code, film and photo, design. Whoever comes for
 * one of them presses its name and sees nothing else, with the tools behind
 * it; whoever comes for Hilman scrolls through all three.
 *
 * The choice lives in the address (`?stream=code`, `?tag=`) and is read from
 * it here, after hydration, because /works is a static page: the server
 * renders every project once, and a link to one field narrows that list in
 * place. Back and forward restore it the same way.
 */
export function WorksExplorer({ projects, tags }: { projects: Project[]; tags: TagRow[] }) {
  const reduced = useReducedMotion();
  const [stream, setStream] = useState<Stream | undefined>(undefined);
  const [tag, setTag] = useState<string | undefined>(undefined);
  const [query, setQuery] = useState("");
  // False for the render the server sends, true once the grid is on screen.
  const [settled, setSettled] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  useBeforePaint(() => {
    setSettled(true);
    const restore = () => {
      const params = new URLSearchParams(window.location.search);
      setStream(fieldFrom(params.get("stream")));
      setTag(params.get("tag") || undefined);
    };
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  // Back from a work, the keyboard goes on from the card that opened it. A
  // mouse gets no ring for that, and somebody who came here another way still
  // has the focus on what they pressed, so nothing is taken from them.
  useEffect(() => {
    const opened = browserSession()?.getItem(OPENED);
    browserSession()?.removeItem(OPENED);
    const [address, card] = opened?.split(" ") ?? [];
    if (!card || address !== window.location.pathname + window.location.search || document.activeElement !== document.body) return;
    root.current?.querySelector<HTMLAnchorElement>(`a[href="${card}"]`)?.focus({ preventScroll: true });
  }, []);
  const remember = (event: MouseEvent) => {
    const card = (event.target as HTMLElement).closest<HTMLAnchorElement>("a[data-place]")?.getAttribute("href");
    if (card) browserSession()?.setItem(OPENED, `${window.location.pathname + window.location.search} ${card}`);
  };

  const all = useMemo(() => shelves(projects), [projects]);
  const shown = useMemo(() => {
    const words = query.trim().toLowerCase();
    return shelves(projects.filter((project) => {
      if (stream && project.stream !== stream) return false;
      if (tag && !(project.tags ?? []).some((own) => own.slug === tag)) return false;
      return !words || [project.title, project.subtitle, project.excerpt, project.meta?.role, ...(project.meta?.tools ?? []), ...(project.tags ?? []).map((own) => own.name)]
        .filter(Boolean).join(" ").toLowerCase().includes(words);
    }));
  }, [projects, stream, tag, query]);
  const count = shown.reduce((sum, shelf) => sum + shelf.works.length, 0);

  /** A field is a place somebody went to: Back returns to the one before it. */
  const pick = (next?: Stream) => {
    if (next !== stream || tag) window.history.pushState(null, "", fieldAddress(next));
    setStream(next);
    setTag(undefined);
    setQuery("");
  };

  /**
   * "See all" is asked halfway down the page and leads to the top of a longer
   * list. The button is not there any more by then, so the keyboard goes on
   * from the tab of the field that was asked for.
   */
  const seeAll = (field: Stream) => {
    pick(field);
    top.current?.scrollIntoView({ block: "start", behavior: "instant" });
    top.current?.querySelector<HTMLButtonElement>(`[data-field="${field}"]`)?.focus({ preventScroll: true });
  };

  // An empty archive and an empty answer are different facts.
  if (projects.length === 0) {
    return (
      <div className="dotgrid mt-10 rounded-lg border border-dashed border-line-strong p-12 text-center">
        <p className="font-display text-lg text-soft">No published work yet.</p>
        <p className="mt-2 font-hand text-lg text-soft">projects appear here as they are finished</p>
      </div>
    );
  }

  // The page about everything shows the front of each shelf; whoever picked a
  // field or is looking for something gets all there is.
  const browsing = !stream && !tag && !query.trim();
  const tools = stream ? toolsIn(all.find((shelf) => shelf.stream === stream)?.works ?? []) : [];

  return (
    <div ref={root} onClickCapture={remember}>
      <div ref={top} className="mt-8 flex scroll-mt-20 flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b-2 border-line-strong">
        {/* Index tabs on one line. All four have to be in sight on a phone, or
            whoever came for the last one never learns it is there: the numbers
            stay off it there, and very large text can still be swiped. */}
        <nav aria-label="Fields" className="flex max-w-full items-end overflow-x-auto [scrollbar-width:none] sm:gap-1 [&::-webkit-scrollbar]:hidden">
          {[undefined, ...all.map((shelf) => shelf.stream)].map((field) => {
            const active = stream === field;
            return (
              <button
                key={field ?? "all"}
                type="button"
                data-field={field}
                onClick={() => pick(field)}
                aria-pressed={active}
                className={cn(
                  "notebook-choice min-h-12 shrink-0 translate-y-[2px] rounded-t-md border-2 border-b-0 px-[0.7rem] text-base font-medium after:hidden focus-visible:!-outline-offset-4 sm:px-5",
                  active ? "border-line-strong bg-paper text-ink" : "border-transparent text-soft"
                )}
                style={active ? { boxShadow: `inset 0 3px 0 ${field ? STREAM_ACCENT[field] : "var(--hl)"}` } : undefined}
              >
                {field ? STREAMS[field].name : "All"}{" "}
                <span className="tnum text-sm font-normal text-soft max-sm:sr-only">{field ? all.find((shelf) => shelf.stream === field)?.works.length : projects.length}</span>
              </button>
            );
          })}
        </nav>
        {projects.length >= ENOUGH_TO_SEARCH && (
          <label className="mb-3 w-full sm:w-72">
            <span className="sr-only">Search works</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search a title or a tool"
              className="min-h-11 w-full rounded-md border border-line-strong bg-surface px-3 text-base text-ink outline-none transition-colors placeholder:text-faint focus:border-pen focus:ring-1 focus:ring-pen"
            />
          </label>
        )}
      </div>

      {/* A link can arrive with a tag in it, from a work's own page. */}
      {tag && (
        <p className="mt-6 flex flex-wrap items-center gap-x-4">
          <span className="text-soft">Showing {tags.find((own) => own.slug === tag)?.name ?? tag}.</span>
          <button type="button" onClick={() => pick(undefined)} className="min-h-11 text-sm font-medium text-pen underline underline-offset-4">Show everything</button>
        </p>
      )}

      <p className="sr-only" role="status" aria-live="polite">{count} {count === 1 ? "project" : "projects"} found.</p>

      {count === 0 ? (
        <div className="dotgrid mt-10 rounded-lg border border-dashed border-line-strong p-12 text-center">
          <p className="font-display text-lg text-soft">Nothing matches that yet.</p>
          <button type="button" onClick={() => pick(undefined)} className="mt-2 min-h-11 px-3 font-hand text-lg text-pen underline-offset-4 hover:underline focus-visible:underline">
            show everything
          </button>
        </div>
      ) : (
        <LazyMotion features={loadMotionFeatures} strict>
          <LayoutGroup>
            {/* Not animated on the first render: the shelves the server sends
                are drawn where they belong. Letting each one animate in from
                opacity 0 meant the HTML shipped an invisible list, blank until
                the JavaScript arrived. What a choice brings back still fades in. */}
            <AnimatePresence mode="popLayout" initial={settled}>
              {shown.map((shelf, index) => {
                const works = browsing ? frontOf(shelf.works) : shelf.works;
                return (
                <m.section
                  key={shelf.stream}
                  aria-labelledby={`shelf-${shelf.stream}`}
                  layout={reduced ? false : "position"}
                  initial={reduced ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.35, ease: EASE }}
                  className={index === 0 ? "pt-7" : "pt-12 sm:pt-14"}
                >
                  <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                    <h2 id={`shelf-${shelf.stream}`} className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{STREAMS[shelf.stream].name}</h2>
                    <p className="text-soft">{STREAMS[shelf.stream].tagline}</p>
                  </div>
                  {tools.length > 0 && <p className="mt-2 max-w-3xl text-soft">Made with {tools.join(", ")}.</p>}
                  {/* Four prints across on a laptop, two on a phone or a tablet,
                      and never an empty place at the end (lib/works-places.ts). */}
                  <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-6 sm:gap-y-9 xl:grid-cols-4">
                    {places(works.length).map((place, at) => {
                      const project = works[at];
                      return <ProjectCard key={project.id} project={project} place={place} first={index === 0 && at === 0} />;
                    })}
                  </div>
                  {works.length < shelf.works.length && (
                    <button
                      type="button"
                      onClick={() => seeAll(shelf.stream)}
                      className="notebook-choice mt-8 min-h-12 w-full rounded-md border border-line-strong px-6 font-medium text-ink sm:w-auto"
                    >
                      See all {shelf.works.length}<span className="sr-only"> in {STREAMS[shelf.stream].name}</span>
                    </button>
                  )}
                </m.section>
                );
              })}
            </AnimatePresence>
          </LayoutGroup>
        </LazyMotion>
      )}
    </div>
  );
}
