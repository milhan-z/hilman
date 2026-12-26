import type { Metadata } from "next";
import { ContentUnavailable } from "@/components/content-unavailable";
import { JournalIndex } from "@/components/journal/journal-index";
import { getJournalPosts, load } from "@/lib/data";
import { JOURNAL_SHARE_IMAGE, SITE_NAME } from "@/lib/site";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Journal",
  description: "The stories behind the work, people I’ve met, and things I’m still learning. The journal of Hilman, a student in Surabaya.",
  openGraph: { siteName: SITE_NAME, type: "website", url: "/journal", images: [JOURNAL_SHARE_IMAGE] },
};

export default async function JournalPage() {
  const res = await load(getJournalPosts);
  if (!res.ok) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-14 sm:px-8">
        <h1 className="font-display text-4xl font-bold leading-none tracking-tight sm:text-5xl">Journal</h1>
        <div className="mt-12">
          <ContentUnavailable what="the journal" detail={res.error} />
        </div>
      </div>
    );
  }
  return (
    <div className="journal-desk">
      <JournalIndex posts={res.value} />
    </div>
  );
}
