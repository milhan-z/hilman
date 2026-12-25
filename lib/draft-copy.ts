import draft from "@/content/copy/draft.json";
import type { Block, JournalPost, Project } from "./types";

/**
 * Changes to works that are already in the database, and one that is not yet.
 *
 * A preview reads the same database as the main site, so whatever is written
 * there is live at once. Until Hilman has seen it in place it waits in
 * content/copy/draft.json and is laid over the rows on a Vercel preview.
 * This file and the JSON never go to the main site.
 */
type Change = Partial<Pick<Project, "title" | "subtitle" | "excerpt" | "thumbnail_public_id" | "cover_public_id" | "sort_order" | "featured" | "meta">> & {
  /** A picture that goes into the story, right after the block with this id. */
  insert?: (Omit<Block, "position"> & { after: string })[];
  /** New words for the paragraphs with these ids. */
  text?: Record<string, string>;
};
/** For an entry: its better address, and other pictures in the place of these. */
interface Entry {
  slug?: string;
  pictures: Record<string, { public_id: string; alt: string }>;
}

const DRAFT = draft as unknown as { pages: Record<string, Record<string, unknown>>; works: Record<string, Change>; journal: Record<string, Entry>; added: (Project & { blocks: Block[] })[] };

export const showsDraft = (env: Record<string, string | undefined> = process.env): boolean => env.VERCEL_ENV === "preview";

export function withDraft(rows: Project[], shown = showsDraft()): Project[] {
  if (!shown) return rows;
  const known = new Set(rows.map((row) => row.slug));
  return [
    ...rows.map((row) => {
      const change = DRAFT.works[row.slug];
      if (!change) return row;
      const { insert = [], text = {}, ...fields } = change;
      const blocks = (row.blocks ?? [])
        .map((block) => (text[block.id] ? { ...block, data: { ...block.data, text: text[block.id] } } : block))
        .flatMap((block) => [block, ...insert.filter((own) => own.after === block.id).map(({ after: _, ...own }) => ({ ...own, position: 0 }))])
        .map((block, position) => ({ ...block, position }));
      return { ...row, ...fields, meta: { ...row.meta, ...fields.meta }, blocks };
    }),
    ...DRAFT.added.filter((row) => !known.has(row.slug)),
  ];
}

export function withDraftEntries(rows: JournalPost[], shown = showsDraft()): JournalPost[] {
  if (!shown) return rows;
  return rows.map((row) => {
    if (!DRAFT.journal[row.slug]) return row;
    const { slug = row.slug, pictures } = DRAFT.journal[row.slug];
    const swap = (item: Record<string, any>) => (pictures[item.public_id] ? { ...item, ...pictures[item.public_id] } : item);
    return { ...row, slug, blocks: (row.blocks ?? []).map((block) => (Array.isArray(block.data?.items) ? { ...block, data: { ...block.data, items: block.data.items.map(swap) } } : block)) };
  });
}

/** A page's own fields, the ones he still has to give (his public email) filled with an example. */
export const withDraftPage = (slug: string, data: Record<string, unknown>, shown = showsDraft()): Record<string, unknown> =>
  shown ? { ...DRAFT.pages[slug], ...data } : data;
