import type { FieldSpec, PageSchema } from "./page-schemas";

/** A page form, cut where the page itself changes subject. */
export interface PagePart {
  /** Missing on a page short enough to be one part, which is simply open. */
  name?: string;
  fields: FieldSpec[];
}

export function partsOf(schema: PageSchema): PagePart[] {
  const parts: PagePart[] = [];
  for (const field of schema.fields) {
    if (field.group || parts.length === 0) parts.push({ name: field.group, fields: [] });
    parts[parts.length - 1].fields.push(field);
  }
  return parts;
}

/** What a part holds now, in a line: the reason to open it, or not to. */
export function partSummary(fields: FieldSpec[], values: Record<string, any>): string {
  for (const field of fields) {
    const value = values[field.key];
    if (field.kind === "media" || !value?.length) continue;
    if (field.kind === "objectList") {
      const names = (value as Record<string, string>[]).map((row) => nameOf(row, field.foldUnder)).filter(Boolean);
      if (names.length) return `${names.length} ${field.itemLabel.toLowerCase()}${names.length === 1 ? "" : "s"}: ${names.join(", ")}`;
      continue;
    }
    if (field.kind === "stringList") {
      const said = (value as string[]).map((item) => item.trim()).filter(Boolean);
      if (said.length) return field.multiline ? said[0] : said.join(", ");
      continue;
    }
    // *Asterisks* are for the red pen, not for reading.
    const said = String(value).replaceAll("*", "").trim();
    if (said) return said;
  }
  return fields.some((field) => field.kind === "media" && values[field.key]) ? "A photo" : "Empty, so the page leaves it out";
}

/** A row's name is the first of these that says something, its first line only. */
export const nameOf = (row: Record<string, string>, keys: string[]) =>
  keys.map((key) => row[key]?.trim().split("\n")[0]).find(Boolean) ?? "";

/**
 * A list of phrases or paragraphs, written the way people write one: a phrase
 * per line, or an empty line between paragraphs. The two are each other's
 * exact reverse, so what is on screen while typing is what was typed. Lines
 * with nothing on them are dropped when the page is saved (cleanPageData).
 */
export const listToLines = (list: string[], paragraphs = false) => list.join(paragraphs ? "\n\n" : "\n");
export const linesToList = (text: string, paragraphs = false) => (text === "" ? [] : text.split(paragraphs ? "\n\n" : "\n"));
