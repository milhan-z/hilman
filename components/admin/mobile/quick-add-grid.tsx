"use client";

import Link from "next/link";
import { useState } from "react";
import { StudioIcon, type StudioIconName } from "../studio-icon";
import { QuickCreateSheet } from "./quick-create-sheet";

/**
 * Four ways to start, in one row under your thumb.
 *
 * The same four the ✛ in the tab bar offers. Duplicating them here is
 * deliberate: the tab bar is for when you already know what you want, and this
 * is for the moment you open the app and are deciding. Both go through the
 * same sheet and the same editors — there is one implementation, shown twice.
 */

const TILE =
  "flex min-h-[4.75rem] flex-col items-center justify-center gap-1.5 rounded-md bg-raise text-sm font-medium text-ink transition-colors duration-[120ms] hover:bg-card-hover active:bg-card-hover sm:min-h-14 sm:flex-row sm:gap-2.5";

const Face = ({ icon, children }: { icon: StudioIconName; children: string }) => (
  <>
    <StudioIcon name={icon} size={20} className="text-soft" />
    {children}
  </>
);

export function QuickAddGrid() {
  const [noteOpen, setNoteOpen] = useState(false);

  return (
    <section aria-label="Start something new">
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        <button type="button" onClick={() => setNoteOpen(true)} className={TILE}><Face icon="note">Note</Face></button>
        <Link href="/admin/projects/new" prefetch={false} className={TILE}><Face icon="projects">Work</Face></Link>
        <Link href="/admin/journal/new" prefetch={false} className={TILE}><Face icon="journal">Journal</Face></Link>
        <Link href="/admin/media" prefetch={false} className={TILE}><Face icon="media">Photo</Face></Link>
      </div>
      <QuickCreateSheet open={noteOpen} onClose={() => setNoteOpen(false)} startWith="note" />
    </section>
  );
}
