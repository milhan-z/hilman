import Link from "next/link";
import type { InboxMessage } from "./message-card";

/**
 * The inbox, as it is shown on Studio's Home: who wrote, how it starts, and
 * whether it is new. Answering, archiving and deleting live on the Messages
 * screen. Three open messages with five buttons each, one of them "Delete
 * permanently", was a lot of decisions for a screen you only pass through.
 */
export function InboxList({ messages }: { messages: InboxMessage[] }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
      {messages.map((message) => {
        const isNew = (message.status ?? "new") === "new";
        return (
          <li key={message.id}>
            <Link
              href={`/admin/messages#message-${message.id}`}
              prefetch={false}
              className="flex min-h-[56px] items-center gap-3 px-3.5 py-2.5 transition-colors active:bg-card-hover"
            >
              <span aria-hidden className={`h-2.5 w-2.5 shrink-0 rounded-full ${isNew ? "bg-hl" : "border border-line-strong"}`} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink">
                  {message.name}
                  {isNew && <span className="sr-only"> (new)</span>}
                </span>
                <span className="mt-0.5 block truncate text-sm text-soft">{message.body}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
