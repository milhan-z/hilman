/**
 * What the book remembers for whoever is reading it: where they stopped in an
 * entry, and which entries they read to the end. It stays in their own
 * browser. Nobody else sees it, Hilman included.
 */
export interface JournalMark {
  /** The page they were on, while they have not reached the end. */
  place?: { id: string; title: string; at: number };
  /** When they first reached the end. */
  read?: number;
}
export type JournalMarks = Record<string, JournalMark>;

export const JOURNAL_MARKS_KEY = "hilman:journal";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** Reads them back, leaving out whatever is not a mark. */
export function marksFrom(stored: string | null): JournalMarks {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stored ?? "");
  } catch {
    return {};
  }
  if (!isRecord(parsed)) return {};
  const marks: JournalMarks = {};
  for (const [slug, value] of Object.entries(parsed)) {
    if (!isRecord(value)) continue;
    const place = isRecord(value.place) && typeof value.place.id === "string" && typeof value.place.title === "string" && typeof value.place.at === "number"
      ? { id: value.place.id, title: value.place.title, at: value.place.at }
      : undefined;
    const read = typeof value.read === "number" ? value.read : undefined;
    if (place || read !== undefined) marks[slug] = { ...(place && { place }), ...(read !== undefined && { read }) };
  }
  return marks;
}

/** Puts the ribbon on this page. An entry that was read to the end keeps its stamp and needs none. */
export function markPlace(marks: JournalMarks, slug: string, page: { id: string; title: string }, now: number): JournalMarks {
  if (marks[slug]?.read !== undefined) return marks;
  return { ...marks, [slug]: { place: { ...page, at: now } } };
}

export function markRead(marks: JournalMarks, slug: string, now: number): JournalMarks {
  return marks[slug]?.read !== undefined ? marks : { ...marks, [slug]: { read: now } };
}

export function placeWords(mark: JournalMark | undefined): string | null {
  return mark?.place ? `You stopped at “${mark.place.title.replace(/^[“"]+|[”"]+$/g, "")}”` : null;
}
