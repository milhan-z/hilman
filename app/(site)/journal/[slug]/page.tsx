import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlockRenderer } from "@/components/blocks/renderer";
import { JournalCard } from "@/components/journal-card";
import { PrevNext } from "@/components/prev-next";
import { EditorialReveal } from "@/components/bits/editorial-reveal";
import { ReaderCount } from "@/components/reader-count";
import { ArrowLink, EntryMeta, Tag } from "@/components/ui";
import { getJournalBySlug, getJournalPosts, getRelatedJournal, load } from "@/lib/data";
import { ContentUnavailablePage } from "@/components/content-unavailable";
import { mediaSrc } from "@/lib/cloudinary";
import { DEFAULT_SHARE_IMAGE, SITE_NAME } from "@/lib/site";
import { formatDate } from "@/lib/utils";
import { VoiceNotePlayer } from "@/components/journal/voice-note-player";
import { r2PublicUrl } from "@/lib/r2-policy";
import { publicVoiceNote } from "@/lib/voice-note";

export const revalidate = 60;

/** Rendered ahead of time and kept with ISR — see app/(site)/works/[slug]/page.tsx. */
export async function generateStaticParams() {
  const res = await load(getJournalPosts);
  return res.ok ? res.value.map((post) => ({ slug: post.slug })) : [];
}

export async function generateMetadata(
  props: {
    params: Promise<{ slug: string }>;
  }
): Promise<Metadata> {
  const params = await props.params;
  const res = await load(() => getJournalBySlug(params.slug));
  const post = res.ok ? res.value : null;
  if (!post) return {};
  const og = mediaSrc(post.cover_public_id, { width: 1200 });
  const description = post.excerpt ?? undefined;
  const path = `/journal/${post.slug}`;
  return {
    title: post.title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      url: path,
      title: post.title,
      description,
      publishedTime: post.published_at ?? undefined,
      images: og ? [{ url: og, alt: post.title }] : [DEFAULT_SHARE_IMAGE],
    },
  };
}

export default async function JournalEntryPage(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;
  // A failed read is not a missing entry — see the works detail page.
  const postRes = await load(() => getJournalBySlug(params.slug));
  if (!postRes.ok) {
    return <ContentUnavailablePage what="this entry" detail={postRes.error} />;
  }
  const post = postRes.value;
  if (!post) notFound();

  const [relatedRes, allRes] = await Promise.all([
    load(() => getRelatedJournal(post)),
    load(getJournalPosts),
  ]);
  const related = relatedRes.ok ? relatedRes.value : [];
  const all = allRes.ok ? allRes.value : [];

  const idx = all.findIndex((p) => p.slug === post.slug);
  const newer = idx > 0 ? all[idx - 1] : null;
  const older = idx >= 0 && idx < all.length - 1 ? all[idx + 1] : null;
  const toItem = (p: typeof newer) => (p ? { href: `/journal/${p.slug}`, title: p.title, image: p.cover_public_id } : null);

  // Only a recording the site can actually serve; anything else is dropped
  // quietly, and the entry is simply text only. See lib/voice-note.ts.
  const voiceNote = publicVoiceNote(post.voice_note);

  return (
    <article
      /* The one attribute that makes a journal entry read differently from a
         case study: it narrows how far media may step out of the reading
         column — see --media-lg in app/globals.css — without any block inside
         knowing which page it landed on. */
      data-reading="intimate"
      className="w-full py-14"
    >
      <header className="mx-auto max-w-3xl px-5 sm:px-8">
        {/* The title is there from the first paint; what surrounds it
            arrives. The title itself never moves: it is the page's largest
            text, and often what the first paint is measured by. */}
        <EditorialReveal>
          <EntryMeta
            items={[formatDate(post.published_at), `${post.reading_minutes} min read`]}
            trailing={<ReaderCount kind="journal" id={post.id} initial={post.reads} separator />}
          />
        </EditorialReveal>
        <h1 className="mt-4 font-display text-[clamp(2rem,7.2vw,3.815rem)] font-bold leading-[1.14] tracking-tight sm:leading-[1.06]">
          {post.title}
        </h1>
        <EditorialReveal stagger={60}>
          {post.excerpt && (
            <p className="mt-5 border-l-2 border-hl pl-4 text-lg italic leading-relaxed text-soft">
              {post.excerpt}
            </p>
          )}
          {post.tags && post.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-1.5">
              {post.tags.map((t) => (
                <Tag key={t.id}>{t.name}</Tag>
              ))}
            </div>
          )}
        </EditorialReveal>
        {/* Outside the reveal on purpose: a recording is not decoration, and
            it is there — playable — before any script has run. */}
        {voiceNote && (
          <VoiceNotePlayer
            src={r2PublicUrl(voiceNote.src, process.env.NEXT_PUBLIC_R2_PUBLIC_URL ?? "")}
            duration={voiceNote.duration_seconds}
          />
        )}
        <hr className="mt-8 border-t-2 border-ink" />
      </header>

      <div className="mt-12 w-full">
        <BlockRenderer blocks={post.blocks ?? []} />
      </div>

      {related.length > 0 && (
        <aside
          className="mx-auto mt-20 max-w-3xl border-t border-dashed border-line px-5 pt-10 sm:px-8"
          aria-labelledby="related-heading"
        >
          <h2 id="related-heading" className="mb-5 font-display text-2xl font-semibold tracking-tight">More notes like this</h2>
          <div className="space-y-4">
            {related.map((r) => (
              <JournalCard key={r.id} post={r} />
            ))}
          </div>
        </aside>
      )}

      <footer className="mx-auto mt-16 max-w-3xl px-5 sm:px-8">
        <PrevNext prev={toItem(older)} next={toItem(newer)} label="entry" />
        <div className="mt-8 border-t-2 border-line-strong pt-6">
          <ArrowLink href="/journal" back>
            Back to the garden
          </ArrowLink>
        </div>
      </footer>
    </article>
  );
}
