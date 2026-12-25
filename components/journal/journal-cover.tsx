"use client";

import { useEffect, useState } from "react";

/** Whether the book was opened already on this visit. A page's own lifetime is long enough to remember it. */
let opened = false;

/**
 * The cover that opens as somebody arrives. It is only ever in the way for a
 * second and only once: coming back from an entry, the book is lying open.
 * Without motion there is no cover, and the pages under it never wait for it.
 */
export function JournalCover() {
  const [closed] = useState(() => !opened);
  useEffect(() => {
    opened = true;
  }, []);
  if (!closed) return null;
  return (
    <div aria-hidden className="journal-cover">
      <div className="journal-label">
        <span>Journal</span>
        <span>Hilman.</span>
      </div>
    </div>
  );
}
