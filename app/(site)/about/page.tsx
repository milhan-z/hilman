import type { Metadata } from "next";
import { AboutSheet, aboutPhoto } from "@/components/about-sheet";
import { ContentUnavailablePage } from "@/components/content-unavailable";
import { SectionReveal } from "@/components/motion";
import { PersonalMoments } from "@/components/personal-moments";
import { ArrowLink, Button, Kicker } from "@/components/ui";
import { rolesWithOpenLinks, toolLine } from "@/lib/about-roles";
import { getPage, getProjects, getSettings, load } from "@/lib/data";
import { inScript, personData } from "@/lib/person";
import { resolveProfileData } from "@/lib/profile";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "About",
  description: "I was making posters and videos long before I wrote any code. The longer story of Muhammad Hilman Azhar, who studies Informatics at ITS in Surabaya.",
};

function strings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && Boolean(item.trim()))
    : [];
}

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

export default async function AboutPage() {
  const [pageRes, projectsRes, settingsRes] = await Promise.all([load(() => getPage("about")), load(getProjects), load(getSettings)]);
  if (!pageRes.ok) {
    return <ContentUnavailablePage what="the About page" detail={pageRes.error} />;
  }
  const d = resolveProfileData("about", pageRes.value?.data);
  const fullName = text(d.full_name);
  const works = projectsRes.ok ? projectsRes.value.map((project) => project.slug) : undefined;

  return (
    <div className="mx-auto max-w-wide px-3 pb-2 pt-4 sm:px-8 sm:pb-12 sm:pt-10 lg:px-12">
      {fullName && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: inScript(personData({ name: fullName, socials: settingsRes.ok ? settingsRes.value.socials : [] })) }}
        />
      )}
      {/* The old About Me page's title, on the page itself: a yellow rule running into it. */}
      <header className="flex items-center gap-5 sm:gap-8">
        <span aria-hidden className="h-[3px] min-w-8 flex-1 bg-hl" />
        <h1 className="shrink-0 font-display text-4xl font-bold leading-none tracking-tight about-title sm:text-5xl">About me</h1>
      </header>

      {/* One sheet of cream linen paper holds all of About, with the page's
          own background around it, as the old page lay on its desk. */}
      <div className="paper-linen relative mt-10 rounded-[3px] shadow-lift sm:mt-16">
        <AboutSheet
          photo={aboutPhoto(d)}
          caption={text(d.portrait_caption)}
          fullName={text(d.full_name)}
          lede={text(d.lede)}
          cv={text(d.cv_url)}
          interests={strings(d.interests)}
          story={strings(d.story)}
          note={text(d.personal_note)}
          prizes={rolesWithOpenLinks(d.prizes, works)}
          focus={strings(d.focus)}
          roles={rolesWithOpenLinks(d.timeline, works)}
          tools={strings(d.tools).map(toolLine)}
        />

        {/* The rest of the sheet is written in the light theme, so the
            notebook's usual type is ink on this paper in either theme. */}
        <div data-theme="light" className="px-4 pb-4 text-ink sm:px-10 sm:pb-12 lg:px-12 lg:pb-14">
          {d.community_story && (
            <SectionReveal>
              <section id="people" className="mt-3 scroll-mt-6 border-t border-dashed border-line-strong pt-5 sm:mt-10 sm:pt-12" aria-labelledby={d.community_heading ? "community-heading" : undefined} aria-label={d.community_heading ? undefined : "People and community"}>
                <div className="grid gap-2.5 sm:gap-7 lg:grid-cols-[0.85fr_1.3fr] lg:gap-20">
                  <div>
                    {/* Not "the people are part of the story": the note that
                        ends the story, just above, says that already. */}
                    <Kicker>a little more than the work</Kicker>
                    {d.community_heading && <h2 id="community-heading" className="mt-2 max-w-md font-display text-2xl font-medium tracking-tight sm:mt-4 sm:text-3xl">{d.community_heading}</h2>}
                  </div>
                  <div className="lg:pt-8">
                    <p className="max-w-2xl whitespace-pre-line text-base text-soft sm:text-[1.0625rem] sm:leading-relaxed">{d.community_story}</p>
                    <ArrowLink href="/journal" className="mt-1 sm:mt-6">Read my notes &amp; stories</ArrowLink>
                  </div>
                </div>
              </section>
            </SectionReveal>
          )}

          <PersonalMoments moments={d.moments} />

          <section className="mt-4 border-2 border-ink bg-cream px-4 py-4 sm:mt-12 sm:px-10 sm:py-10" aria-labelledby="about-connect-heading">
            <div className="flex flex-col justify-between gap-3 sm:gap-7 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <h2 id="about-connect-heading" className="font-display text-2xl font-medium tracking-tight">Have something in mind?</h2>
                <p className="mt-1.5 text-soft sm:mt-3">A creative project, a tech idea, or just a conversation. I&apos;d love to meet the person behind it.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button arrow href="/connect">Say hello</Button>
                {d.cv_url && <Button arrow href={d.cv_url} variant="ghost">Read my CV</Button>}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
