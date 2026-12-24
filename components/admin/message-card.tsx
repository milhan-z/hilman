"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteMessage, setMessageStatus, type MessageStatus } from "@/app/admin/actions";
import { formatDate } from "@/lib/utils";
import { refreshUnreadMessages } from "./use-unread-messages";

/**
 * One message, with a lifecycle.
 *
 * The dashboard used to offer a single "Dismiss Message" button that deleted
 * the row. Handling a message and destroying it are different intentions, so
 * they are now different buttons — and the destructive one asks first, and
 * is only offered for a message that has already been archived.
 */

export interface InboxMessage {
  id: string;
  name: string;
  email: string;
  body: string;
  created_at: string;
  status?: MessageStatus | null;
  handled_at?: string | null;
}

/** Said beside the date, where it is not what the list is about anyway. */
const PUT_AWAY: Partial<Record<MessageStatus, string>> = { actioned: "Followed up", archived: "Archived" };

export function MessageCard({ message }: { message: InboxMessage }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const status: MessageStatus = (message.status as MessageStatus) ?? "new";

  function move(to: MessageStatus) {
    setError(null);
    startTransition(async () => {
      const res = await setMessageStatus(message.id, to);
      if (res.status === "error") setError(res.message ?? "Could not update this message.");
      else {
        void refreshUnreadMessages();
        router.refresh();
      }
    });
  }

  function destroy() {
    setError(null);
    startTransition(async () => {
      const res = await deleteMessage(message.id);
      if (res.status === "error") setError(res.message ?? "Could not delete this message.");
      else router.refresh();
    });
  }

  const replySubject = encodeURIComponent(`Re: your note via hilman.`);
  const mailto = `mailto:${message.email}?subject=${replySubject}`;
  const action = "flex min-h-12 items-center rounded-md px-3 text-sm text-soft transition-colors hover:text-ink disabled:opacity-50";

  return (
    <li id={`message-${message.id}`} className="scroll-mt-24 py-5">
      <div className="flex items-baseline gap-3">
        <p className="flex min-w-0 flex-1 items-baseline gap-2.5 text-base font-medium">
          {status === "new" && <span aria-hidden className="h-2.5 w-2.5 shrink-0 self-center rounded-full bg-hl" />}
          <span className="truncate">{message.name}</span>
          {status === "new" && <span className="sr-only"> (new)</span>}
        </p>
        <p className="shrink-0 text-sm text-soft">{[PUT_AWAY[status], formatDate(message.created_at)].filter(Boolean).join(" · ")}</p>
      </div>
      <p className="truncate text-sm text-soft">{message.email}</p>

      <p className="mt-3 max-w-prose whitespace-pre-wrap text-base leading-relaxed text-ink">{message.body}</p>

      <div className="-mx-3 mt-2 flex flex-wrap items-center">
        <a href={mailto} className={`${action} font-medium !text-ink underline decoration-line-strong underline-offset-4`}>
          Reply
        </a>
        {status === "new" && (
          <button type="button" className={action} disabled={pending} onClick={() => move("read")}>
            Mark read
          </button>
        )}
        {status !== "actioned" && (
          <button type="button" className={action} disabled={pending} onClick={() => move("actioned")}>
            Followed up
          </button>
        )}
        {status !== "archived" ? (
          <button type="button" className={action} disabled={pending} onClick={() => move("archived")}>
            Archive
          </button>
        ) : (
          <button type="button" className={action} disabled={pending} onClick={() => move("read")}>
            Back to open
          </button>
        )}
        {/* Only what has already been put away can be destroyed, so the button
            that cannot be undone never sits beside the ones used every day. */}
        {status === "archived" && (
          <button
            type="button"
            className="flex min-h-12 items-center rounded-md px-3 text-sm text-red disabled:opacity-50 sm:ml-auto"
            disabled={pending}
            onClick={() => setConfirming(true)}
          >
            Delete permanently
          </button>
        )}
      </div>

      {confirming && (
        <div className="mt-2 rounded-md border border-red bg-red-soft p-4 text-sm">
          <p className="font-semibold text-red">Delete this message from {message.name} for good?</p>
          <p className="mt-1 text-soft">It cannot be brought back. Left here, it is out of the way.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={destroy} disabled={pending} className="min-h-12 rounded-md bg-red px-4 font-semibold text-red-ink disabled:opacity-50">
              {pending ? "Deleting…" : "Delete permanently"}
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="min-h-12 rounded-md border border-line-strong px-4">
              Keep it
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 text-sm text-red">
          {error}
        </p>
      )}
    </li>
  );
}
