import { aboutPhoto } from "@/components/about-sheet";
import { HomeIndex, type IndexGroup } from "@/components/story/home-index";
import { HomeStory } from "@/components/story/home-story";
import { LocalTime } from "@/components/story/local-time";
import { Button } from "@/components/ui";
import { mediaSrc } from "@/lib/cloudinary";
import { getJournalPosts, getPage, getProjects, getSettings, load } from "@/lib/data";
import { formatDate } from "@/lib/dates";
import { storyPages, withOpenLinks } from "@/lib/home-story";
import { resolveProfileData } from "@/lib/profile";

export const revalidate = 60;

/**
 * Home: one scroll that introduces Hilman, then the contents page and a way
 * to say hello. Everything longer lives on its own page, one tap away.
 */
export default async function HomePage() {
  const [projectsRes, journalRes, homeRes, aboutRes, settingsRes] = await Promise.all([
    load(getProjects), load(getJournalPosts), load(() => getPage("home")), load(() => getPage("about")), load(getSettings),
  ]);
  const home = resolveProfileData("home", homeRes.ok ? homeRes.value?.data : undefined);
  const about = resolveProfileData("about", aboutRes.ok ? aboutRes.value?.data : undefined);
  const socials = settingsRes.ok ? settingsRes.value.socials : [];

  const projects = projectsRes.ok ? projectsRes.value : [];
  // In the order chosen in Studio, pinned works first: every pinned one, and
  // five in all when there are fewer.
  const works = projects.slice(0, Math.max(5, projects.filter((project) => project.featured).length));

  const entries = journalRes.ok ? journalRes.value : [];
  const lead = entries.find((post) => post.featured) ?? entries[0];
  const sheets = storyPages(home.story, lead);
  const pages = projectsRes.ok ? withOpenLinks(sheets, projects.map((project) => project.slug)) : sheets;
  // The ruled sheet shows the lead entry, when there is one in Studio; then
  // the list below has no need to name it again.
  const above = pages.find((page) => lead && page.link === `/journal/${lead.slug}`);
  const notes = entries.filter((post) => !above || post.id !== lead?.id).slice(0, 4);

  const portrait = mediaSrc(home.portrait)
    ? { src: home.portrait, alt: home.portrait_alt || "Hilman", cutout: false }
    : aboutPhoto(about);

  const unread = "The list couldn’t be loaded just now. The page itself may still open.";
  const groups: IndexGroup[] = [
    {
      title: "Works",
      rows: works.map((project) => ({ href: `/works/${project.slug}`, label: project.title, detail: project.year ? String(project.year) : undefined })),
      empty: projectsRes.ok ? "The first project is still on the desk." : unread,
      more: { href: "/works", label: "All works" },
    },
    {
      title: "Journal",
      rows: notes.map((post) => ({ href: `/journal/${post.slug}`, label: post.title, detail: formatDate(post.published_at) })),
      empty: journalRes.ok ? (above ? "Only the note above, so far." : "The first note is still being written.") : unread,
      more: { href: "/journal", label: "All notes" },
    },
    {
      title: "And also",
      rows: [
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
        portrait={portrait}
        statement={home.statement}
        statementNote={home.statement_note}
        pages={pages}
      />
      <HomeIndex heading="What else is in here" groups={groups} />
      <section aria-labelledby="connect-heading" className="mx-auto max-w-wide px-5 pb-8 pt-24 sm:px-8 sm:pb-16 sm:pt-36 lg:px-12">
        <h2 id="connect-heading" className="max-w-[13ch] font-display text-[clamp(2.75rem,8.5vw,6.5rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-balance">{home.closing_heading || "Say hello."}</h2>
        {home.closing_text && <p className="mt-6 max-w-md text-lg leading-relaxed text-soft sm:text-xl">{home.closing_text}</p>}
        <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3">
          <Button arrow href="/connect">Say hello</Button>
          {socials.map((social) => (
            <a key={social.label} href={social.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm font-medium underline decoration-line-strong underline-offset-4 transition-colors hover:text-pen">
              {social.label}<span className="sr-only"> (opens in a new tab)</span>
            </a>
          ))}
        </div>
        <LocalTime className="mt-6 text-sm text-soft" />
      </section>
    </>
  );
}
