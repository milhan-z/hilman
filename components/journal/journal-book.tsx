import Link from "next/link";
import { HandDrawnReveal } from "@/components/bits/hand-drawn-reveal";
import { formatDateParts, yearOf } from "@/lib/dates";
import { firstWords } from "@/lib/first-words";
import type { JournalPost } from "@/lib/types";
import { publicVoiceNote } from "@/lib/voice-note";
import { JournalContents, type ContentsLine } from "./journal-contents";
import { JournalCover } from "./journal-cover";

/**
 * The Journal as the thing it is named after: a yellow notebook, lying open.
 * On the inside of its cover, whose it is and where to bring it back to; on
 * the page across, what he has written in it so far, by hand.
 *
 * It is paper in both themes, a little dimmer at night, so it is lit like the
 * rest of the desk (components/journal/journal.css).
 */
export function JournalBook({ posts }: { posts: JournalPost[] }) {
  return (
    <div className="journal-book" data-theme="light">
      <JournalCover />
      <section aria-labelledby="journal-owner" className="journal-page journal-inside">
        <div>
          <h1 id="journal-owner" className="journal-owner">
            This journal belongs to{" "}
            <span className="journal-name">
              Hilman.
              <span aria-hidden className="journal-name-line">
                <HandDrawnReveal variant="underline2" tone="red" trigger="view" fluid strokeWidth={3} delay={900} />
              </span>
            </span>
          </h1>
          <p className="journal-intro">
            Not everything I want to keep is a project. This is where the rest goes: people I met, things I learned, and small moments that might mean something a few years from now.
          </p>
          <dl className="journal-plate">
            <div>
              <dt>In case of loss, please return to</dt>
              <dd><Link href="/connect#card">Surabaya, by postcard</Link></dd>
            </div>
            <div>
              <dt>As a reward</dt>
              <dd>one more story</dd>
            </div>
          </dl>
        </div>
      </section>
      <section aria-labelledby="journal-so-far" className="journal-page journal-index">
        <h2 id="journal-so-far" className="journal-heading">{posts.length > 0 ? "What’s in it so far" : "The first pages are taking shape."}</h2>
        {posts.length > 0 ? (
          <JournalContents lines={posts.map(toLine)} />
        ) : (
          <p className="journal-intro">
            I’m gathering the stories I’d like to write here. Until then, there is a little more about me and the people I work with on the <Link href="/about#people">About page</Link>.
          </p>
        )}
      </section>
    </div>
  );
}

/** What one line of the contents needs, and nothing of the entry behind it. */
function toLine(post: JournalPost): ContentsLine {
  const { day, month } = formatDateParts(post.published_at);
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    first: firstWords(post.excerpt),
    date: `${Number(day) || day} ${month.charAt(0)}${month.slice(1).toLowerCase()}`,
    iso: post.published_at,
    year: yearOf(post.published_at) ?? "Undated",
    minutes: post.reading_minutes,
    reads: post.reads ?? null,
    spoken: publicVoiceNote(post.voice_note) !== null,
    about: [post.title, post.excerpt ?? "", ...(post.tags ?? []).map((tag) => tag.name)].join(" ").toLowerCase(),
  };
}
