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
    <div>
      <h1 className="font-display text-2xl font-bold">Settings</h1>
      <p className="mt-1 text-sm text-soft">Where to find you, and the site’s menu.</p>
      <div className="mt-5">
        <QueryError what="the current settings" error={error?.message} />
      </div>
      <div className="mt-6">
        <SettingsForm settings={settings} />
      </div>
    </div>
  );
}
