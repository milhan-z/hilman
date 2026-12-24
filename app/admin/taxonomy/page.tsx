import { createTag } from "../actions";
import { QueryError } from "@/components/admin/query-error";
import { TagList } from "@/components/admin/tag-list";
import { createServerSupabase } from "@/lib/supabase/server";

/**
 * Tags. There used to be a second half to this screen, Categories: a list
 * with its own form that nothing on the site has ever read. What was entered
 * there is still in the database; the form is gone so nobody fills it in.
 */
export default async function AdminTaxonomyPage() {
  const supabase = await createServerSupabase();
  const [tags, onProjects, onNotes] = await Promise.all([
    supabase.from("tags").select("id, name").order("name"),
    supabase.from("project_tags").select("tag_id"),
    supabase.from("journal_tags").select("tag_id"),
  ]);

  const counted = !onProjects.error && !onNotes.error;
  const uses = new Map<string, number>();
  for (const { tag_id } of [...(onProjects.data ?? []), ...(onNotes.data ?? [])]) uses.set(tag_id, (uses.get(tag_id) ?? 0) + 1);

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-2xl font-bold">Tags</h1>
      <p className="mt-1 text-sm text-soft">Words that tie projects and notes together. On the site they lead to everything that carries them.</p>
      <div className="mt-5">
        <QueryError what="the tags" error={tags.error?.message} />
      </div>
      <form action={createTag} className="mt-5 flex items-end gap-2">
        <label className="min-w-0 flex-1 sm:max-w-xs">
          <span className="mb-1.5 block text-sm font-medium">New tag</span>
          <input
            name="name"
            required
            className="min-h-12 w-full rounded border border-line bg-raise px-3.5 py-2.5 text-base outline-none focus:border-pen"
          />
        </label>
        <button className="min-h-12 rounded-md bg-hl px-5 text-sm font-semibold text-hl-ink hover:opacity-90">Add</button>
      </form>
      {!tags.error && (
        <TagList tags={(tags.data ?? []).map((tag) => ({ id: tag.id, name: tag.name, uses: counted ? uses.get(tag.id) ?? 0 : null }))} />
      )}
    </div>
  );
}
