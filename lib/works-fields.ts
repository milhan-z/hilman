import type { Project, Stream } from "./types";
import { curatedOrder } from "./works-order";

/**
 * The three fields as a visitor asks for them. Somebody hiring wants to see
 * the code, or the films, and may want to send that view to somebody else, so
 * each has an address that says what it is: `/works?stream=code`.
 */
const WORDS: Record<Stream, string> = {
  "digital-lab": "code",
  "visual-stories": "film",
  "visual-design": "design",
};

export function fieldAddress(stream?: Stream): string {
  return stream ? `/works?stream=${WORDS[stream]}` : "/works";
}

/** Reads that address back. The streams' own names were the address before, and still are one. */
export function fieldFrom(value: string | null): Stream | undefined {
  return (Object.keys(WORDS) as Stream[]).find((stream) => stream === value || WORDS[stream] === value);
}

/** Whether a link opens something: a work can be a draft still, or taken down in Studio. */
export function opens(link: string, works: string[]): boolean {
  const slug = link.match(/^\/works\/([^/?#]+)/)?.[1];
  return !slug || works.includes(slug);
}

/** Which field a few words are about: "build them" is code, "edit videos" is film. */
export function fieldNamed(words: string): Stream | undefined {
  if (/\b(cod|build|program|develop)/i.test(words)) return "digital-lab";
  if (/\b(film|video|photo|edit|motion)/i.test(words)) return "visual-stories";
  if (/\b(design|poster|brand|draw)/i.test(words)) return "visual-design";
  return undefined;
}

export interface Shelf {
  stream: Stream;
  works: Project[];
}

/** One shelf per field that has something on it, the field of the first work first. */
export function shelves(projects: Project[]): Shelf[] {
  const found = new Map<Stream, Project[]>();
  for (const project of [...projects].sort(curatedOrder)) {
    found.set(project.stream, [...(found.get(project.stream) ?? []), project]);
  }
  return [...found].map(([stream, works]) => ({ stream, works }));
}

/**
 * The works one after the other as Works shows them: shelf by shelf. Whoever
 * came for the films turns from one film to the next, and only after the last
 * one to something else.
 */
export const inShelfOrder = (projects: Project[]): Project[] => shelves(projects).flatMap((shelf) => shelf.works);

/** Fewer works than this are looked through in a minute without any help. */
const ENOUGH_TO_GUIDE = 8;

/** Where somebody with a minute can start: the first work of every field, once there is more than that to see. */
export function startWith(projects: Project[]): Project[] {
  const all = shelves(projects);
  return projects.length < ENOUGH_TO_GUIDE || all.length < 2 ? [] : all.map((shelf) => shelf.works[0]);
}

/** `Next.js 16` and `Next.js` are one tool to somebody reading a list of them. */
const plainName = (tool: string) => tool.trim().replace(/\s+v?\d+(\.\d+)*$/i, "");

/**
 * What these works were made with, as many as fit a line. A work names its
 * tools in the order it leans on them, so the first one counts whole, the
 * second half, the third a third: what a work is mainly made with comes before
 * what turns up near the end of many of them.
 */
export function toolsIn(projects: Project[], most = 10): string[] {
  const seen = new Map<string, { name: string; weight: number }>();
  for (const project of projects) {
    const names = (project.meta?.tools ?? []).map(plainName).filter(Boolean);
    names.forEach((name, place) => {
      if (names.indexOf(name) !== place) return;
      const known = seen.get(name.toLowerCase()) ?? { name, weight: 0 };
      known.weight += 1 / (place + 1);
      seen.set(name.toLowerCase(), known);
    });
  }
  return [...seen.values()].sort((a, b) => b.weight - a.weight).slice(0, most).map((tool) => tool.name);
}
