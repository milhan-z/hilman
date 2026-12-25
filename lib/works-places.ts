/**
 * Where the works of a shelf lie.
 *
 * Four across on a laptop, two across on anything narrower, every picture the
 * same shape. A count that does not divide by four would leave an empty place
 * at the end of the last row, so the first works take up what would stay
 * empty. They are the first because he put them there (lib/works-order.ts).
 *
 *   alone  the only work on its shelf: the whole row, words beside the picture
 *   lead   five, nine, thirteen…: two places wide and two tall, four beside it
 *   wide   three, seven, eleven…: two places, words beside the picture
 *   pair   two, six, ten…: two of those next to each other, side by side on a phone
 *   one    everything else: one place, words under the picture
 */
export type WorkPlace = "alone" | "lead" | "wide" | "pair" | "one";

export function places(count: number): WorkPlace[] {
  const first: WorkPlace[] = count === 1 ? ["alone"] : count % 4 === 1 ? ["lead"] : count % 4 === 2 ? ["pair", "pair"] : count % 4 === 3 ? ["wide"] : [];
  return Array.from({ length: count }, (_, at) => first[at] ?? "one");
}
