"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ReaderTally } from "@/components/reader-tally";
import { stampDay } from "@/lib/dates";
import { JOURNAL_MARKS_KEY, marksFrom, placeWords, type JournalMark, type JournalMarks } from "@/lib/journal-marks";
import { browserStorage } from "@/lib/readers";
import { ReadStamp } from "./read-stamp";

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
const FRESH = 8;
/** Up to this many, every one of them says how it begins. After it, the newest three do. */
const ALL_BEGIN = 6;

/**
 * The page with what is in the book. Beside every entry is a ring that says
 * how long it takes; once somebody has read it to the end, their stamp is in
 * it. An entry they left halfway has a ribbon that leads back to the page.
 *
 * It stays one page however long he goes on writing: the newest entries lie
 * open, and every year before them is one line that opens. They are all in
 * the HTML, so it takes no script to get to any of them.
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
  const begins = (line: ContentsLine) => lines.length <= ALL_BEGIN || lines.indexOf(line) < 3;

  return (
    <>
      {lines.length > WORTH_SEARCHING && (
        <label className="journal-search">
          <span>Look for</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} autoComplete="off" />
        </label>
      )}
      {yearsOf(fresh).map((year) => (
        <div key={year}>
          {severalYears && <h3 className="journal-year">{year}</h3>}
          <Lines lines={fresh.filter((line) => line.year === year)} marks={marks} begins={begins} />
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
            <Lines lines={own} marks={marks} begins={begins} />
          </details>
        );
      })}
      <p className="journal-empty-line" role={wanted ? "status" : undefined}>
        {wanted && found.length === 0 ? "Nothing about that yet. Maybe one day." : "The next page is still empty."}
      </p>
    </>
  );
}

const yearsOf = (lines: ContentsLine[]) => [...new Set(lines.map((line) => line.year))];

function Lines({ lines, marks, begins }: { lines: ContentsLine[]; marks: JournalMarks; begins: (line: ContentsLine) => boolean }) {
  return <ol className="journal-lines">{lines.map((line) => <Line key={line.id} line={line} mark={marks[line.slug]} begins={begins(line)} />)}</ol>;
}

function Line({ line, mark, begins }: { line: ContentsLine; mark?: JournalMark; begins: boolean }) {
  const stopped = placeWords(mark);
  const read = mark?.read;
  return (
    <li className="journal-line">
      <Link href={`/journal/${line.slug}`}>
        <time dateTime={line.iso ?? undefined}>{line.date}</time>
        <span className="journal-line-title">{line.title}</span>
        {begins && line.first && <span className="journal-line-first">{line.first}</span>}
        <span className="journal-line-facts">
          {line.spoken && <span>with my voice</span>}
          <ReaderTally kind="journal" id={line.id} reads={line.reads} />
        </span>
        <span className="journal-ring">
          <span>{line.minutes}</span> min
          {read !== undefined && <ReadStamp day={stampDay(read)} />}
        </span>
        {read !== undefined && <span className="sr-only">You read this one to the end.</span>}
      </Link>
      {stopped && mark?.place && (
        <Link className="journal-ribbon-back" href={`/journal/${line.slug}#${mark.place.id}`}>
          {stopped}
        </Link>
      )}
    </li>
  );
}
