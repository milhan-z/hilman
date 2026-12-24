import { MediaLibrary } from "@/components/admin/media-library";
import { cloudinaryConfigured } from "@/lib/cloudinary-server";
import { createServerSupabase } from "@/lib/supabase/server";
import type { MediaRow } from "@/lib/types";
import { QueryError } from "@/components/admin/query-error";

export default async function AdminMediaPage() {
  const supabase = await createServerSupabase();
  const { data: media, error } = await supabase
    .from("media")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div className="max-w-5xl">
      <MediaLibrary media={(media as MediaRow[]) ?? []}>
        {!cloudinaryConfigured() && (
          <p className="mt-4 rounded-md border border-hl bg-hl-soft px-4 py-3 text-sm">
            Uploads are off here: this copy of the site has no keys for Cloudinary.
          </p>
        )}
        <div className="mt-4 empty:hidden">
          <QueryError what="the media library" error={error?.message} />
        </div>
      </MediaLibrary>
    </div>
  );
}
