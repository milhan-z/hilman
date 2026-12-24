import type { Project } from "./types";

/**
 * The order Hilman chose in Studio: pinned works first, then by their number.
 *
 * The pin says "Pin this to the front" there, and used to put a stamp on the
 * card and nothing else: a pinned work could be the last on the page.
 */
export const curatedOrder = (a: Pick<Project, "featured" | "sort_order">, b: Pick<Project, "featured" | "sort_order">): number =>
  Number(b.featured) - Number(a.featured) || a.sort_order - b.sort_order;

interface Numbered {
  id: string;
  sort_order: number;
}

/**
 * The numbers that have to change so these works stand in this order.
 *
 * As few as possible. Changing a number changes the row, and a changed row is
 * a conflict for a phone that still has edits of that work to send. So the
 * longest run that is in order already stays as it is, and the others get a
 * number in the gap they were dropped into. When a gap is full, everybody
 * gets a new number, ten apart, and there is room again for a while.
 *
 * Never below 1: a new work starts at 0, which puts it in front.
 */
export function orderChanges(current: Numbered[], ids: string[]): Numbered[] {
  const known = new Map(current.map((row) => [row.id, row.sort_order]));
  const wanted = ids.filter((id) => known.has(id)).map((id) => ({ id, sort_order: known.get(id)! }));
  const stays = longestRise(wanted.map((row) => row.sort_order));

  const next = wanted.map((row) => row.sort_order);
  for (let from = 0; from < next.length; ) {
    if (stays.has(from)) {
      from++;
      continue;
    }
    let to = from;
    while (to < next.length && !stays.has(to)) to++;
    const low = from > 0 ? next[from - 1] : 0;
    const count = to - from;
    const high = to < next.length ? next[to] : low + 10 * (count + 1);
    if (high - low <= count) return changed(wanted, wanted.map((_, index) => (index + 1) * 10));
    for (let index = from; index < to; index++) next[index] = low + Math.floor(((high - low) * (index - from + 1)) / (count + 1));
    from = to;
  }
  return changed(wanted, next);
}

const changed = (rows: Numbered[], numbers: number[]): Numbered[] =>
  rows.flatMap((row, index) => (row.sort_order === numbers[index] ? [] : [{ id: row.id, sort_order: numbers[index] }]));

/** Which positions hold the longest rising run, counting only numbers from 1 up. */
function longestRise(numbers: number[]): Set<number> {
  const best = numbers.map(() => 1);
  const before = numbers.map(() => -1);
  let end = -1;
  numbers.forEach((value, index) => {
    if (value < 1) {
      best[index] = 0;
      return;
    }
    for (let earlier = 0; earlier < index; earlier++) {
      if (best[earlier] && numbers[earlier] < value && best[earlier] + 1 > best[index]) {
        best[index] = best[earlier] + 1;
        before[index] = earlier;
      }
    }
    if (end < 0 || best[index] > best[end]) end = index;
  });
  const run = new Set<number>();
  for (let index = end; index >= 0; index = before[index]) run.add(index);
  return run;
}
