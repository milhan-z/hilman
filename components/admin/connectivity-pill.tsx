"use client";

import { useSyncState } from "./studio-runtime";
import { cn } from "@/lib/utils";
import type { UploadNoun } from "@/lib/studio-editor-state";

/**
 * One word about whether your work has actually left this phone.
 *
 * The studio already refuses to say "Saved" about a version that is no longer
 * on screen. This extends the same honesty across the network: "Saved" now
 * means saved *here*, and only "Synced" means the site has it. The states are
 * deliberately distinguishable without colour — a dot plus a word — because
 * "is my writing safe?" is not a question to answer with a hue.
 */

export type StudioConnectivity = "synced" | "queued" | "syncing" | "offline" | "attention";

/**
 * "2 photos", "1 clip", "3 files".
 *
 * The word is whatever is actually in the queue, not always "photo" — loop
 * clips upload through the same path, and this pill used to call them
 * photographs. See uploadNoun() in lib/studio-local/sync.ts.
 */
const uploads = (count: number, noun: UploadNoun) =>
  `${count} ${noun}${count === 1 ? "" : "s"}`;
const changes = (count: number) => `${count} ${count === 1 ? "change" : "changes"}`;

/** What is waiting, in one word and one sentence. */
export function connectivityFrom(state: {
  reachable: boolean;
  syncing: boolean;
  queued: number;
  blocked: number;
  conflicts: number;
  media: number;
  uploads?: { noun: UploadNoun };
}): { kind: StudioConnectivity; label: string; detail: string } {
  const noun = state.uploads?.noun ?? "photo";
  if (state.conflicts > 0 || state.blocked > 0) {
    const count = state.conflicts + state.blocked;
    return {
      kind: "attention",
      label: state.conflicts > 0 ? "Conflict" : "Needs a fix",
      detail: `${count} ${count === 1 ? "change needs" : "changes need"} your decision.`,
    };
  }
  if (state.syncing) {
    return {
      kind: "syncing",
      label: "Syncing",
      detail:
        state.media > 0
          ? `Uploading ${noun}s, then your changes.`
          : "Sending your changes to the site.",
    };
  }

  const waiting = [
    state.queued > 0 ? changes(state.queued) : null,
    state.media > 0 ? uploads(state.media, noun) : null,
  ].filter(Boolean) as string[];

  if (!state.reachable) {
    return {
      kind: "offline",
      label: "Offline",
      detail:
        waiting.length > 0
          ? `${waiting.join(" and ")} waiting for a connection.`
          : "Everything you write is kept on this phone until you're back.",
    };
  }
  if (waiting.length > 0) {
    return { kind: "queued", label: "Queued", detail: `${waiting.join(" and ")} waiting to send.` };
  }
  return { kind: "synced", label: "Synced", detail: "The site has everything you've saved." };
}

const DOT: Record<Exclude<StudioConnectivity, "synced">, string> = {
  queued: "bg-hl",
  syncing: "bg-hl animate-pulse motion-reduce:animate-none",
  offline: "bg-faint",
  attention: "bg-red",
};

/**
 * The state of your work, as loud as it needs to be.
 *
 * Everything on the site is how it should be, so that is a small mark you can
 * press and not a word on every screen. The words come when there is
 * something to know.
 */
export function SyncMark({ kind, label, detail, waiting, onOpen }: { kind: StudioConnectivity; label: string; detail: string; waiting: number; onOpen: () => void }) {
  const said = `${label}. ${detail} Open sync details.`;
  if (kind === "synced") {
    return (
      <button type="button" onClick={onOpen} aria-label={said} title={detail} className="flex min-h-11 min-w-11 items-center justify-center rounded-md text-faint transition-colors hover:text-ink">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M17.5 19a4.5 4.5 0 0 0 .6-8.96A6 6 0 0 0 6.3 11.1 4 4 0 0 0 7 19z" />
          <path d="m9.3 14.2 2 2 3.6-3.6" />
        </svg>
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={said}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-md border px-3 text-sm transition-colors",
        kind === "attention" ? "border-red bg-red-soft text-red" : "border-line bg-raise text-soft hover:text-ink"
      )}
    >
      <span aria-hidden className={cn("h-2 w-2 shrink-0 rounded-full", DOT[kind])} />
      {label}
      {waiting > 0 && <span className="tnum font-semibold text-ink"> {waiting}</span>}
    </button>
  );
}

export function ConnectivityPill({ onOpen }: { onOpen: () => void }) {
  const state = useSyncState();
  return <SyncMark {...connectivityFrom(state)} waiting={state.queued + state.blocked + state.conflicts + state.media} onOpen={onOpen} />;
}
