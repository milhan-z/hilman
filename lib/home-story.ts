import { rolesWithOpenLinks } from "./about-roles";
import { firstWords } from "./first-words";
import type { JournalPost, Project, Stream } from "./types";
import { slugify } from "./utils";
import { fieldFrom, inShelfOrder, opens } from "./works-fields";

/**
 * Home's one long scroll, as data.
 *
 * Home is a notebook you scroll through: a hello, a sentence, and then a few
 * pages laid one on top of the other, each saying one thing about Hilman and
 * pointing at the full page behind it. Everything on those pages is edited in
 * Studio → Pages → Home. This file is the only place that knows how the form's
 * plain strings become a page, so the form, the defaults in lib/profile.ts and
 * the public page cannot disagree about it.
 */

/**
 * What lies on the page, which also decides its paper.
 *
 *   wall    up to six designs, side by side, the first one large — black paper
 *   fan     up to three phone screens, spread like prints — cream paper
 *   screen  one wide screenshot with a small print dropped on it — black paper
 *   film    a short muted clip, or a wide still — yellow paper
 *   stamps  up to three stamps, pressed on as you read — cream paper
 *   note    the latest Journal entry, by hand — ruled paper
 */
export const STORY_LOOKS = ["wall", "fan", "screen", "film", "stamps", "note"] as const;
export type StoryLook = (typeof STORY_LOOKS)[number];

/** How Studio names each look, and what to put on it. */
export const STORY_LOOK_CHOICES: Record<StoryLook, { label: string; hint: string }> = {
  wall: {
    label: "A wall of designs, up to six pictures",
    hint: "The first one is the largest. A work’s own picture leads to that work and has its name on it. Without any pictures it shows your works by itself, in the order of Works.",
  },
  fan: {
    label: "Up to three upright pictures, fanned out",
    hint: "Phone screens or upright photos. The first one lies on top.",
  },
  screen: {
    label: "A wide screenshot with a photo on it",
    hint: "The first picture is the screenshot, the second is the photo on its corner.",
  },
  film: {
    label: "A short video, or one wide picture",
    hint: "The first video plays on wide screens, with the first picture shown before it starts. A second video and picture are used on phones. One picture more goes on the card beside your portrait.",
  },
  stamps: {
    label: "Up to three stamps",
    hint: "Pictures with a transparent background. They land one after the other.",
  },
  note: {
    label: "The newest Journal entry",
    hint: "Leave the title, the story and the link empty: the entry fills them in.",
  },
};

export interface StoryPhoto {
  src: string;
  alt: string;
  /** Where pressing it leads, for a picture on a wall. */
  href?: string;
  /** Whose it is: the title of the work it leads to. */
  name?: string;
}

/** How many a wall has room for. */
export const WALL_ROOM = 6;

