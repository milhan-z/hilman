/**
 * How something begins. A list says just enough to make somebody want the
 * rest, and leaves the rest to the page itself: whoever opens it should not
 * have to read the same lines again.
 *
 * The first sentence, with the next one when the first is only a few words;
 * a very long one stops at a whole word. `enough` asks for more of them.
 */
export function firstWords(text: string | null | undefined, most = 130, enough = 40): string {
  const sentences = (text ?? "").trim().match(/[^\s][\s\S]*?(?:[.!?…]+["’”)]*(?=\s|$)|$)/g) ?? [];
  let said = "";
  for (const sentence of sentences) {
    said = said ? `${said} ${sentence}` : sentence;
    if (said.length >= enough) break;
  }
  return said.length <= most ? said : `${said.slice(0, most).replace(/\s+\S*$/, "").replace(/[,;:]$/, "")}…`;
}
