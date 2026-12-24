import { PaperCard } from "./bits/paper-card";
import { WorkTransition, workPhotoName } from "./bits/work-transition";
import { Pic } from "./cld-image";
import { Stamp, Tag } from "./ui";
import { ReaderTally } from "./reader-tally";
import { STREAMS, type Project } from "@/lib/types";
import { cn } from "@/lib/utils";

const STREAM_SHORT: Record<string, string> = {
  "visual-design": "DESIGN",
  "visual-stories": "FILM & PHOTO",
  "digital-lab": "CODE",
};

const STREAM_COLOR: Record<string, string> = {
  "visual-design": "text-pen",
  "visual-stories": "text-red",
  "digital-lab": "text-cyan",
};

/**
 * `first`: this card's photograph is the largest thing on the first screen, so
 * the browser asks for it ahead of everything else. The others wait until they
 * are near, the second one too: on a phone it is a whole screen further down.
 */
export function ProjectCard({ project, first = false }: { project: Project; first?: boolean }) {
  const tags = project.tags ?? [];
  // An interface is recognised by its top left corner: its name, its menu,
  // its first heading. Cropped from the middle it was a grid of grey boxes.
  // A poster or a photograph keeps its middle.
  const crop = project.stream === "digital-lab" ? "object-left-top" : undefined;
  return (
    <PaperCard
      href={`/works/${project.slug}`}
      seed={project.id}
      // No overflow-hidden here: it would clip the lifted shadow. The photo
      // clips itself, and it never reaches the card's rounded corners.
      className="group flex flex-col rounded-md border border-line bg-surface hover:border-line-strong"
    >
      {/* filed-under header */}
      <div className="flex items-center justify-between border-b border-line px-3 py-1.5">
        <span
          className={cn(
            "font-mono text-2xs font-semibold uppercase tracking-widest",
            STREAM_COLOR[project.stream] ?? "text-pen"
          )}
        >
          {STREAM_SHORT[project.stream] ?? STREAMS[project.stream].name}
        </span>
        {project.year && <span className="font-mono text-2xs text-soft tnum">{project.year}</span>}
      </div>

      <div className="relative aspect-[4/3] overflow-hidden bg-n-100">
        {/* The photograph that becomes the work's cover when the card is opened. */}
        <WorkTransition name={workPhotoName(project.id)}>
          <Pic
            src={project.thumbnail_public_id}
            alt={`${project.title}: ${project.subtitle ?? STREAMS[project.stream].name}`}
            fill
            loading={first ? "eager" : "lazy"}
            fetchPriority={first ? "high" : undefined}
            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 620px"
            className={crop}
          />
        </WorkTransition>
        {project.featured && (
          <span className="absolute right-2.5 top-2.5">
            <Stamp tone="hl" className="shadow-sticky">pinned</Stamp>
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h2 className="font-display text-xl font-semibold leading-snug tracking-tight transition-colors duration-fast group-hover:text-pen sm:text-2xl">
          {project.title}
        </h2>
        {(project.subtitle || project.excerpt) && <p className="mt-2 leading-relaxed text-soft">{project.subtitle || project.excerpt}</p>}
        {project.meta?.role && <p className="mt-3 text-sm text-soft"><span className="text-ink">My part:</span> {project.meta.role}</p>}
        {/* Always there, and gone while it holds nothing: the count may only be
            known once this browser has looked in its memory. */}
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4 empty:hidden">
          {tags.slice(0, 3).map((t) => (
            <Tag key={t.id}>{t.name}</Tag>
          ))}
          <ReaderTally
            kind="project"
            id={project.id}
            reads={project.reads}
            className="ml-auto pl-2 font-mono text-2xs uppercase tracking-wider text-faint tnum"
          />
        </div>
      </div>
    </PaperCard>
  );
}
