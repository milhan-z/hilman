import { Suspense } from "react";
import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase/server";
import { InboxList } from "@/components/admin/inbox-list";
import type { InboxMessage } from "@/components/admin/message-card";
import { checkOwnerForRender } from "@/lib/owner";
import { cloudinaryConfigured } from "@/lib/cloudinary-server";
import { siteUrl, siteUrlIsPlaceholder } from "@/lib/site";
import { findHiddenPublished } from "@/lib/studio-visibility";
import { InstallHelp } from "@/components/admin/install-help";
import { ResumeWork } from "@/components/admin/resume-work";
import { HomeHeader } from "@/components/admin/mobile/home-header";
import { QuickAddGrid } from "@/components/admin/mobile/quick-add-grid";
import { RecentList } from "@/components/admin/recent-list";
import { ago } from "@/lib/ago";

/**
 * Home.
 *
 * This was a dashboard: ten Supabase queries and two whole-table reads, all of
 * them awaited before a single pixel could be sent, in front of a grid of
 * counts. On a phone that is the wrong content *and* the wrong order — you
 * open the studio to carry on with something, not to find out how many
 * projects you have.
 *
 * So the shape is inverted. What you were doing and what you might start are
 * client-side and instant: one reads IndexedDB, the other is four links. The
 * database work happens underneath them in Suspense boundaries, streaming in
 * as it finishes rather than holding the route hostage. The counts and the
 * health check are last, because they are the part you look at once a week.
 */

export default async function AdminHome() {
  return (
    <div className="max-w-5xl pb-4">
      {/* The studio has exactly one user and the masthead already says who.
          Asking the database for a name to greet him with would put a query in
          front of the first line on the screen. */}
      <HomeHeader name="Hilman" />
      <div className="mt-6">
        <QuickAddGrid />
      </div>

      {/* A laptop has room for what came in beside what you were doing. */}
      <div className="mt-9 grid grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="space-y-9">
          {/* Reads the browser, not the database, so it is on screen before the
              first query has answered. */}
          <ResumeWork />
          <Suspense fallback={<RecentSkeleton />}>
            <Recent />
          </Suspense>
        </div>

        {/* Everything here is reference material. It streams in last on
            purpose: none of it is a reason to have opened the app. */}
        <div className="space-y-9 empty:hidden">
          <Suspense fallback={null}>
            <SiteState />
          </Suspense>
          <InstallHelp />
        </div>
      </div>
    </div>
  );
}

/* ── recent work ───────────────────────────────────────── */

async function Recent() {
  const supabase = await createServerSupabase();
  const [projects, journal] = await Promise.all([
    supabase
      .from("projects")
      .select("id, title, status, updated_at, stream, thumbnail_public_id, cover_public_id")
      .order("updated_at", { ascending: false })
      .limit(5),
    supabase
      .from("journal_posts")
      .select("id, title, status, updated_at, cover_public_id")
      .order("updated_at", { ascending: false })
      .limit(5),
  ]);

  const error = projects.error?.message ?? journal.error?.message ?? null;
  const rows = [
    ...(projects.data ?? []).map((row) => ({
      ...row,
      kind: "project" as const,
      image: row.thumbnail_public_id || row.cover_public_id,
      corner: row.stream === "digital-lab",
    })),
    ...(journal.data ?? []).map((row) => ({ ...row, kind: "journal" as const, image: row.cover_public_id, corner: false })),
  ]
    .sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1))
    .slice(0, 5)
    .map(({ id, kind, title, status, image, corner, updated_at }) => ({ id, kind, title, status, image, corner, when: ago(updated_at) }));

  return (
    <section aria-labelledby="recent-heading">
      <SectionHeading id="recent-heading">Touched last</SectionHeading>
      <div className="mt-3">
        {error ? (
          <p role="alert" className="rounded-md border border-red bg-red-soft p-4 text-sm text-red">
            Studio could not read your work just now. {error}
          </p>
        ) : rows.length === 0 ? (
          <p className="border-y border-line py-6 text-sm text-soft">Nothing here yet. A note is the quickest start.</p>
        ) : (
          <RecentList rows={rows} />
        )}
      </div>
    </section>
  );
}

/* ── the parts you check, not the parts you use ────────── */

