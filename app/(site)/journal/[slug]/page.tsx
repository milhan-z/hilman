import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { JournalSheets } from "@/components/journal/journal-sheets";
import { NextPage } from "@/components/journal/next-page";
import { ReadingMark } from "@/components/journal/reading-mark";
import { VoiceNotePlayer } from "@/components/journal/voice-note-player";
import { ReaderCount } from "@/components/reader-count";
import { getJournalBySlug, getJournalPosts, load } from "@/lib/data";
import { ContentUnavailablePage } from "@/components/content-unavailable";
import { movedTo } from "@/lib/moved";
import { shareImage } from "@/lib/share";
import { JOURNAL_SHARE_IMAGE, SITE_NAME } from "@/lib/site";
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
  if (!post) return { title: "Page not found" };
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
      images: [shareImage(post.cover_public_id, post.title) ?? JOURNAL_SHARE_IMAGE],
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
  if (!post) {
    const moved = movedTo(`/journal/${params.slug}`);
    if (moved) permanentRedirect(moved);
    notFound();
  }

  // The book is in the order it was written, and the list comes newest first:
  // the page after this one is the entry above it.
  const allRes = await load(getJournalPosts);
  const all = allRes.ok ? allRes.value : [];
  const at = all.findIndex((entry) => entry.slug === post.slug);

  // Only a recording the site can actually serve; anything else is dropped
  // quietly, and the entry is simply text only. See lib/voice-note.ts.
  const voiceNote = publicVoiceNote(post.voice_note);

  return (
    <article
      /* What keeps a picture in an entry quieter than one in a case study:
         see --media-lg in app/globals.css. */
      data-reading="intimate"
      className="journal-entry"
    >
      <div aria-hidden className="journal-ribbon"><span /></div>
      <Link href="/journal" className="journal-tab">Contents</Link>
      <JournalSheets
        post={post}
        opening={
          <>
            {voiceNote && (
              <VoiceNotePlayer
                src={r2PublicUrl(voiceNote.src, process.env.NEXT_PUBLIC_R2_PUBLIC_URL ?? "")}
                duration={voiceNote.duration_seconds}
              />
            )}
            <p className="journal-facts">
              {(post.tags ?? []).map((tag) => <span key={tag.id}>{tag.name}</span>)}
              <ReaderCount kind="journal" id={post.id} initial={post.reads} />
            </p>
          </>
        }
        end={<ReadingMark slug={post.slug} />}
      />
      <NextPage next={at > 0 ? all[at - 1] : null} before={at >= 0 && at < all.length - 1 ? all[at + 1] : null} />
    </article>
  );
}
