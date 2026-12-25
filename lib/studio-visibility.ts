import { blocksOf } from "@/lib/content-blocks";
import { createServerSupabase } from "@/lib/supabase/server";
import {
  getJournalQualityIssues,
  getProjectQualityIssues,
  type ContentQualityInput,
} from "@/lib/content-quality";

/**
 * Why a published item is still not on the public site.
 *
 * The public reads screen demo stories, unfinished writing prompts and
 * placeholder links. Without this, the studio would show "published" for an
 * entry that no visitor can reach, and the only way to notice would be to open
 * the live site and find it missing.
 */
export type HiddenReasons = Map<string, string[]>;

export async function findHiddenPublished(
  kind: "project" | "journal",
  rows: (ContentQualityInput & { id: string; status?: string })[]
): Promise<HiddenReasons> {
  const published = rows.filter((row) => row.status === "published");
  const hidden: HiddenReasons = new Map();
  if (!published.length) return hidden;

  const { blocks, error } = await blocksOf(await createServerSupabase(), kind, published.map((row) => row.id));

  // Without blocks the verdict would be wrong in the lenient direction, and a
  // false "this is live" is worse than saying nothing.
  if (error) return hidden;

  for (const row of published) {
    const content = { ...row, blocks: blocks.get(row.id) ?? [] };
    const issues =
      kind === "project" ? getProjectQualityIssues(content) : getJournalQualityIssues(content);
    if (issues.length) hidden.set(row.id, issues.map((issue) => issue.message));
  }
  return hidden;
}
