import { notFound } from "next/navigation";
import {
  PageBar,
  RawPageDataEditor,
  StructuredPageEditor,
} from "@/components/admin/structured-page-editor";
import { InitPagesButton } from "@/components/admin/init-pages-button";
import { CORE_PAGES, PAGE_SCHEMAS } from "@/components/admin/page-schemas";
import { createServerSupabase } from "@/lib/supabase/server";
import { PROFILE_DEFAULTS, resolveProfileData } from "@/lib/profile";

const PUBLIC_PATH: Record<string, string> = {
  home: "/",
  about: "/about",
  connect: "/connect",
  lab: "/lab",
};

export default async function PageEditorPage(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;
  const schema = PAGE_SCHEMAS[params.slug];
  const supabase = await createServerSupabase();
  const { data: saved, error } = await supabase
    .from("pages")
    .select("*")
    .eq("slug", params.slug)
    .maybeSingle();

  if (error) {
    return (
      <div className="max-w-3xl">
        <PageBar title={schema?.title ?? params.slug} />
        <p role="alert" className="mt-6 rounded border border-red bg-red-soft p-4 text-sm text-red">
          Could not read this page: {error.message}
        </p>
      </div>
    );
  }

  // Only the core pages are made by the database. Any other one with a form
  // opens with what the site shows now, and its first save makes the row.
  const page = saved ?? (schema && !CORE_PAGES.includes(params.slug) ? { slug: params.slug, title: schema.title, data: {} } : null);

  // A missing row is not a missing route. Offer to create it instead of 404ing
  // into a dead end that points at a destructive seed script.
  if (!page) {
    if (!schema) notFound();
    return (
      <div className="max-w-3xl space-y-5">
        <PageBar title={schema.title} />
        <p className="text-sm text-soft">
          This page doesn&apos;t exist in the database yet.
        </p>
        <InitPagesButton missing={[params.slug]} />
      </div>
    );
  }

  return schema ? (
    <StructuredPageEditor
      key={page.slug}
      schema={schema}
      title={page.title}
      data={page.data ?? {}}
      initialData={resolveProfileData(page.slug, page.data ?? {})}
      preserveEmptyFields={Object.keys(PROFILE_DEFAULTS[page.slug] ?? {})}
      previewHref={PUBLIC_PATH[page.slug]}
    />
  ) : (
    <div className="max-w-3xl">
      <PageBar title={page.title} />
      <div className="mt-6">
        <RawPageDataEditor slug={page.slug} title={page.title} data={page.data ?? {}} />
      </div>
    </div>
  );
}
