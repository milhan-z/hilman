"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteTag } from "@/app/admin/actions";

export interface TagUse {
  id: string;
  name: string;
  /** How many projects and notes carry it. Null when that could not be read. */
  uses: number | null;
}

/**
 * Every tag, how much it is used, and a way to delete one that asks first.
 *
 * Deleting a tag takes it off everything that carries it, and it used to be
 * one tap on a cross twelve pixels wide, with no question and no way back.
 */
export function TagList({ tags }: { tags: TagUse[] }) {
  const router = useRouter();
  const [asking, setAsking] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function remove(id: string) {
    setError(null);
    startTransition(async () => {
      try {
        await deleteTag(id);
        setAsking(null);
        router.refresh();
      } catch {
        setError("Could not delete that tag. Check the connection and try again.");
      }
    });
  }

  if (tags.length === 0) {
    return <p className="mt-5 rounded border border-dashed border-line-strong p-8 text-center text-sm text-soft">No tags yet. They are also made while you write, in the Tags field of a project or a note.</p>;
  }

  return (
    <>
      <ul className="mt-5 divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
        {tags.map((tag) => (
          <li key={tag.id} className="px-3.5">
            <div className="flex min-h-12 items-center gap-3">
              <span className="min-w-0 flex-1 truncate font-medium">{tag.name}</span>
              <span className="text-sm text-soft">{tag.uses === null ? "" : tag.uses === 0 ? "not used" : `on ${tag.uses}`}</span>
              <button
                type="button"
                aria-label={`Delete the tag ${tag.name}`}
                aria-expanded={asking === tag.id}
                onClick={() => setAsking(asking === tag.id ? null : tag.id)}
                className="-mr-2 min-h-12 px-2 text-sm text-red"
              >
                Delete
              </button>
            </div>
            {asking === tag.id && (
              <div className="flex flex-wrap items-center gap-2 pb-3 text-sm">
                <p className="w-full text-soft">
                  {tag.uses ? `It comes off ${tag.uses} ${tag.uses === 1 ? "entry" : "entries"}, which otherwise stay as they are.` : "Nothing carries it."}
                </p>
                <button type="button" disabled={pending} onClick={() => remove(tag.id)} className="min-h-12 rounded bg-red px-4 font-semibold text-red-ink disabled:opacity-50">
                  {pending ? "Deleting…" : "Delete tag"}
                </button>
                <button type="button" onClick={() => setAsking(null)} className="min-h-12 rounded border border-line-strong px-4">Keep it</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="mt-3 text-sm text-red">{error}</p>}
    </>
  );
}
