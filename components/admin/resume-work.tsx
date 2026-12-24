"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { listDrafts, type LocalDraft } from "@/lib/studio-local/drafts";
import { listSnapshots, type ServerSnapshot } from "@/lib/studio-local/snapshots";
import { useSyncState } from "./studio-runtime";
import { useDeviceName } from "./mobile/status-line";
import { ago } from "@/lib/ago";

/**
 * Where you left off.
 *
 * On a phone the home screen's job is not to report on the site, it is to get
 * you back into the sentence you were halfway through. Counts and health
 * checks are useful once a week; an unfinished paragraph is useful now, so it
 * goes first and they go below.
 *
 * Reads the local database, so it is right even when the network is not — and
 * it crosses that against the last thing the server said about each row, so a
 * half-edited live article is said to be on the site rather than being quietly
 * demoted to "a draft" because there is an unsaved copy of it on this phone.
 */

/** "journal:abc123" → the editor it came from. A quick note has no row yet. */
function hrefFor(draft: LocalDraft): string | null {
  const [entity, ...rest] = draft.key.split(":");
  const id = rest.join(":");
  if (entity === "project") return `/admin/projects/${id || "new"}`;
  if (entity === "journal") return `/admin/journal/${id || "new"}`;
  return null;
}

export function ResumeWork() {
  const state = useSyncState();
  const device = useDeviceName();
  const [rows, setRows] = useState<{ draft: LocalDraft; snapshot?: ServerSnapshot }[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([listDrafts(), listSnapshots()]).then(([drafts, snapshots]) => {
      if (cancelled) return;
      const byKey = new Map(snapshots.map((snapshot) => [snapshot.key, snapshot]));
      setRows(
        drafts
          .filter((draft) => hrefFor(draft) !== null)
          .slice(0, 3)
          .map((draft) => ({ draft, snapshot: byKey.get(draft.key) }))
      );
    });
    return () => {
      cancelled = true;
    };
    // Re-read after a sync clears a draft it had saved.
  }, [state.queued, state.lastSyncedAt]);

  if (!rows || rows.length === 0) return null;

  return (
    <section aria-labelledby="resume-heading">
      <h2 id="resume-heading" className="font-display text-lg font-semibold">Where you left off</h2>
      <p className="mt-0.5 text-sm text-soft">Written on {device}. The site has not got it yet.</p>
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {rows.map(({ draft, snapshot }) => (
          <li key={draft.key}>
            <Link href={hrefFor(draft)!} prefetch={false} className="flex min-h-[4.5rem] items-center gap-3 py-2.5 transition-colors hover:bg-raise active:bg-card-hover">
              <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full bg-hl" />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-base font-medium leading-snug text-ink">{draft.label ?? "Untitled"}</span>
                <span className="mt-0.5 block truncate text-sm text-soft">
                  {[snapshot?.status === "published" ? "On the site, with changes" : "Draft", ago(draft.editedAt)].join(" · ")}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
