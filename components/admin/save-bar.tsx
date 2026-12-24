"use client";

import { SaveStatus } from "./save-status";
import type { SaveState } from "./use-editor-draft";
import { cn } from "@/lib/utils";

/**
 * Save, for the screens that are one form: Pages and Settings.
 *
 * It comes up with the first change and says afterwards that it arrived.
 * Before that there is nothing to save, so there is no button to wonder about.
 */
export function SaveBar({ state, busy, onSave, label, overTabs = false }: { state: SaveState; busy: boolean; onSave: () => void; label: string; /** The phone's tab bar is on this screen. */ overTabs?: boolean }) {
  if (state.kind === "clean" && !state.savedAt) return null;
  const saving = busy || state.kind === "saving";
  const done = !saving && (state.kind === "clean" || state.kind === "queued");
  return (
    <div
      className={cn(
        "sticky z-10 -mx-4 mt-8 flex min-h-[4.5rem] items-center justify-between gap-3 border-t border-line bg-paper px-4 py-3 sm:mx-0 sm:px-0",
        !overTabs && "pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      )}
      // Rides above the keyboard — see <KeyboardInset />.
      style={{ bottom: overTabs ? "max(var(--keyboard-inset, 0px), var(--studio-tabs))" : "var(--keyboard-inset, 0px)" }}
    >
      <SaveStatus state={state} />
      {!done && (
        <button type="button" onClick={onSave} disabled={saving} className="min-h-12 shrink-0 rounded-md bg-hl px-5 text-sm font-semibold text-hl-ink disabled:opacity-50">
          {saving ? "Saving…" : label}
        </button>
      )}
    </div>
  );
}
