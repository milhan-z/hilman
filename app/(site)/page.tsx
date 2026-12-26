import { aboutPhoto } from "@/components/about-sheet";
import { HomeIndex, type IndexGroup } from "@/components/story/home-index";
import { HomeStory, type StoryNote } from "@/components/story/home-story";
import { LocalTime } from "@/components/story/local-time";
import { Button } from "@/components/ui";
import { mediaSrc } from "@/lib/cloudinary";
import { getJournalPosts, getPage, getProjects, getSettings, load } from "@/lib/data";
import { shortDay } from "@/lib/dates";
import { hangWalls, homeFacts, storyPages, withOpenLinks, workRows } from "@/lib/home-story";
import { resolveProfileData } from "@/lib/profile";
import type { JournalPost } from "@/lib/types";

export const revalidate = 60;

/**
 * Home: one scroll that introduces Hilman, then the contents page and a way
 * to say hello. Everything longer lives on its own page, one tap away.
 */
export default async function HomePage() {
  const [projectsRes, journalRes, homeRes, aboutRes, connectRes, settingsRes] = await Promise.all([
    load(getProjects), load(getJournalPosts), load(() => getPage("home")), load(() => getPage("about")), load(() => getPage("connect")), load(getSettings),
  ]);
  const home = resolveProfileData("home", homeRes.ok ? homeRes.value?.data : undefined);
  const about = resolveProfileData("about", aboutRes.ok ? aboutRes.value?.data : undefined);
  const connect = resolveProfileData("connect", connectRes.ok ? connectRes.value?.data : undefined);
  const socials = settingsRes.ok ? settingsRes.value.socials : [];

  const projects = projectsRes.ok ? projectsRes.value : [];

  const entries = journalRes.ok ? journalRes.value : [];
  const lead = entries.find((post) => post.featured) ?? entries[0];
  const sheets = storyPages(home.story, lead);
  const pages = projectsRes.ok ? withOpenLinks(hangWalls(sheets, projects), projects) : sheets;
  // The ruled sheet shows the lead entry, and the next few on the lines under it.
  const onSheet = pages.some((page) => page.look === "note" && page.link === `/journal/${lead?.slug}`);
  const notes = onSheet ? entries.filter((post) => post.id !== lead?.id).slice(0, 3).map(toNote) : [];

  const portrait = mediaSrc(home.portrait)
    ? { src: home.portrait, alt: home.portrait_alt || "Hilman", cutout: false }
    : aboutPhoto(about);

  const unread = "The list couldn’t be loaded just now. The page itself may still open.";
  const groups: IndexGroup[] = [
    {
      title: "Works",
      rows: workRows(projects),
      empty: projectsRes.ok ? "The first project is still on the desk." : unread,
      more: { href: "/works", label: "All works" },
    },
    {
      title: "And also",
      rows: [
        { href: "/journal", label: "The Journal", detail: journalRes.ok ? entriesSoFar(entries.length) : "stories and small moments" },
        { href: "/about", label: "About me", detail: "the longer story" },
        { href: "/lab", label: "The Lab", detail: "wild ideas you can try" },
      ],
    },
  ];

  return (
    <>
      <HomeStory
        headline={home.headline}
        intro={home.intro}
        now={connect.availability}
        portrait={portrait}
        statement={home.statement}
        statementNote={home.statement_note}
        facts={homeFacts(home.facts, projectsRes.ok ? projects.map((project) => project.slug) : undefined)}
        pages={pages}
        contents={[
          { href: "/works", label: "Works", count: projects.length },
          { href: "/journal", label: "Journal", count: entries.length },
          { href: "/lab", label: "Lab" },
          { href: "/about", label: "About me" },
        ]}
        notes={notes}
      />
      <HomeIndex heading="What else is in here" groups={groups} />
      <section aria-labelledby="connect-heading" className="mx-auto max-w-wide px-5 pb-2 pt-12 sm:px-8 sm:pb-12 sm:pt-28 lg:px-12">
        <h2 id="connect-heading" className="max-w-[13ch] font-display text-[clamp(2rem,8.2vw,5.5rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-balance">{home.closing_heading || "Say hello."}</h2>
        {home.closing_text && <p className="mt-2.5 max-w-md text-base text-soft sm:mt-6 sm:text-lg sm:leading-relaxed">{home.closing_text}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-x-7 gap-y-1 sm:mt-8 sm:gap-y-3">
          <Button arrow href="/connect">Say hello</Button>
          {socials.map((social) => (
            <a key={social.label} href={social.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm font-medium underline decoration-line-strong underline-offset-4 transition-colors hover:text-pen">
              {social.label}<span className="sr-only"> (opens in a new tab)</span>
            </a>
          ))}
        </div>
        <LocalTime className="mt-2.5 text-sm text-soft sm:mt-6" />
      </section>
    </>
  );
}

const entriesSoFar = (count: number) => (count === 0 ? "the first note is being written" : count === 1 ? "one note so far" : `${count} notes so far`);

const toNote = (post: JournalPost): StoryNote => ({ href: `/journal/${post.slug}`, title: post.title, day: shortDay(post.published_at), iso: post.published_at ?? undefined });
