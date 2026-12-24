import { createServerSupabase } from "@/lib/supabase/server";
import { ContentDirectory } from "@/components/admin/content-directory";
import { QueryError } from "@/components/admin/query-error";
import { findHiddenPublished } from "@/lib/studio-visibility";
import { readCountsFor } from "@/lib/studio-reads";
import { formatReaders } from "@/lib/readers";
import { formatDate } from "@/lib/utils";

export const metadata = {
  title: "Journal — Studio",
};

/** What is on the site in the site's order, newest first; then drafts, the last one touched first. */
const byDate = (a: Dated, b: Dated) => when(b).localeCompare(when(a));
type Dated = { status: string; published_at: string | null; updated_at: string };
const when = (post: Dated) => (post.status === "published" && post.published_at) || post.updated_at;

export default async function AdminJournalPage() {
  const supabase = await createServerSupabase();
  // Selecting everything so the public-visibility check sees the same content
  // the public reads do; the list itself is mapped down before it crosses to
  // the client.
  const { data: posts, error } = await supabase.from("journal_posts").select("*");

  const [hidden, reads] = await Promise.all([
    findHiddenPublished("journal", posts ?? []),
    readCountsFor(supabase, "journal"),
  ]);

  return (
    <div className="space-y-5">
      <QueryError what="the journal list" error={error?.message} />
      <ContentDirectory
        kind="journal"
        title="Journal"
        newHref="/admin/journal/new"
        publicBase="/journal"
        searchPlaceholder="Search the journal"
        items={(posts ?? []).sort(byDate).map((post) => ({
          id: post.id,
          title: post.title,
          slug: post.slug,
          status: post.status,
          featured: post.featured,
          image: post.cover_public_id,
          meta: [
            post.status === "published" && post.published_at
              ? formatDate(post.published_at)
              : `Edited ${formatDate(post.updated_at)}`,
            formatReaders(reads.get(post.id)),
          ]
            .filter(Boolean)
            .join(" · "),
          hiddenReasons: hidden.get(post.id),
        }))}
      />
    </div>
  );
}
