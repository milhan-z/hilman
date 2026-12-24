import { opens } from "./works-fields";

/** One row of "Work experience", as Studio's form keeps it. */
export interface AboutRole {
  year?: string;
  text: string;
  place?: string;
  /** What he did there, one thing per line. */
  did?: string;
  link?: string;
  link_label?: string;
}

/**
 * The rows that name a role. One that leads to a work that is not on the site
 * says what it says without the link. While the works cannot be read, nothing
 * is known about any of them, and every link stays.
 */
export function rolesWithOpenLinks(rows: unknown, works?: string[]): AboutRole[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((row): row is AboutRole => Boolean(row) && typeof row.text === "string" && Boolean(row.text.trim()))
    .map((row) => (row.link && works && !opens(row.link, works) ? { ...row, link: undefined } : row));
}
