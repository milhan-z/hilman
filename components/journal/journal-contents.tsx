"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ReaderTally } from "@/components/reader-tally";
import { stampDay } from "@/lib/dates";
import { JOURNAL_MARKS_KEY, marksFrom, placeWords, type JournalMarks } from "@/lib/journal-marks";
import { browserStorage } from "@/lib/readers";
import { ReadStamp } from "./read-stamp";

export interface ContentsLine {
  id: string;
  slug: string;
  title: string;
  /** Its first words, as he sums it up. */
  first: string;
  date: string;
  iso: string | null;
  year: string;
  minutes: number;
  reads: number | null;
  /** He reads this one aloud. */
  spoken: boolean;
  topics: string[];
}

/** Fewer entries than this are read faster than they are searched. */
const WORTH_SEARCHING = 12;

/**
 * The page with what is in the book. Beside every entry is a ring that says
 * how long it takes; once somebody has read it to the end, their stamp is in
 * it. An entry they left halfway has a ribbon that leads back to the page.
 */
export function JournalContents({ lines }: { lines: ContentsLine[] }) {
  const [marks, setMarks] = useState<JournalMarks>({});
  const [query, setQuery] = useState("");
  useEffect(() => setMarks(marksFrom(browserStorage()?.getItem(JOURNAL_MARKS_KEY) ?? null)), []);

  const wanted = query.trim().toLowerCase();
  const found = wanted ? lines.filter((line) => [line.title, line.first, ...line.topics].join(" ").toLowerCase().includes(wanted)) : lines;
  const years = [...new Set(found.map((line) => line.year))];
  const severalYears = new Set(lines.map((line) => line.year)).size > 1;

  return (
    <>
      {lines.length > WORTH_SEARCHING && (
        <label className="journal-search">
          <span>Look for</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} autoComplete="off" />
        </label>
      )}
      {years.map((year) => (
        <div key={year}>
          {severalYears && <h3 className="journal-year">{year}</h3>}
          <ol className="journal-lines">
            {found.filter((line) => line.year === year).map((line) => {
              const mark = marks[line.slug];
              const stopped = placeWords(mark);
              return (
                <li key={line.id} className="journal-line">
                  <Link href={`/journal/${line.slug}`}>
                    <time dateTime={line.iso ?? undefined}>{line.date}</time>
                    <span className="journal-line-title">{line.title}</span>
                    {line.first && <span className="journal-line-first">{line.first}</span>}
                    <span className="journal-line-facts">
                      {line.spoken && <span>with my voice</span>}
                      <ReaderTally kind="journal" id={line.id} reads={line.reads} />
                    </span>
                    <span className="journal-ring">
                      <span>{line.minutes}</span> min
                      {mark?.read !== undefined && <ReadStamp day={stampDay(mark.read)} />}
                    </span>
                    {mark?.read !== undefined && <span className="sr-only">You read this one to the end.</span>}
                  </Link>
                  {stopped && mark?.place && (
                    <Link className="journal-ribbon-back" href={`/journal/${line.slug}#${mark.place.id}`}>
                      {stopped}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      ))}
      <p className="journal-empty-line" role={wanted ? "status" : undefined}>
        {wanted && found.length === 0 ? "Nothing about that yet. Maybe one day." : "The next page is still empty."}
      </p>
    </>
  );
}
