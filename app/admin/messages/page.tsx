import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import { choice, choiceRow } from "@/components/admin/choices";
import { ScreenHeading } from "@/components/admin/screen-heading";
import { MessageCard, type InboxMessage } from "@/components/admin/message-card";
import type { MessageStatus } from "@/app/admin/actions";

const FILTERS: { key: string; label: string; statuses: MessageStatus[] }[] = [
  { key: "open", label: "Open", statuses: ["new", "read"] },
  { key: "actioned", label: "Followed up", statuses: ["actioned"] },
  { key: "archived", label: "Archived", statuses: ["archived"] },
  { key: "all", label: "All", statuses: ["new", "read", "actioned", "archived"] },
];

export default async function AdminMessagesPage(
  props: {
    searchParams: Promise<{ view?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const active = FILTERS.find((f) => f.key === searchParams.view) ?? FILTERS[0];

  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .order("created_at", { ascending: false });

  const all = (data ?? []) as InboxMessage[];
  // Rows written before migration 0003 have no status — treat them as new.
  const withStatus = all.map((m) => ({ ...m, status: (m.status ?? "new") as MessageStatus }));
  const messages = withStatus.filter((m) => active.statuses.includes(m.status as MessageStatus));

  const counts = Object.fromEntries(
    FILTERS.map((f) => [f.key, withStatus.filter((m) => f.statuses.includes(m.status as MessageStatus)).length])
  );

  return (
    <div className="max-w-3xl">
      <ScreenHeading title="Messages" line="What people wrote on Connect. Archive what is done; from there it can be deleted for good." />

      {error && (
        <p role="alert" className="mt-5 rounded border border-red bg-red-soft p-4 text-sm text-red">
          Could not read the inbox: {error.message}
        </p>
      )}

      <nav aria-label="Which messages to show" className={`${choiceRow} mt-3`}>
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={f.key === "open" ? "/admin/messages" : `/admin/messages?view=${f.key}`}
            aria-current={f.key === active.key ? "page" : undefined}
            className={choice(f.key === active.key)}
          >
            {f.label}
            <span className="tnum ml-1.5 text-sm font-normal text-soft">{counts[f.key] ?? 0}</span>
          </Link>
        ))}
      </nav>

      <ul className="mt-3 divide-y divide-line border-y border-line">
        {messages.map((m) => (
          <MessageCard key={m.id} message={m} />
        ))}
        {messages.length === 0 && !error && (
          <li className="py-10 text-center text-base text-soft">
            {withStatus.length === 0 ? "No messages yet." : `Nothing in “${active.label}”.`}
          </li>
        )}
      </ul>
    </div>
  );
}
