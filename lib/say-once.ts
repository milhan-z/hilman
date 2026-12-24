/**
 * Not saying the same thing twice.
 *
 * A project has a subtitle, an excerpt and a "For" line, written at different
 * times for different places: a card, a share preview, a search result. On
 * the project's own page they stand together, and "3rd Place and Most
 * Enterprise-Ready Solution" was printed three times in one screen. Nothing
 * is changed in Studio; the page leaves out a sentence it has just said.
 */

/** The words that carry a sentence, without case, accents or small change. */
function carriers(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 2 && !SMALL.has(word));
}

const SMALL = new Set(["and", "the", "for", "with", "from", "that", "this", "was", "are", "our", "its", "yang", "dan", "untuk", "dengan", "dari"]);

/** How much of a sentence has to have been said for it to be a repeat. */
const REPEATED = 0.8;

/**
 * `text` without the sentences that `said` already covers; "" when nothing
 * is left. A sentence with fewer than three words to go by is always kept.
 */
export function sayOnce(text: string | null | undefined, ...said: (string | null | undefined)[]): string {
  if (!text) return "";
  const heard = new Set(said.flatMap((part) => (part ? carriers(part) : [])));
  if (!heard.size) return text.trim();
  return text
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => {
      const words = carriers(sentence);
      return words.length < 3 || words.filter((word) => heard.has(word)).length / words.length < REPEATED;
    })
    .join(" ")
    .trim();
}
