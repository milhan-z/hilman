import draft from "@/content/copy/draft.json";
import type { Block, Project } from "./types";

/**
 * Changes to works that are already in the database, and one that is not yet.
 *
 * A preview reads the same database as the main site, so whatever is written
 * there is live at once. Until Hilman has seen it in place it waits in
 * content/copy/draft.json and is laid over the rows on a Vercel preview.
 * This file and the JSON never go to the main site.
 */
type Change = Partial<Pick<Project, "title" | "subtitle" | "excerpt" | "thumbnail_public_id" | "cover_public_id" | "sort_order" | "meta">> & {
  /** A picture that goes into the story, right after the block with this id. */
  insert?: (Omit<Block, "position"> & { after: string })[];
};

const DRAFT = draft as unknown as { pages: Record<string, Record<string, unknown>>; works: Record<string, Change>; added: (Project & { blocks: Block[] })[] };

export const showsDraft = (env: Record<string, string | undefined> = process.env): boolean => env.VERCEL_ENV === "preview";

export function withDraft(rows: Project[], shown = showsDraft()): Project[] {
  if (!shown) return rows;
  const known = new Set(rows.map((row) => row.slug));
  return [
    ...rows.map((row) => {
      const change = DRAFT.works[row.slug];
      if (!change) return row;
      const { insert = [], ...fields } = change;
      const blocks = (row.blocks ?? [])
        .flatMap((block) => [block, ...insert.filter((own) => own.after === block.id).map(({ after: _, ...own }) => ({ ...own, position: 0 }))])
        .map((block, position) => ({ ...block, position }));
      return { ...row, ...fields, meta: { ...row.meta, ...fields.meta }, blocks };
    }),
    ...DRAFT.added.filter((row) => !known.has(row.slug)),
  ];
}

/** A page's own fields, the ones he still has to give (his public email) filled with an example. */
export const withDraftPage = (slug: string, data: Record<string, unknown>, shown = showsDraft()): Record<string, unknown> =>
  shown ? { ...DRAFT.pages[slug], ...data } : data;
