import draft from "@/content/copy/draft.json";
import type { Block, BlockType } from "./types";

/**
 * New words for works that are already in the database.
 *
 * A preview reads the same database as the main site, so words written there
 * would be live at once. Until Hilman has read them in place they wait in
 * content/copy/draft.json and are laid over the rows on a Vercel preview.
 * Once they are in the database this file and the JSON can go.
 */
type Words = { title?: string; subtitle?: string; excerpt?: string; blocks?: { id: string | null; type: string; data: Record<string, unknown> }[] };

const DRAFT = draft as { works: Record<string, Words>; journal: Record<string, Words> };

export const showsDraftCopy = (env: Record<string, string | undefined> = process.env): boolean => env.VERCEL_ENV === "preview";

export function withDraftCopy<T extends { slug: string; blocks?: Block[] }>(kind: "works" | "journal", rows: T[], shown = showsDraftCopy()): T[] {
  if (!shown) return rows;
  return rows.map((row) => {
    const words = DRAFT[kind][row.slug];
    if (!words) return row;
    const { blocks, ...fields } = words;
    if (!blocks) return { ...row, ...fields };
    return {
      ...row,
      ...fields,
      blocks: blocks.map((block, position) => ({ id: block.id ?? `${row.slug}-new-${position}`, type: block.type as BlockType, position, data: block.data })),
    };
  });
}
