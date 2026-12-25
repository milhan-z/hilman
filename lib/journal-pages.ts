import { safeBlocks } from "./block-contract";
import { countWords, readableText, WORDS_PER_MINUTE } from "./read-time";
import type { Block } from "./types";

/** One page of an entry: a chapter, with what is written on it. */
export interface JournalSheet {
  /** Its address on the page. A chapter keeps the one links to it already use. */
  id: string;
  /** The heading it starts with. The first page has the entry's own title instead. */
  title?: string;
  blocks: Block[];
  /** The blocks that stand right under the line before them. */
  close: Set<string>;
  /** Minutes of reading from the top of this page to the end of the entry. */
  minutesLeft: number;
}

/**
 * An entry as pages. Seven minutes of text in one piece looks like work; the
 * same text as five pages is five short things, each with a beginning, an end
 * and something that comes next. Hilman already writes in chapters, so a
 * chapter is a page, and nothing in Studio had to change for it.
 */
export function journalSheets(blocks: Block[] | undefined): JournalSheet[] {
  const drawn = safeBlocks([...(blocks ?? [])]).sort((a, b) => a.position - b.position).filter((block) => !isEmptyGallery(block));
  const sheets: Omit<JournalSheet, "minutesLeft">[] = [];
  for (const block of drawn) {
    if (isChapter(block)) {
      sheets.push({ id: `block-${block.id}`, title: String(block.data.text).trim(), blocks: [], close: new Set() });
      continue;
    }
    if (sheets.length === 0) sheets.push({ id: "start", blocks: [], close: new Set() });
    sheets[sheets.length - 1].blocks.push(block);
  }

  const words = sheets.map((sheet) => countWords(readableText({ blocks: sheet.blocks })) + countWords(sheet.title ?? ""));
  return sheets.map((sheet, index) => ({
    ...sheet,
    close: closeLines(sheet.blocks),
    minutesLeft: Math.max(1, Math.ceil(words.slice(index).reduce((sum, count) => sum + count, 0) / WORDS_PER_MINUTE)),
  }));
}

const isChapter = (block: Block) => block.type === "heading" && (block.data?.level ?? 2) === 2 && Boolean(String(block.data?.text ?? "").trim());

/** Left behind in the editor: it draws nothing, and would leave a hole on the page. */
const isEmptyGallery = (block: Block) => block.type === "gallery" && !(Array.isArray(block.data?.items) && block.data.items.length > 0);

/** As long as fits on one line of a phone. */
const ONE_LINE = 38;

const isOneLine = (block?: Block) => {
  if (block?.type !== "paragraph") return false;
  const text = readableText({ blocks: [block] }).replace(/[*_`]/g, "").trim();
  return text.length > 0 && text.length <= ONE_LINE;
};

/**
 * "Editing." "Handling media." He breaks a line where he takes a breath, and a
 * full paragraph's space between two of those made a ladder of them. Two or
 * more in a row stand together, like lines on paper.
 */
function closeLines(blocks: Block[]): Set<string> {
  return new Set(blocks.filter((block, index) => index > 0 && isOneLine(block) && isOneLine(blocks[index - 1])).map((block) => block.id));
}