/** The work a picture was made for: the ones this site ships lie in a folder of their work's own name. */
const workOf = (src: string) => src.match(/^\/works\/([^/]+)\//)?.[1];

export interface StoryPage {
  /** The address of this page on Home (`/#design`), and its React key. */
  id: string;
  /** The word on the index tab. */
  tab: string;
  title: string;
  text: string;
  /** One line worth its own row: a prize, a number, a date. */
  result: string;
  link: string;
  linkLabel: string;
  look: StoryLook;
  photos: StoryPhoto[];
}

/**
 * One picture per line, `address | description`: what the photo field in
 * Studio reads and writes. A description is handed back exactly as typed (the
 * field is controlled, and trimming it would eat the space between two words
 * while they are being written); the public page trims it.
 */
export function parseStoryPhotos(value: unknown): StoryPhoto[] {
  if (typeof value !== "string") return [];
  return value
    .split("\n")
    .map((line) => {
      const bar = line.indexOf("|");
      return bar < 0
        ? { src: line.trim(), alt: "" }
        : { src: line.slice(0, bar).trim(), alt: line.slice(bar + 1).replace(/^ /, "") };
    })
    .filter((photo) => photo.src);
}

export function formatStoryPhotos(photos: StoryPhoto[]): string {
  return photos
    // A bar or a line break inside a description would be read back as a new field.
    .map(({ src, alt }) => (alt ? `${src.trim()} | ${alt.replace(/[|\r\n]+/g, " ")}` : src.trim()))
    .filter(Boolean)
    .join("\n");
}

/** What Studio knows about a work when he picks it for a sheet. */
export interface WorkForSheet {
  /** Its address, `/works/…`. */
  url: string;
  title: string;
  /** What it is, in one line. */
  line: string;
  summary: string;
  stream: Stream;
  card: string | null;
  cover: string | null;
  award: string;
}

const TAB_OF: Record<Stream, string> = { "visual-design": "Design", "digital-lab": "Build", "visual-stories": "Film" };

/**
 * A row of the sheets form with one of his works on it, in the words Works
 * already has for it. He used to have to type the title, the story, the link
 * and the address of a picture, which nobody can know by heart.
 *
 * On a wall that is already his, the work hangs beside the others and nothing
 * else changes. Anywhere else it takes the place of what the sheet showed.
 */
export function sheetFromWork(sheet: Record<string, string>, work: WorkForSheet): Record<string, string> {
  const said = (value: string | undefined) => (value ?? "").trim();
  const picture = (src: string | null) => (src ? formatStoryPhotos([{ src, alt: [work.title, work.line].filter(Boolean).join(": ") }]) : "");
  if (sheet.look === "wall" && said(sheet.title)) {
    const hung = parseStoryPhotos(sheet.pictures);
    const card = work.card ?? work.cover;
    return !card || hung.some((photo) => photo.src === card) ? sheet : { ...sheet, pictures: [said(sheet.pictures), picture(card)].filter(Boolean).join("\n") };
  }
  const title = work.line || work.title;
  const own = said(sheet.tab) && !Object.values(TAB_OF).includes(said(sheet.tab));
  return {
    ...sheet,
    tab: own ? sheet.tab : TAB_OF[work.stream],
    look: work.stream === "visual-stories" ? "film" : "screen",
    // The other sheets' titles are sentences.
    title: work.line && !/[.!?…]$/.test(title) ? `${title}.` : title,
    text: work.summary,
    result: work.award,
    pictures: picture(work.cover ?? work.card),
    link: work.url,
    link_label: `See ${work.title}`,
  };
}

export interface InkPart {
  text: string;
  ink: boolean;
  /** Punctuation that belongs to an inked word: it must not start the next line. */
  tail?: string;
}

/** `between *design*, *code*` → the words, and which of them the pen goes under. */
export function parseInk(value: string): InkPart[] {
  const parts: InkPart[] = value.split(/\*([^*\n]+)\*/g).map((text, index) => ({ text, ink: index % 2 === 1 }));
  parts.forEach((part, index) => {
    const tail = part.ink ? parts[index + 1]?.text.match(/^[.,;:!?’”)]+/)?.[0] : undefined;
    if (!tail) return;
    part.tail = tail;
    parts[index + 1].text = parts[index + 1].text.slice(tail.length);
  });
  return parts.filter((part) => part.text);
}

/**
 * The yellow page's sentence, one thing per line: it says what he makes three
 * times over, and that is read faster as a list than as a paragraph. Words
 * with many more stops than that are simply a sentence.
 */
export function sentenceLines(value: string): string[] {
  const lines = value.trim().split(/(?<=[.,!?])\s+/);
  return lines.length <= 5 ? lines : [value.trim()];
}

/** One line beside that sentence: a prize, or something he was trusted with. */
export interface HomeFact {
  /** "1st", or a year. */
  mark?: string;
  text: string;
  detail?: string;
  link?: string;
}

export const homeFacts = (rows: unknown, works?: string[]): HomeFact[] => rolesWithOpenLinks<HomeFact>(rows, works);

const string = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/**
 * The form's rows as pages. A row with no title says nothing and is left out;
 * a `note` row borrows the newest entry's words for whatever it leaves blank,
 * and is left out while the Journal is empty.
 */
export function storyPages(rows: unknown, note?: JournalPost | null): StoryPage[] {
  if (!Array.isArray(rows)) return [];
  const used = new Set<string>();
  return rows.flatMap((row): StoryPage[] => {
    if (!row || typeof row !== "object") return [];
    const look = STORY_LOOKS.find((name) => name === row.look) ?? "screen";
    const borrowed = look === "note" ? note : null;
    if (look === "note" && !borrowed) return [];

    const title = string(row.title) || borrowed?.title || "";
    if (!title) return [];
    const tab = string(row.tab) || title.split(/\s+/)[0];

    // `main` is the page's own landmark, and an address can only mean one thing.
    const base = slugify(tab).replace(/^main$/, "main-page") || "page";
    let id = base;
    for (let copy = 2; used.has(id); copy++) id = `${base}-${copy}`;
    used.add(id);

    return [{
      id,
      tab,
      title,
      // All of it: this sheet has no picture, and the question comes last.
      text: string(row.text) || firstWords(borrowed?.excerpt, 280, 280),
      result: string(row.result),
      link: string(row.link) || (borrowed ? `/journal/${borrowed.slug}` : ""),
      linkLabel: string(row.link_label) || (borrowed ? "Read this note" : "See more"),
      look,
      photos: parseStoryPhotos(row.pictures).map((photo) => {
        const work = look === "wall" ? workOf(photo.src) : undefined;
        return { src: photo.src, alt: photo.alt.trim(), ...(work && { href: `/works/${work}` }) };
      }),
    }];
  });
}

