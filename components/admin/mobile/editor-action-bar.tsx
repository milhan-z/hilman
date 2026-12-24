"use client";

import type { EditorAction, EditorStatus, StatusTone } from "@/lib/studio-editor-state";
import { StatusLine } from "./status-line";
import { cn } from "@/lib/utils";

/**
 * The bottom of an editor screen, while there is something to press.
 *
 * On a phone this replaces the tab bar rather than sitting above it: inside a
 * document, the thumb's home position belongs to that document. What it offers
 * is decided entirely by describeEditor(), so the buttons and the sentence
 * beside them can never disagree.
 *
 * With nothing to save it is not there. It used to stay, as an empty strip
 * with a small link at one end, and took a tenth of the screen from somebody
 * who was only reading. Where the work is, and the way to its page, are said
 * at the top.
 *
 * It does not position itself on a phone: it is a row of <MobileEditorShell />,
 * outside the scroller and above the keyboard by construction, and the shell
 * takes the row out entirely while typing.
 */

export interface EditorActionBarProps {
  status: EditorStatus;
  onAction: (action: EditorAction) => void;
  /** Disables both buttons and says why — a missing title, mostly. */
  blockedReason?: string | null;
  /** How loudly that is said. Red is for something wrong, not for something still to do. */
  blockedTone?: StatusTone;
}

export function EditorActionBar({
  status,
  onAction,
  blockedReason,
  blockedTone = "bad",
}: EditorActionBarProps) {
  const actions = [status.secondary, status.primary].filter(Boolean) as EditorAction[];
  const busy = status.state === "SAVING_DRAFT" || status.state === "PUBLISHING";
  if (actions.length === 0 && !blockedReason) return null;

  return (
    <div
      className={cn(
        "border-t border-line bg-paper",
        "pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
        "pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]",
        // A laptop's page is still a document, so there the bar has to stick
        // to the bottom of it and reach into the gutters <main> sets.
        "lg:sticky lg:bottom-0 lg:z-30 lg:-mx-8 lg:px-8"
      )}
    >
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        <div className="min-w-0">
          <StatusLine tone={blockedReason ? blockedTone : status.tone}>{blockedReason ?? status.statusLine}</StatusLine>
          {status.note && !blockedReason && <p className="mt-0.5 text-xs leading-snug text-soft">{status.note}</p>}
        </div>

        {actions.length > 0 && (
          <div className={cn("grid shrink-0 gap-2 lg:flex", actions.length > 1 ? "grid-cols-2" : "grid-cols-1")}>
            {actions.map((action) => (
              <button
                key={action.id}
                type="button"
                disabled={busy || Boolean(blockedReason)}
                onClick={() => onAction(action)}
                className={cn(
                  "min-h-12 rounded-md px-5 text-sm font-semibold",
                  // Colour and scale, 120ms: the button has to look pressed in
                  // the same frame as the finger, not after a transition.
                  "transition-[opacity,transform] duration-[120ms]",
                  "active:scale-[0.98] active:opacity-90 disabled:opacity-50",
                  action.emphasis === "accent" ? "bg-hl text-hl-ink" : "border border-line-strong text-ink"
                )}
              >
                {action.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