async function SiteState() {
  const supabase = await createServerSupabase();
  // The layout already asked this during the same render; this reuses it.
  const owner = await checkOwnerForRender();

  const [projects, messages] = await Promise.all([
    supabase.from("projects").select("id", { count: "exact", head: true }),
    supabase.from("messages").select("*").in("status", ["new", "read"]).order("created_at", { ascending: false }).limit(3),
  ]);

  // `status` only exists after migration 0003 — fall back to a plain read.
  const inboxFallback = messages.error
    ? await supabase.from("messages").select("*").order("created_at", { ascending: false }).limit(3)
    : null;
  const inbox = ((messages.error ? inboxFallback?.data : messages.data) ?? []) as InboxMessage[];

  const dbError = projects.error?.message ?? null;
  const uploads = cloudinaryConfigured();
  const inOrder = !dbError && owner.ok && uploads && !siteUrlIsPlaceholder;

  return (
    <div className="space-y-9">
      <Suspense fallback={null}>
        <HiddenFromSite />
      </Suspense>

      {inbox.length > 0 && (
        <section aria-labelledby="inbox-heading">
          <div className="flex items-baseline justify-between gap-3">
            <SectionHeading id="inbox-heading">Messages</SectionHeading>
            <Link href="/admin/messages" prefetch={false} className="inline-flex min-h-11 items-center text-sm text-soft underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink">
              All of them
            </Link>
          </div>
          <div className="mt-1">
            <InboxList messages={inbox} />
          </div>
        </section>
      )}

      <Warnings
        dbError={dbError}
        placeholderUrl={siteUrlIsPlaceholder}
        statusColumnMissing={Boolean(messages.error)}
      />

      <details className="group border-y border-line">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 text-sm text-soft [&::-webkit-details-marker]:hidden">
          {inOrder ? "The database, uploads and address are in order" : "Something behind the site needs a look"}
          <span className="shrink-0 transition-transform duration-fast group-open:rotate-180 motion-reduce:transition-none">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="text-faint"><path d="m6 9 6 6 6-6" /></svg>
          </span>
        </summary>
        <dl className="space-y-2.5 pb-4 text-sm">
          <HealthRow label="Database" ok={!dbError} okText="Connected" failText="Error" />
          <HealthRow label="Only you can write" ok={owner.ok} okText="Yes" failText="Unknown" />
          <HealthRow label="Uploads" ok={uploads} okText="Working" failText="Not set up" />
          <HealthRow label="Address" ok={!siteUrlIsPlaceholder} okText={siteUrl.replace(/^https?:\/\//, "")} failText={siteUrl.replace(/^https?:\/\//, "")} />
        </dl>
      </details>
    </div>
  );
}

/**
 * Published, and still not on the public site.
 *
 * This reads every published row and runs the quality checks over it, which is
 * by some distance the most expensive thing on this screen. It is worth saying
 * and it is not worth waiting for, so it has a boundary of its own.
 */
async function HiddenFromSite() {
  const supabase = await createServerSupabase();
  const [projects, journal] = await Promise.all([
    supabase.from("projects").select("*").eq("status", "published"),
    supabase.from("journal_posts").select("*").eq("status", "published"),
  ]);
  const [hiddenProjects, hiddenJournal] = await Promise.all([
    findHiddenPublished("project", projects.data ?? []),
    findHiddenPublished("journal", journal.data ?? []),
  ]);

  const count = hiddenProjects.size + hiddenJournal.size;
  if (count === 0) return null;

  return (
    <section
      role="status"
      className="rounded-md border border-hl bg-hl-soft p-4"
      aria-label="Published items that are not on the site"
    >
      <p className="text-sm font-semibold text-ink">
        {count} published {count === 1 ? "item is" : "items are"} not on the public site.
      </p>
      <p className="mt-1 text-sm text-soft">
        They still carry demo copy, a writing prompt, or a placeholder link. The lists say which.
      </p>
      <div className="mt-1 flex gap-4 text-sm text-ink">
        {hiddenProjects.size > 0 && (
          <Link href="/admin/projects" prefetch={false} className="inline-flex min-h-11 items-center underline underline-offset-4">
            Works
          </Link>
        )}
        {hiddenJournal.size > 0 && (
          <Link href="/admin/journal" prefetch={false} className="inline-flex min-h-11 items-center underline underline-offset-4">
            Journal
          </Link>
        )}
      </div>
    </section>
  );
}

/* ── small pieces ──────────────────────────────────────── */

function SectionHeading({ id, children }: { id: string; children: React.ReactNode }) {
  return <h2 id={id} className="font-display text-lg font-semibold">{children}</h2>;
}

function RecentSkeleton() {
  return (
    <section>
      <SectionHeading id="recent-heading">Touched last</SectionHeading>
      <ul className="mt-3 animate-pulse divide-y divide-line border-y border-line motion-reduce:animate-none" aria-hidden>
        {Array.from({ length: 4 }, (_, index) => (
          <li key={index} className="flex min-h-[76px] items-center gap-3.5" style={{ opacity: 1 - index * 0.18 }}>
            <div className="h-14 w-[4.5rem] shrink-0 rounded-[3px] bg-line" />
            <div className="h-4 w-1/2 rounded bg-line" />
          </li>
        ))}
      </ul>
    </section>
  );
}

function HealthRow({
  label,
  ok,
  okText,
  failText,
}: {
  label: string;
  ok: boolean;
  okText: string;
  failText: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-soft">{label}</dt>
      <dd className={ok ? "truncate text-ink" : "truncate font-semibold text-red"}>{ok ? okText : failText}</dd>
    </div>
  );
}

function Warnings({
  dbError,
  placeholderUrl,
  statusColumnMissing,
}: {
  dbError: string | null;
  placeholderUrl: boolean;
  statusColumnMissing: boolean;
}) {
  const items: { title: string; body: string }[] = [];

  if (dbError) {
    items.push({
      title: "The database returned an error",
      body: `${dbError}. Counts and lists on this page may be incomplete.`,
    });
  }
  if (statusColumnMissing) {
    items.push({
      title: "The inbox has no status column yet",
      body:
        "Messages can be read and deleted but not archived or marked followed up. " +
        "Apply supabase/migrations/0003_owner_and_integrity.sql.",
    });
  }
  if (placeholderUrl) {
    items.push({
      title: "The public URL is still localhost",
      body:
        "Social previews, robots.txt and sitemap.xml will point at localhost. " +
        "Set NEXT_PUBLIC_SITE_URL in the deployment and rebuild.",
    });
  }

  if (items.length === 0) return null;

  return (
    <div role="alert" className="space-y-3 rounded-md border border-red bg-red-soft p-4">
      {items.map((item) => (
        <div key={item.title}>
          <p className="text-sm font-semibold text-red">{item.title}</p>
          <p className="mt-0.5 text-sm text-soft">{item.body}</p>
        </div>
      ))}
    </div>
  );
}
