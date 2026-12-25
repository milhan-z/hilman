import type { ReactNode } from "react";
import { renderers } from "@/components/blocks/renderer";
import { ProseInline } from "@/components/prose";
import { diaryDate, diaryTime } from "@/lib/dates";
import { journalSheets, type JournalSheet } from "@/lib/journal-pages";
import type { Block, JournalPost } from "@/lib/types";

/**
 * An entry, page after page of the same book. The first page has the day, the
 * title and what it is about; every other starts with its chapter. In the
 * margin stands how much is left, and at the foot what the next page is
 * called, because that is what makes somebody turn it.
 *
 * The blocks are the ones every work is made of (components/blocks). Only the
 * words look different here: they are set like a book, and what he says to
 * himself is in his own hand.
 */
export function JournalSheets({ post, opening, end }: { post: JournalPost; opening?: ReactNode; end?: ReactNode }) {
  const sheets = journalSheets(post.blocks);
  const pages: JournalSheet[] = sheets.length > 0 ? sheets : [{ id: "start", blocks: [], close: new Set(), minutesLeft: post.reading_minutes }];
  const time = diaryTime(post.published_at);

  return pages.map((page, index) => {
    const next = pages[index + 1];
    return (
      <section
        key={page.id}
        id={page.id}
        aria-labelledby={index === 0 ? "journal-title" : `${page.id}-title`}
        className="journal-sheet"
        data-theme="light"
        data-journal-page={page.title ?? post.title}
      >
        {index === 0 && (
          <header className="journal-opening">
            <p className="journal-day">
              <time dateTime={post.published_at ?? undefined}>{diaryDate(post.published_at)}{time && `, ${time}`}</time>
            </p>
            <p className="journal-margin">{post.reading_minutes} min to read</p>
            {/* The page's largest text, and there from the first paint. */}
            <h1 id="journal-title" className="journal-title">{post.title}</h1>
            {post.excerpt && <p className="journal-deck">{post.excerpt}</p>}
            {opening}
          </header>
        )}
        {index > 0 && <p className="journal-margin">{Math.min(page.minutesLeft, post.reading_minutes)} min left</p>}
        <div className="journal-text">
          {page.title && <h2 id={`${page.id}-title`} className="journal-chapter">{page.title}</h2>}
          {page.blocks.map((block) => (
            <div key={block.id} id={`block-${block.id}`} className="journal-block" data-kind={block.type} data-close={page.close.has(block.id) || undefined}>
              {drawn(block)}
            </div>
          ))}
        </div>
        {!next && end}
        {pages.length > 1 && (
          <footer className="journal-foot">
            {next && (
              <a className="journal-turn" href={`#${next.id}`}>
                {next.title}
                <svg aria-hidden width="16" height="22" viewBox="0 0 14 22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 2C5.6 7 8.4 12 7 19M2 14.5C4 16 5.8 17.6 7 19.6C8.2 17.4 10 15.6 12 14.4" />
                </svg>
              </a>
            )}
            <p className="journal-number">page {index + 1} of {pages.length}</p>
          </footer>
        )}
      </section>
    );
  });
}

function drawn(block: Block): ReactNode {
  const data = block.data ?? {};
  if (block.type === "paragraph") return <ProseInline text={data.text ?? ""} />;
  if (block.type === "heading") return <h3 className="journal-thought">{data.text}</h3>;
  if (block.type === "divider") return <hr className="journal-rest" />;
  if (block.type === "quote") {
    return (
      <blockquote className="journal-voice">
        <p><span>{data.text}</span></p>
        {data.source && <cite>{data.source}</cite>}
      </blockquote>
    );
  }
  const Renderer = renderers[block.type];
  return Renderer ? <Renderer data={data} /> : null;
}