/**
 * A wall without pictures of its own hangs itself: the works of the field its
 * link opens, in the order of Works, each with its card. So a new design is
 * on Home the day it is published, and nobody has to think of it.
 */
export function hangWalls(pages: StoryPage[], projects: Project[]): StoryPage[] {
  return pages.map((page) => {
    if (page.look !== "wall" || page.photos.length > 0) return page;
    const field = fieldFrom(page.link.match(/^\/works\?stream=([\w-]+)/)?.[1] ?? null);
    const works = inShelfOrder(projects).filter((work) => work.thumbnail_public_id && (!field || work.stream === field));
    return {
      ...page,
      photos: works.slice(0, WALL_ROOM).map((work) => ({
        src: work.thumbnail_public_id!,
        alt: [work.title, work.subtitle].filter(Boolean).join(": "),
        href: `/works/${work.slug}`,
      })),
    };
  });
}

type WorkOnSite = Pick<Project, "slug" | "title" | "thumbnail_public_id" | "cover_public_id">;

/**
 * A sheet that points at one work points at the list while that work is not
 * on the site: before it is published, or after it was taken down in Studio.
 * A picture of such a work is only a picture. One of a work that is there
 * says whose it is, also when it came from his own library and is only known
 * as that work's card or cover.
 */
export function withOpenLinks(pages: StoryPage[], works: WorkOnSite[]): StoryPage[] {
  const slugs = works.map((work) => work.slug);
  return pages.map((page) => ({
    ...page,
    photos: page.photos.map((photo) => {
      if (page.look !== "wall") return photo;
      const work = works.find((own) => (photo.href ? photo.href === `/works/${own.slug}` : photo.src === own.thumbnail_public_id || photo.src === own.cover_public_id));
      return { src: photo.src, alt: photo.alt, ...(work && { href: `/works/${work.slug}`, name: work.title }) };
    }),
    ...(!opens(page.link, slugs) && { link: "/works", linkLabel: "See my work" }),
  }));
}

export interface StoryPrint extends StoryPhoto {
  label: string;
  href: string;
  /** What lies under it, when it is the top of a pile. */
  under?: StoryPhoto[];
}

/**
 * What lies around his portrait on the first screen: the picture of each of
 * the first three sheets that show work, leading down to that sheet. A film
 * lends a still, since nothing plays before anybody has scrolled: one of its
 * own when the sheet has more stills than clips, for a frame that is good to
 * look at on a whole screen can be a riddle on a small card.
 */
export function storyPrints(pages: StoryPage[]): StoryPrint[] {
  return pages
    .filter((page) => page.look === "wall" || page.look === "fan" || page.look === "screen" || page.look === "film")
    .flatMap((page) => {
      const stills = page.photos.filter((photo) => !isClip(photo.src));
      const still = stills[page.photos.length - stills.length] ?? stills[0];
      if (!still) return [];
      // One design says "a logo". A pile of them says what he does.
      const under = page.look === "wall" ? stills.slice(1, 3) : [];
      return [{ ...still, label: page.tab, href: `#${page.id}`, ...(under.length > 0 && { under }) }];
    })
    .slice(0, 3);
}

/**
 * The works on the contents page, in the order chosen in Studio with the
 * pinned ones first: every pinned one, and six in all when there are fewer. A
 * prize says more about a work than its year does, so it takes that place.
 */
export function workRows(projects: Pick<Project, "slug" | "title" | "year" | "featured" | "meta">[]): { href: string; label: string; detail?: string }[] {
  const shown = Math.max(6, projects.filter((project) => project.featured).length);
  return projects.slice(0, shown).map((project) => ({
    href: `/works/${project.slug}`,
    label: project.title,
    detail: project.meta?.award?.trim() || (project.year ? String(project.year) : undefined),
  }));
}

/** A short film, stored the way a Loop Clip is (lib/loop-clip.ts) or as a plain address. */
export const isClip = (src: string) => /\.mp4($|\?)/i.test(src);
