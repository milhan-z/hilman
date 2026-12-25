import Link from "next/link";
import { diaryDate } from "@/lib/dates";
import { firstWords } from "@/lib/first-words";
import type { JournalPost } from "@/lib/types";

/**
 * What lies under the last page. A list of "more like this" is a shop window;
 * a book has a next page, and you can already read how it begins. After the
 * newest entry that page is still empty, which is also true, and the one
 * before is there to turn back to.
 */
export function NextPage({ next, before }: { next: JournalPost | null; before: JournalPost | null }) {
  if (next) return <Beginning of={next} cue="Turn the page" />;
  return (
    <>
      <p className="journal-sheet journal-blank" data-theme="light">The next page is still empty.</p>
      {before && <Beginning of={before} cue="Turn back a page" />}
    </>
  );
}

function Beginning({ of, cue }: { of: JournalPost; cue: string }) {
  return (
    <Link href={`/journal/${of.slug}`} className="journal-sheet journal-next" data-theme="light">
      <span className="journal-next-cue">{cue}</span>
      <span className="journal-day">{diaryDate(of.published_at)}</span>
      <span className="journal-title">{of.title}</span>
      {of.excerpt && <span className="journal-next-text">{firstWords(of.excerpt)}</span>}
    </Link>
  );
}
