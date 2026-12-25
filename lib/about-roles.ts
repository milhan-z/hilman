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

/** One row of "Awards": the place first, then what it was for. */
export interface AboutPrize {
  /** "1st". An award that is not a place has none. */
  rank?: string;
  text: string;
  /** What won it, or who with. */
  place?: string;
  link?: string;
  link_label?: string;
}

/**
 * The rows that say something. One that leads to a work that is not on the
 * site says it without the link. While the works cannot be read, nothing is
 * known about any of them, and every link stays.
 */
export function rolesWithOpenLinks<Row extends { text: string; link?: string } = AboutRole>(rows: unknown, works?: string[]): Row[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((row): row is Row => Boolean(row) && typeof row.text === "string" && Boolean(row.text.trim()))
    .map((row) => (row.link && works && !opens(row.link, works) ? { ...row, link: undefined } : row));
}

/** One line of "What I work with": "Code: Next.js, React". Without a colon it is only the names. */
export interface AboutTools {
  field: string;
  names: string;
}

export function toolLine(line: string): AboutTools {
  const at = line.indexOf(":");
  return at < 0 ? { field: "", names: line.trim() } : { field: line.slice(0, at).trim(), names: line.slice(at + 1).trim() };
}
