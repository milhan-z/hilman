"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup, LazyMotion, m, useReducedMotion } from "framer-motion";
import { curatedOrder } from "@/lib/works-order";
import { ProjectCard } from "./project-card";
import { EntryMeta } from "./ui";
import { STREAMS, type Project, type Stream, type TagRow } from "@/lib/types";
import { cn } from "@/lib/utils";

const STREAM_ACCENT: Record<Stream, string> = {
  "visual-design": "var(--pen)",
  "visual-stories": "var(--red)",
  "digital-lab": "var(--cyan)",
};

const streamKeys = Object.keys(STREAMS) as Stream[];
const EASE = [0.16, 1, 0.3, 1] as const;

/** The animation engine arrives after the grid does — see components/motion-features.ts. */
const loadMotionFeatures = () => import("./motion-features").then((mod) => mod.default);

const streamFrom = (value: string | null): Stream | undefined =>
  streamKeys.includes(value as Stream) ? (value as Stream) : undefined;

type SortKey = "curated" | "newest" | "oldest" | "az";
const SORTS: { key: SortKey; label: string }[] = [
  { key: "curated", label: "Curated" },
  { key: "newest", label: "Newest" },
  { key: "oldest", label: "Oldest" },
  { key: "az", label: "A–Z" },
];

/**
 * From how many works searching, sorting and filtering are worth their space.
 * Under it the list is its own index: with four works on a phone, six rows of
 * controls stood between the title and the first one.
 */
const ENOUGH_TO_BROWSE = 8;

/**
 * Client-side Works explorer — search + stream + tag + sort all filter the
 * in-memory list instantly (no navigation, no loading) and animate the grid
 * with shared-layout transitions. Built to stay usable as the archive grows.
 *
 * The filter lives in the address (`?stream=`, `?tag=`) and is read from it
 * here, after hydration, because /works is a static page: the server renders
 * every project once, and a link to a filtered view narrows that grid in
 * place. Back and forward restore it the same way.
 */
