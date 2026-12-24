import { createServerSupabase } from "@/lib/supabase/server";
import { ContentDirectory } from "@/components/admin/content-directory";
import { QueryError } from "@/components/admin/query-error";
import { findHiddenPublished } from "@/lib/studio-visibility";
import { readCountsFor } from "@/lib/studio-reads";
import { formatReaders } from "@/lib/readers";
import { STREAMS, type Stream } from "@/lib/types";
import { curatedOrder } from "@/lib/works-order";

export const metadata = {
  title: "Works — Studio",
};

export default async function AdminProjectsPage() {
  const supabase = await createServerSupabase();
  // Selecting everything so the public-visibility check sees the same content
  // the public reads do; the list itself is mapped down before it crosses to
  // the client.
  const { data: projects, error } = await supabase.from("projects").select("*").order("sort_order").order("created_at", { ascending: false });

  const [hidden, reads] = await Promise.all([
    findHiddenPublished("project", projects ?? []),
    readCountsFor(supabase, "project"),
  ]);

  return (
    <div className="space-y-5">
      <QueryError what="your works" error={error?.message} />
      <ContentDirectory
        kind="project"
        title="Works"
        newHref="/admin/projects/new"
        publicBase="/works"
        searchPlaceholder="Search works"
        groups={Object.entries(STREAMS).map(([value, stream]) => ({
          value,
          label: stream.name,
        }))}
        items={(projects ?? []).sort(curatedOrder).map((project) => ({
          id: project.id,
          title: project.title,
          slug: project.slug,
          status: project.status,
          featured: project.featured,
          group: project.stream,
          image: project.thumbnail_public_id || project.cover_public_id,
          meta: [
            STREAMS[project.stream as Stream]?.name ?? project.stream,
            project.year,
            formatReaders(reads.get(project.id)),
          ]
            .filter(Boolean)
            .join(" · "),
          hiddenReasons: hidden.get(project.id),
        }))}
      />
    </div>
  );
}
