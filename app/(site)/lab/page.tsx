import type { Metadata } from "next";
import { HandDrawnReveal } from "@/components/bits/hand-drawn-reveal";
import { LabContents } from "@/components/lab/contents";
import { LabIdeas } from "@/components/lab/ideas";
import { CustomBlock } from "@/components/lab/registry";
import { SmallDrawings } from "@/components/lab/small-drawings";
import { SectionReveal } from "@/components/motion";
import { PageTop } from "@/components/page-top";
import { ArrowLink } from "@/components/ui";
import { getPage, getProjects, load } from "@/lib/data";
import { labIdeas } from "@/lib/lab";
import { resolveProfileData } from "@/lib/profile";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Lab",
  description: "Hilman’s wild ideas, and the first versions of them you can try right on the page.",
};

const toys = [
  { component: "ink-field", title: "Ink Field", note: "Ink soaking into paper. A cursor or a finger stirs it, and no two runs look the same." },
  { component: "doodle-pad", title: "Doodle Pad", note: "One page of this notebook and its three pens. Draw me something." },
];

/**
 * His ideas come first, from Studio → Pages → Lab, each with the part of it
 * that can already be tried. Under them the small things that are only code.
 * Without the database the page still has the ideas it started with.
 */
export default async function LabPage() {
  const [pageRes, projectsRes] = await Promise.all([load(() => getPage("lab")), load(getProjects)]);
  const d = resolveProfileData("lab", pageRes.ok ? pageRes.value?.data : undefined);
  const works = projectsRes.ok ? projectsRes.value.map((project) => project.slug) : [];
  const ideas = labIdeas(d.ideas, projectsRes.ok ? works : undefined);

  // What there is, before anybody has scrolled: a page of large things hides
  // the ones further down.
  const contents = [
    {
      label: "To try",
      things: [
        ...ideas.flatMap((idea, at) => (idea.play ? [{ name: idea.title, href: `#idea-${at}` }] : [])),
        ...toys.map((toy) => ({ name: toy.title, href: `#toy-${toy.component}` })),
        { name: "Three small drawings", href: "#small-drawings" },
      ],
    },
    { label: "Still an idea", things: ideas.flatMap((idea, at) => (idea.play ? [] : [{ name: idea.title, href: `#idea-${at}` }])) },
  ];

  return (
    <div className="mx-auto max-w-wide px-5 pb-4 pt-5 sm:px-8 sm:pb-14 sm:pt-7 lg:px-12">
      <PageTop
        title="Lab"
        aside="what if"
        // A pen that goes all the way round the word, so it circles it and
        // doesn't cross it out.
        pen={<div aria-hidden className="absolute -inset-x-3.5 -bottom-2.5 -top-1.5 sm:-inset-x-5 sm:-bottom-4 sm:-top-2 [&_svg]:h-full [&_svg]:w-full"><HandDrawnReveal variant="circle" tone="cyan" fluid strokeWidth={3} /></div>}
      >
        <p>{d.intro}</p>
        <LabContents rows={contents} />
      </PageTop>

      <LabIdeas ideas={ideas} />

      <div className="flex flex-wrap items-center justify-between gap-x-10 border-t border-line py-2.5 sm:gap-y-3 sm:py-7">
        <p className="font-hand text-xl text-ink sm:text-2xl">Is one of these stuck in your head too?</p>
        <ArrowLink href="/connect">Tell me about it</ArrowLink>
      </div>

      <section aria-labelledby="small-heading" className="border-t border-line pt-5 sm:pt-12">
        <h2 id="small-heading" className="font-display text-2xl font-semibold tracking-tight">Small things to play with</h2>
        <div className="mt-3 grid gap-x-8 gap-y-6 sm:mt-7 sm:gap-y-12 lg:grid-cols-2">
          {toys.map((toy) => (
            <SectionReveal key={toy.component}>
              <section aria-labelledby={`toy-${toy.component}`} className="flex h-full flex-col">
                <h3 id={`toy-${toy.component}`} className="font-display text-xl font-semibold tracking-tight">{toy.title}</h3>
                <p className="mb-2.5 mt-0.5 max-w-md text-soft max-sm:text-sm sm:mb-5 sm:mt-1.5">{toy.note}</p>
                <div className="mt-auto"><CustomBlock component={toy.component} /></div>
              </section>
            </SectionReveal>
          ))}
        </div>
        <section aria-labelledby="small-drawings" className="mt-7 sm:mt-16">
          <h3 id="small-drawings" className="font-display text-xl font-semibold tracking-tight">Three small drawings</h3>
          <p className="mb-3 mt-0.5 max-w-md text-soft max-sm:text-sm sm:mb-8 sm:mt-1.5">From a logo, a film and an app I made. Press one and it draws itself again.</p>
          <SmallDrawings works={works} />
        </section>
      </section>
    </div>
  );
}