export function WorksExplorer({ projects, tags }: { projects: Project[]; tags: TagRow[] }) {
  const reduced = useReducedMotion();
  const [stream, setStream] = useState<Stream | undefined>(undefined);
  const [tag, setTag] = useState<string | undefined>(undefined);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("curated");
  // False for the render the server sends, true once the grid is on screen.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    setSettled(true);
    const restore = () => {
      const params = new URLSearchParams(window.location.search);
      setStream(streamFrom(params.get("stream")));
      setTag(params.get("tag") || undefined);
    };
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = projects.filter((p) => {
      if (stream && p.stream !== stream) return false;
      if (tag && !(p.tags ?? []).some((t) => t.slug === tag)) return false;
      if (q) {
        const hay = [p.title, p.subtitle, p.excerpt, ...(p.tags ?? []).map((t) => t.name)]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const time = (p: Project) => {
      const published = p.published_at ? Date.parse(p.published_at) : NaN;
      return Number.isFinite(published) ? published : p.year ? Date.UTC(p.year, 0, 1) : 0;
    };
    list.sort((a, b) => {
      if (sort === "newest") return time(b) - time(a);
      if (sort === "oldest") return time(a) - time(b);
      if (sort === "az") return a.title.localeCompare(b.title);
      return curatedOrder(a, b);
    });
    return list;
  }, [projects, stream, tag, query, sort]);

  function syncUrl(nextStream?: Stream, nextTag?: string) {
    const params = new URLSearchParams();
    if (nextStream) params.set("stream", nextStream);
    if (nextTag) params.set("tag", nextTag);
    const q = params.toString();
    window.history.replaceState(null, "", q ? `/works?${q}` : "/works");
  }
  const pickStream = (next?: Stream) => {
    setStream(next);
    syncUrl(next, tag);
  };
  const pickTag = (next?: string) => {
    setTag(next);
    syncUrl(stream, next);
  };
  const reset = () => {
    setStream(undefined);
    setTag(undefined);
    setQuery("");
    syncUrl(undefined, undefined);
  };

  const anyFilter = stream || tag || query.trim();
  const browsable = projects.length >= ENOUGH_TO_BROWSE;
  // A tab for a stream with nothing in it leads to an empty page.
  const streams = streamKeys.filter((key) => projects.some((project) => project.stream === key));

  return (
    <div>
      {browsable && (
        <>
      {/* search + sort */}
      <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search works</span>
          <svg
            aria-hidden
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint"
            width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.3-4.3" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles, tags, descriptions…"
            className="w-full rounded-md border border-line-strong bg-surface py-2.5 pl-10 pr-3 text-base text-ink outline-none transition-colors placeholder:text-faint focus:border-pen focus:ring-1 focus:ring-pen"
          />
        </label>
        <div className="flex items-center gap-2 font-mono text-2xs uppercase tracking-wider text-faint">
          <span>sort</span>
          <div className="flex rounded-md border border-line-strong p-0.5">
            {SORTS.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setSort(s.key)}
                aria-pressed={sort === s.key}
                className={cn(
                  "notebook-choice min-h-11 rounded px-2.5 py-1",
                  sort === s.key ? "bg-hl text-hl-ink font-semibold" : "text-soft"
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* filing tabs */}
      {/* Tabs sit on a baseline. When they wrap — and at 390px the fourth one
          does — the first row floats away from the border it is supposed to
          rest on and the whole metaphor comes apart. So on a phone they are a
          rail instead: one baseline, swipe for the rest, nothing hidden and
          nothing removed. From `sm` up they all fit and it wraps as before. */}
      <nav
        aria-label="Work streams"
        className={cn(
          "mt-6 flex items-end gap-1 border-b-2 border-line-strong",
          "overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          "sm:flex-wrap sm:overflow-x-visible"
        )}
      >
        {[undefined, ...streams].map((s) => {
          const active = stream === s;
          return (
            <button
              key={s ?? "all"}
              type="button"
              onClick={() => pickStream(s)}
              aria-pressed={active}
              className={cn(
                "notebook-choice relative min-h-[44px] shrink-0 translate-y-[2px] rounded-t-md border border-b-0 px-4 py-2.5 font-mono text-2xs uppercase tracking-widest",
                active ? "border-line-strong bg-surface font-bold text-ink" : "border-transparent text-faint"
              )}
              style={active && s ? { boxShadow: `inset 0 3px 0 ${STREAM_ACCENT[s]}` } : undefined}
            >
              {s ? STREAMS[s].name : "Everything"}
            </button>
          );
        })}
      </nav>

      {/* tag chips */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {tags.length > 0 && <span className="font-hand text-lg text-faint">filter:</span>}
        {tags.map((t) => {
          const active = tag === t.slug;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => pickTag(active ? undefined : t.slug)}
              aria-pressed={active}
              className={cn(
                "notebook-choice inline-flex min-h-11 items-center rounded-[4px] border px-3 py-1 font-mono text-2xs uppercase tracking-wide",
                active ? "border-transparent bg-hl text-hl-ink font-semibold" : "border-line-strong text-soft"
              )}
            >
              {t.name}
            </button>
          );
        })}
        {anyFilter && (
          <button type="button" onClick={reset} className="ml-1 inline-flex min-h-11 items-center px-3 font-mono text-2xs uppercase tracking-wider text-red underline-offset-4 hover:underline focus-visible:underline">
            clear ✕
          </button>
        )}
      </div>
        </>
      )}
      {/* A link can still arrive with a filter in it (a tag on a work's page). */}
      {!browsable && anyFilter && (
        <p className="mt-10 flex flex-wrap items-center gap-x-4">
          <span className="text-soft">
            Showing {[stream && STREAMS[stream].name, tag && (tags.find((t) => t.slug === tag)?.name ?? tag)].filter(Boolean).join(", ")}.
          </span>
          <button type="button" onClick={reset} className="min-h-11 text-sm font-medium text-pen underline underline-offset-4">Show everything</button>
        </p>
      )}

      <p className="sr-only" role="status" aria-live="polite">{filtered.length} {filtered.length === 1 ? "project" : "projects"} found.</p>
      {browsable && <EntryMeta
        className="mt-6"
        items={[
          `${filtered.length} ${filtered.length === 1 ? "entry" : "entries"}`,
          stream ? STREAMS[stream].name : "all streams",
          tag ? `#${tag}` : null,
          query.trim() ? `“${query.trim()}”` : null,
        ]}
      />}

      {/* animated grid */}
      <div className={browsable ? "mt-6" : "mt-10"}>
        {/* An empty archive and an empty filter result are different facts. */}
        {projects.length === 0 ? (
          <div className="dotgrid rounded-lg border border-dashed border-line-strong p-12 text-center">
            <p className="font-display text-lg text-soft">No published work yet.</p>
            <p className="mt-2 font-hand text-lg text-soft">
              projects appear here as they are finished
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="dotgrid rounded-lg border border-dashed border-line-strong p-12 text-center">
            <p className="font-display text-lg text-soft">Nothing matches that yet.</p>
            <button type="button" onClick={reset} className="mt-2 min-h-11 px-3 font-hand text-lg text-pen underline-offset-4 hover:underline focus-visible:underline">
              clear the filters
            </button>
          </div>
        ) : (
          <LazyMotion features={loadMotionFeatures} strict>
            <LayoutGroup>
              {/* Three columns waited for `xl`, not `lg`. Measured at the old
                  breakpoint: a card was 323px wide at 768 and 289px at 1024 —
                  the third column arrived before the cards could afford it, so
                  a wider screen handed you a smaller project. They now keep
                  growing through the tablet range and go three-up at 1280,
                  where there is genuinely room for three. */}
              <m.div layout={!reduced} className={cn("grid gap-6 sm:grid-cols-2", browsable ? "xl:grid-cols-3" : "lg:gap-8")}>
                {/* Not animated on the first render: the cards the server sends
                    are drawn where they belong. Letting each one animate in
                    from opacity 0 meant the HTML shipped an invisible grid, and
                    the archive stayed blank until the JavaScript arrived.
                    Cards a filter brings back still fade in. */}
                <AnimatePresence mode="popLayout" initial={settled}>
                  {filtered.map((p, i) => (
                    <m.div
                      key={p.id}
                      layout={!reduced}
                      initial={reduced ? false : { opacity: 0, scale: 0.96, y: 12 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={reduced ? undefined : { opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.4, ease: EASE }}
                    >
                      <ProjectCard project={p} first={i === 0} />
                    </m.div>
                  ))}
                </AnimatePresence>
              </m.div>
            </LayoutGroup>
          </LazyMotion>
        )}
      </div>
    </div>
  );
}
