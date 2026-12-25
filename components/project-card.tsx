import Link from "next/link";
import { PaperCard } from "./bits/paper-card";
import { WorkTransition, workPhotoName } from "./bits/work-transition";
import { Pic } from "./cld-image";
import { ReaderTally } from "./reader-tally";
import { mediaSrc } from "@/lib/cloudinary";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { WorkPlace } from "@/lib/works-places";

/**
 * How each place of a shelf (lib/works-places.ts) is drawn. On a phone every
 * card is a print with its words under it, one or two across. From a tablet up
 * a card that takes two places has its words beside the print instead, so the
 * print itself stays the size of its neighbours'; the lead is the exception
 * from a laptop up, where it stands two rows tall with four beside it.
 */
const PLACES: Record<WorkPlace, { card: string; print: string; words: string; title: string; sizes: string }> = {
  one: {
    card: "flex flex-col",
    print: "aspect-[4/3]",
    words: "mt-3",
    title: "text-[1.0625rem] sm:text-lg",
    sizes: "(max-width: 639px) 46vw, (max-width: 1279px) 46vw, 300px",
  },
  pair: {
    card: "flex flex-col xl:col-span-2 xl:grid xl:grid-cols-2 xl:gap-6",
    print: "aspect-[4/3]",
    words: "mt-3 xl:mt-1",
    title: "text-[1.0625rem] sm:text-lg xl:text-xl",
    sizes: "(max-width: 1279px) 46vw, 300px",
  },
  wide: {
    card: "col-span-2 flex flex-col sm:grid sm:grid-cols-2 sm:gap-6",
    print: "aspect-[4/3]",
    words: "mt-3 sm:mt-1",
    title: "text-xl",
    sizes: "(max-width: 639px) 92vw, (max-width: 1279px) 46vw, 300px",
  },
  alone: {
    card: "col-span-2 flex flex-col sm:grid sm:grid-cols-2 sm:gap-6 xl:col-span-4 xl:items-center xl:gap-10",
    print: "aspect-[4/3] xl:aspect-[3/2]",
    words: "mt-3 sm:mt-1",
    title: "text-xl sm:text-2xl xl:text-3xl",
    sizes: "(max-width: 639px) 92vw, (max-width: 1279px) 46vw, 610px",
  },
  lead: {
    card: "col-span-2 flex flex-col sm:grid sm:grid-cols-2 sm:gap-6 xl:row-span-2 xl:flex xl:gap-0",
    print: "aspect-[4/3] xl:aspect-auto xl:flex-1",
    words: "mt-3 sm:mt-1 xl:mt-4",
    title: "text-xl sm:text-2xl",
    sizes: "(max-width: 639px) 92vw, (max-width: 1279px) 46vw, 610px",
  },
};

/**
 * One work on the shelf: a print, and under it what it is. The picture says
 * nothing in words and shows one thing, so the shelf is looked at as a
 * collection and read by its titles.
 *
 * `first`: this print is on the first screen, so the browser asks for it ahead
 * of everything else. The others wait until they are near.
 */
export function ProjectCard({ project, place = "one", first = false }: { project: Project; place?: WorkPlace; first?: boolean }) {
  const look = PLACES[place];
  const line = project.subtitle || project.excerpt;
  const award = project.meta?.award?.trim();
  return (
    <Link href={`/works/${project.slug}`} data-place={place} className={cn("bits-print group min-w-0", look.card)}>
      {/* The print is what lifts; its words stay where they are to be read. */}
      <PaperCard seed={project.id} className={cn("w-full shrink-0 rounded-[4px] border border-line bg-raise", look.print)}>
        <span className="absolute inset-0 overflow-hidden rounded-[3px]">
          {/* The picture that becomes the work's cover when the card is opened. */}
          <WorkTransition name={workPhotoName(project.id)}>
            {mediaSrc(project.thumbnail_public_id) ? (
              <Pic
                src={project.thumbnail_public_id}
                // Its title and what it is are in this same link, right beside it.
                alt=""
                fill
                loading={first ? "eager" : "lazy"}
                fetchPriority={first ? "high" : undefined}
                sizes={look.sizes}
              />
            ) : (
              <LetterPrint project={project} />
            )}
          </WorkTransition>
        </span>
      </PaperCard>

      <div className={cn("min-w-0", look.words)}>
        <h3 className={cn("font-display font-semibold leading-snug tracking-tight text-balance transition-colors duration-fast group-hover:text-pen", look.title)}>{project.title}</h3>
        {line && <p className={cn("mt-1 text-pretty leading-snug text-soft", place === "one" || place === "pair" ? "text-sm sm:text-base sm:leading-snug" : "text-base leading-relaxed")}>{line}</p>}
        {place !== "one" && project.meta?.role && <p className="mt-2 max-w-prose text-sm text-soft max-sm:hidden"><span className="text-ink">My part:</span> {project.meta.role}</p>}
        {/* Always there, and gone while it holds nothing: the count may only be
            known once this browser has looked in its memory. */}
        <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-soft empty:hidden">
          {project.year && <span className="tnum">{project.year}</span>}
          {award && <span><span className="work-award">{award}</span></span>}
          <ReaderTally kind="project" id={project.id} reads={project.reads} className="text-faint tnum" />
        </div>
      </div>
    </Link>
  );
}

/**
 * A work without a picture of its own yet: its first letter, large, on one
 * colour. It belongs to the collection from its first day, and which of the
 * five colours it gets depends on the work alone, so it never changes.
 */
function LetterPrint({ project }: { project: Project }) {
  const letter = project.title.match(/[\p{L}\p{N}]/u)?.[0]?.toUpperCase() ?? "H";
  const colour = [...project.id].reduce((sum, character) => (sum * 31 + character.charCodeAt(0)) % 9973, 7) % 5;
  return <span aria-hidden="true" className="letter-print" data-colour={colour}><span>{letter}</span></span>;
}
