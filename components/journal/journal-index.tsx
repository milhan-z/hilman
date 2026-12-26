import Link from "next/link";
import { HandDrawnReveal } from "@/components/bits/hand-drawn-reveal";
import { shortDay, yearOf } from "@/lib/dates";
import { firstWords } from "@/lib/first-words";
import type { JournalPost } from "@/lib/types";
import { publicVoiceNote } from "@/lib/voice-note";
import { JournalContents, type ContentsLine } from "./journal-contents";

/**
 * What is in the Journal, on one page of it: whose it is, and then every
 * entry on its own line, with the days in the margin.
 *
 * It was a whole book once, with a cover that opened and a page about its
 * owner in front of the list. Hilman asked for the list: somebody who comes to
 * read wants to see what there is, and as much of it as fits. So it is the
 * paper, the pen and the lines of the book, and nothing before them.
 *
 * It is paper in both themes, a little dimmer at night, so it is lit like the
 * rest of the desk (components/journal/journal.css).
 */
export function JournalIndex({ posts }: { posts: JournalPost[] }) {
  return (
    <section aria-labelledby="journal-owner" className="journal-page" data-theme="light">
      <header className="journal-head">
        <h1 id="journal-owner" className="journal-owner">
          This journal belongs to{" "}
          <span className="journal-name">
            Hilman.
            <span aria-hidden className="journal-name-line">
              <HandDrawnReveal variant="underline2" tone="red" fluid strokeWidth={3} />
            </span>
          </span>
        </h1>
        <p className="journal-intro">
          {posts.length > 0 ? (
            <>Not everything I want to keep is a project. This is where the rest goes: people I met, things I learned, and small moments.</>
          ) : (
            <>I’m gathering the stories I’d like to write here. Until then, there is a little more about me and the people I work with on the <Link href="/about#people">About page</Link>.</>
          )}
        </p>
      </header>
      <JournalContents lines={posts.map(toLine)} />
    </section>
  );
}

/** What one line of the contents needs, and nothing of the entry behind it. */
function toLine(post: JournalPost): ContentsLine {
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    first: firstWords(post.excerpt),
    date: shortDay(post.published_at),
    iso: post.published_at,
    year: yearOf(post.published_at) ?? "Undated",
    minutes: post.reading_minutes,
    reads: post.reads ?? null,
    spoken: publicVoiceNote(post.voice_note) !== null,
    about: [post.title, post.excerpt ?? "", ...(post.tags ?? []).map((tag) => tag.name)].join(" ").toLowerCase(),
  };
}
