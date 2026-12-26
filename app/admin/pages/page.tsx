import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import { ScreenHeading } from "@/components/admin/screen-heading";
import { InitPagesButton } from "@/components/admin/init-pages-button";
import { CORE_PAGES, PAGE_SCHEMAS } from "@/components/admin/page-schemas";
import { GUIDE_URL } from "@/lib/studio-nav";

const PUBLIC_PATH: Record<string, string> = {
  home: "/",
  about: "/about",
  connect: "/connect",
  lab: "/lab",
};

export default async function AdminPagesPage() {
  const supabase = await createServerSupabase();
  const { data: pages, error } = await supabase
    .from("pages")
    .select("slug, title, updated_at")
    .order("slug");

  const saved = pages ?? [];
  const present = new Set(saved.map((p) => p.slug));
  const missing = CORE_PAGES.filter((slug) => !present.has(slug));
  // The others open with what the site shows now, and get their row when saved.
  // In the order the site has them, which is the order the forms are written in.
  const known = Object.keys(PAGE_SCHEMAS);
  const place = (slug: string) => (known.includes(slug) ? known.indexOf(slug) : known.length);
  const rows = [
    ...saved,
    ...Object.values(PAGE_SCHEMAS).filter(({ slug }) => !present.has(slug) && !CORE_PAGES.includes(slug)),
  ].sort((a, b) => place(a.slug) - place(b.slug));

  return (
    <div className="max-w-3xl space-y-5">
      <ScreenHeading title="Pages" />

      {error && (
        <p role="alert" className="rounded border border-red bg-red-soft p-4 text-sm text-red">
          Could not read the page list: {error.message}
        </p>
      )}

      {!error && <InitPagesButton missing={missing} />}

      <ul className="divide-y divide-line border-y border-line">
        {rows.map((p) => (
          <li key={p.slug}>
            <Link href={`/admin/pages/${p.slug}`} className="flex min-h-[4.5rem] items-center gap-4 py-3 transition-colors hover:bg-raise active:bg-card-hover">
              <span className="min-w-0 flex-1">
                <span className="block text-base font-medium">{PAGE_SCHEMAS[p.slug]?.title ?? p.title}</span>
                <span className="block text-sm text-soft">{PAGE_SCHEMAS[p.slug]?.line ?? PUBLIC_PATH[p.slug] ?? `/${p.slug}`}</span>
              </span>
              <span aria-hidden className="shrink-0 text-faint">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6" /></svg>
              </span>
            </Link>
          </li>
        ))}
        {rows.length === 0 && !error && (
          <li className="px-4 py-8 text-center text-sm text-soft">
            No pages yet. The button above makes them.
          </li>
        )}
      </ul>

      {/* His own manual, in Indonesian, kept next to the code it is about. */}
      <p className="text-sm text-soft">
        Not sure what shows up where?{" "}
        <a href={GUIDE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-medium text-pen underline underline-offset-4">
          Buka panduannya<span className="sr-only"> (opens in a new tab)</span>
        </a>
      </p>
    </div>
  );
}
