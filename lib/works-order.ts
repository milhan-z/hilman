import type { Project } from "./types";

/**
 * The order Hilman chose in Studio: pinned works first, then by their number.
 *
 * The pin says "Pin this to the front" there, and used to put a stamp on the
 * card and nothing else: a pinned work could be the last on the page.
 */
export const curatedOrder = (a: Pick<Project, "featured" | "sort_order">, b: Pick<Project, "featured" | "sort_order">): number =>
  Number(b.featured) - Number(a.featured) || a.sort_order - b.sort_order;
