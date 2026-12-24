import { SettingsForm } from "@/components/admin/settings-form";
import { createServerSupabase } from "@/lib/supabase/server";
import { sanitizePublicSettings } from "@/lib/content-quality";
import { DEFAULT_SETTINGS, type Settings } from "@/lib/types";
import { QueryError } from "@/components/admin/query-error";

export default async function AdminSettingsPage() {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("settings").select("key, value");
  const map = Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
  // The same list visitors get, so the form never shows a link the site hides.
  const settings = sanitizePublicSettings({ ...DEFAULT_SETTINGS, ...map } as Settings);

  return (
    <div className="space-y-5">
      <h1 className="flex min-h-12 items-center font-display text-2xl font-bold sm:text-3xl">Settings</h1>
      <QueryError what="the current settings" error={error?.message} />
      <SettingsForm settings={settings} />
    </div>
  );
}
