"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { HandDrawnReveal } from "@/components/bits/hand-drawn-reveal";
import { stampDay } from "@/lib/dates";
import { JOURNAL_MARKS_KEY, marksFrom, markPlace, markRead, type JournalMarks } from "@/lib/journal-marks";
import { browserStorage } from "@/lib/readers";
import { ReadStamp } from "./read-stamp";

/**
 * The end of an entry: his name under it, and a stamp for whoever got here.
 * On the way there it keeps the ribbon on the page being read, so the
 * contents can say where somebody stopped (components/journal/journal-contents).
 */
export function ReadingMark({ slug }: { slug: string }) {
  const end = useRef<HTMLDivElement>(null);
  const [read, setRead] = useState<number | null>(null);

  useEffect(() => {
    const store = browserStorage();
    const marks = () => marksFrom(store?.getItem(JOURNAL_MARKS_KEY) ?? null);
    const keep = (next: JournalMarks) => {
      try {
        store?.setItem(JOURNAL_MARKS_KEY, JSON.stringify(next));
      } catch {
        // A full or a closed storage costs the ribbon, never the reading.
      }
    };
    setRead(marks()[slug]?.read ?? null);
    if (typeof IntersectionObserver === "undefined") return;

    // The page under the middle of the window is the one being read.
    const pages = [...document.querySelectorAll<HTMLElement>("[data-journal-page]")];
    const middle = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const page = entry.target as HTMLElement;
          if (entry.isIntersecting && page !== pages[0]) keep(markPlace(marks(), slug, { id: page.id, title: page.dataset.journalPage ?? "" }, Date.now()));
        }
      },
      { rootMargin: "-50% 0px -50% 0px" }
    );
    pages.forEach((page) => middle.observe(page));

    const last = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        const next = markRead(marks(), slug, Date.now());
        keep(next);
        setRead(next[slug].read ?? null);
        last.disconnect();
      },
      { threshold: 0.7 }
    );
    if (end.current) last.observe(end.current);
    return () => {
      middle.disconnect();
      last.disconnect();
    };
  }, [slug]);

  return (
    <div ref={end} className="journal-end" data-read={read !== null || undefined}>
      <div>
        <p className="journal-sign">
          Hilman.
          <span aria-hidden><HandDrawnReveal variant="underline2" tone="red" trigger="view" fluid strokeWidth={3.5} /></span>
        </p>
        <p className="journal-thanks">
          You read all of it. Thank you. If it reminded you of something, <Link href="/connect#card">write me a card</Link>.
        </p>
      </div>
      <ReadStamp day={read === null ? "" : stampDay(read)} />
    </div>
  );
}
