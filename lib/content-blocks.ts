import type { createPublicClient } from "./supabase/public";
import type { Block } from "./types";

/** Any Supabase client: the public one, or the signed-in one in Studio. */
export type BlockSource = Pick<ReturnType<typeof createPublicClient>, "from">;

/** What the database sends at once, at most (Supabase, "Max rows"). */
const AT_ONCE = 1000;
/** The ids go into the address of the request, and an address cannot be endless. */
const OWNERS_AT_ONCE = 100;

/**
 * The blocks of these entries, all of them, each entry's in order.
 *
 * Every paragraph is a row, and the database never sends more than a thousand
 * rows: a longer answer simply stops, without saying so. So this asks how many
 * there are along with the first ones, and then for the rest. Eight long
 * Journal entries are enough to need it.
 *
 * An error anywhere is an error: half an entry must never pass for a whole one.
 */
export async function blocksOf(source: BlockSource, kind: "project" | "journal", ids: string[]): Promise<{ blocks: Map<string, Block[]>; error: { message: string } | null }> {
  const groups = Array.from({ length: Math.ceil(ids.length / OWNERS_AT_ONCE) }, (_, index) => ids.slice(index * OWNERS_AT_ONCE, (index + 1) * OWNERS_AT_ONCE));
  const answers = await Promise.all(groups.map((group) => everyRow(source, kind, group)));
  const blocks = new Map<string, Block[]>();
  const failed = answers.find((answer) => answer.error);
  if (failed) return { blocks, error: failed.error };
  for (const row of answers.flatMap((answer) => answer.rows)) {
    const own = blocks.get(row.owner_id);
    if (own) own.push(row);
    else blocks.set(row.owner_id, [row]);
  }
  return { blocks, error: null };
}

type OwnedBlock = Block & { owner_id: string };

async function everyRow(source: BlockSource, kind: string, ids: string[]): Promise<{ rows: OwnedBlock[]; error: { message: string } | null }> {
  const ask = (from: number, to: number) =>
    source
      .from("content_blocks")
      .select("id, owner_id, type, position, data", { count: "exact" })
      .eq("owner_type", kind)
      .in("owner_id", ids)
      // One order for every part, or a row could be in two of them or in none.
      .order("owner_id")
      .order("position")
      .order("id")
      .range(from, to);

  const first = await ask(0, AT_ONCE - 1);
  if (first.error) return { rows: [], error: first.error };
  const rows = (first.data ?? []) as OwnedBlock[];
  const total = first.count ?? rows.length;
  // As many as came, not as many as were asked for: the limit can be set lower.
  const step = rows.length;
  if (step === 0 || step >= total) return { rows, error: null };

  const rest = await Promise.all(Array.from({ length: Math.ceil(total / step) - 1 }, (_, index) => ask((index + 1) * step, (index + 2) * step - 1)));
  const failed = rest.find((part) => part.error);
  if (failed?.error) return { rows: [], error: failed.error };
  return { rows: [...rows, ...rest.flatMap((part) => (part.data ?? []) as OwnedBlock[])], error: null };
}
