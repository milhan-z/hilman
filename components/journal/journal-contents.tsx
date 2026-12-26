"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ReaderTally } from "@/components/reader-tally";
import { stampDay } from "@/lib/dates";
import { JOURNAL_MARKS_KEY, marksFrom, placeWords, type JournalMark, type JournalMarks } from "@/lib/journal-marks";
import { browserStorage } from "@/lib/readers";

export interface ContentsLine {
  id: string;
  slug: string;
  title: string;
  /** How it begins; the entry itself has the rest. */
  first: string;
  date: string;
  iso: string | null;
  year: string;
  minutes: number;
  reads: number | null;
  /** He reads this one aloud. */
  spoken: boolean;
  /** Everything a search looks through, in small letters. */
  about: string;
}

/** Fewer entries than this are read faster than they are searched. */
const WORTH_SEARCHING = 12;
/** How many lie open; the others are behind their year. */
const FRESH = 20;

/**
 * The lines of the page: a day in the margin, the title in his hand, and how
 * it begins. Each of them is as tall as it has to be and no taller, so that
 * eight or nine are on a phone's screen at once.
 *
 * It stays one page however long he goes on writing: the newest entries lie
 * open, and every year before them is one line that opens. They are all in
 * the HTML, so it takes no script to get to any of them. What a reader has
 * finished says so, and one they left halfway leads back to that page.
 */
export function JournalContents({ lines }: { lines: ContentsLine[] }) {
  const [marks, setMarks] = useState<JournalMarks>({});
  const [query, setQuery] = useState("");
  useEffect(() => setMarks(marksFrom(browserStorage()?.getItem(JOURNAL_MARKS_KEY) ?? null)), []);

  const wanted = query.trim().toLowerCase();
  const found = wanted ? lines.filter((line) => line.about.includes(wanted)) : lines;
  const severalYears = new Set(lines.map((line) => line.year)).size > 1;
  const fresh = wanted || found.length <= FRESH + 2 ? found : found.slice(0, FRESH);
  const older = found.slice(fresh.length);

  return (
    <div className="journal-list">
      {lines.length > WORTH_SEARCHING && (
        <label className="journal-search">
          <span>Look for</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} autoComplete="off" />
        </label>
      )}
      {yearsOf(fresh).map((year) => (
        <div key={year}>
          {severalYears && <h2 className="journal-year">{year}</h2>}
          <Lines lines={fresh.filter((line) => line.year === year)} marks={marks} />
        </div>
      ))}
      {yearsOf(older).map((year) => {
        const own = older.filter((line) => line.year === year);
        const started = fresh.some((line) => line.year === year);
        return (
          <details key={year} className="journal-older">
            <summary>
              <span className="journal-year">{year}</span>, {started ? `${own.length} more` : own.length === 1 ? "1 entry" : `${own.length} entries`}
            </summary>
            <Lines lines={own} marks={marks} />
          </details>
        );
      })}
      <p className="journal-empty-line" role={wanted ? "status" : undefined}>
        {wanted && found.length === 0 ? "Nothing about that yet. Maybe one day." : "The next line is still empty."}
      </p>
    </div>
  );
}

const yearsOf = (lines: ContentsLine[]) => [...new Set(lines.map((line) => line.year))];

function Lines({ lines, marks }: { lines: ContentsLine[]; marks: JournalMarks }) {
  return <ol className="journal-lines">{lines.map((line) => <Line key={line.id} line={line} mark={marks[line.slug]} />)}</ol>;
}

function Line({ line, mark }: { line: ContentsLine; mark?: JournalMark }) {
  const stopped = placeWords(mark);
  const read = mark?.read;
  return (
    <li className="journal-line">
      <Link href={`/journal/${line.slug}`}>
        <time dateTime={line.iso ?? undefined}>{line.date}</time>
        <span className="journal-line-title">{line.title}</span>
        {read === undefined
          ? <span className="journal-minutes">{line.minutes} min</span>
          : <span className="journal-minutes" data-read title={stampDay(read)}>read<span className="sr-only"> to the end</span></span>}
        {line.first && <span className="journal-line-first">{line.first}</span>}
        <span className="journal-line-facts">
          {line.spoken && <span>with my voice</span>}
          <ReaderTally kind="journal" id={line.id} reads={line.reads} />
        </span>
      </Link>
      {stopped && mark?.place && (
        <Link className="journal-back-to" href={`/journal/${line.slug}#${mark.place.id}`}>
          {stopped}
        </Link>
      )}
    </li>
  );
}
