import { PaperCard } from "./bits/paper-card";
import { WorkTransition, workPhotoName } from "./bits/work-transition";
import { Pic } from "./cld-image";
import { Stamp } from "./ui";
import { ReaderTally } from "./reader-tally";
import { STREAMS, type Project } from "@/lib/types";

/**
 * One work on the shelf: enough of a picture to recognise it, and the words
 * that decide whether to open it. On a phone the picture stands beside the
 * words, so a screen shows five works instead of one.
 *
 * `first`: this card's photograph is on the first screen, so the browser asks
 * for it ahead of everything else. The others wait until they are near.
 */
export function ProjectCard({ project, first = false }: { project: Project; first?: boolean }) {
  // An interface is recognised by its top left corner: its name, its menu,
  // its first heading. Cropped from the middle it was a grid of grey boxes.
  // A poster or a photograph keeps its middle.
  const crop = project.stream === "digital-lab" ? "object-left-top" : undefined;
  const line = project.subtitle || project.excerpt;
  return (
    <PaperCard
      href={`/works/${project.slug}`}
      seed={project.id}
      // No overflow-hidden here: it would clip the lifted shadow. The photo
      // clips itself.
      className="group grid h-full grid-cols-[7rem_minmax(0,1fr)] rounded-md border border-line bg-surface hover:border-line-strong sm:flex sm:flex-col"
    >
      <div className="relative m-3 mr-0 aspect-[4/3] self-start overflow-hidden rounded-[3px] bg-n-100 sm:m-0 sm:aspect-video sm:self-stretch sm:rounded-b-none sm:rounded-t-[5px]">
        {/* The photograph that becomes the work's cover when the card is opened. */}
        <WorkTransition name={workPhotoName(project.id)}>
          <Pic
            src={project.thumbnail_public_id}
            alt={`${project.title}: ${project.subtitle ?? STREAMS[project.stream].name}`}
            fill
            loading={first ? "eager" : "lazy"}
            fetchPriority={first ? "high" : undefined}
            sizes="(max-width: 639px) 112px, (max-width: 1279px) 46vw, 400px"
            className={crop}
          />
        </WorkTransition>
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-3 pl-4 sm:p-5">
        <h3 className="font-display text-lg font-semibold leading-snug tracking-tight text-balance transition-colors duration-fast group-hover:text-pen sm:text-xl">
          {project.title}
        </h3>
        {line && <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-soft sm:mt-1.5 sm:text-base">{line}</p>}
        {project.meta?.role && <p className="mt-2 line-clamp-2 text-sm text-soft max-sm:hidden"><span className="text-ink">My part:</span> {project.meta.role}</p>}
        {/* Always there, and gone while it holds nothing: the count may only be
            known once this browser has looked in its memory. */}
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-sm text-soft empty:hidden sm:pt-4">
          {project.year && <span className="tnum">{project.year}</span>}
          {project.featured && <Stamp tone="hl">pinned</Stamp>}
          <ReaderTally
            kind="project"
            id={project.id}
            reads={project.reads}
            className="ml-auto font-mono text-2xs uppercase tracking-wider text-faint tnum"
          />
        </div>
      </div>
    </PaperCard>
  );
}
