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

/** `Next.js 16` and `Next.js` are one tool to somebody reading a list of them. */
const plainName = (tool: string) => tool.trim().replace(/\s+v?\d+(\.\d+)*$/i, "");

/**
 * What these works were made with, as many as fit a line: the tools most of
 * them share first, and then the ones a work names first, which are what it
 * mainly is (a Laravel app that also draws a chart).
 */
export function toolsIn(projects: Project[], most = 10): string[] {
  const seen = new Map<string, { name: string; count: number; place: number }>();
  for (const project of projects) {
    const names = (project.meta?.tools ?? []).map(plainName).filter(Boolean);
    names.forEach((name, place) => {
      if (names.indexOf(name) !== place) return;
      const known = seen.get(name.toLowerCase());
      if (!known) seen.set(name.toLowerCase(), { name, count: 1, place });
      else {
        known.count += 1;
        known.place = Math.min(known.place, place);
      }
    });
  }
  return [...seen.values()].sort((a, b) => b.count - a.count || a.place - b.place).slice(0, most).map((tool) => tool.name);
}
