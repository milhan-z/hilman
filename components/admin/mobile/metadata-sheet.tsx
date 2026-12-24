"use client";

import { DetailsFields, type DetailsFieldsProps } from "../details-fields";
import type { EditorDoc } from "../editor-doc";
import { MobileSheet } from "../mobile-sheet";
import { readTimeLabel } from "@/lib/read-time-core";
import { STREAMS, type Stream } from "@/lib/types";

/**
 * The line above the title, and on a phone the way into the details.
 *
 * It says what the page says there: what kind of work this is, and from when.
 * Beside a laptop's page the details are always open, so there the line is
 * only the line.
 */
export function MetadataSummary({ kind, doc, readingMinutes, onOpen }: { kind: "project" | "journal"; doc: EditorDoc; readingMinutes: number; onOpen: () => void }) {
  // Typed names count: they are this entry's tags from the next save on.
  const tags = doc.tagIds.length + (doc.newTags?.length ?? 0);
  const bits = [
    kind === "project" ? STREAMS[doc.stream as Stream]?.name ?? doc.stream : null,
    kind === "project" ? doc.year || null : readTimeLabel(readingMinutes),
    tags > 0 ? `${tags} tag${tags === 1 ? "" : "s"}` : null,
  ].filter(Boolean);

  return (
    <>
      <button type="button" onClick={onOpen} className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm xl:hidden">
        <span className="min-w-0 truncate text-soft">{bits.join(" · ")}</span>
        <span className="shrink-0 text-ink underline decoration-line-strong underline-offset-4">Details</span>
      </button>
      <p className="hidden text-sm text-soft xl:block">{bits.join(" · ")}</p>
    </>
  );
}

/** The details where there is no room beside the page: a sheet over it. */
export function MetadataSheet({ open, onClose, ...fields }: DetailsFieldsProps & { open: boolean; onClose: () => void }) {
  return (
    <MobileSheet open={open} onClose={onClose} title="Details">
      <DetailsFields {...fields} />
    </MobileSheet>
  );
}
