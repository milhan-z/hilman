import type { Metadata } from "next";
import { HandDrawnReveal } from "@/components/bits/hand-drawn-reveal";
import { LabIdeas } from "@/components/lab/ideas";
import { CustomBlock } from "@/components/lab/registry";
import { SmallDrawings } from "@/components/lab/small-drawings";
import { SectionReveal } from "@/components/motion";
import { ArrowLink, Kicker } from "@/components/ui";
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

  return (
    <div className="mx-auto max-w-wide px-5 pb-14 pt-9 sm:px-8 sm:pt-10 lg:px-12">
      <header className="grid gap-x-16 gap-y-4 lg:grid-cols-[auto_minmax(0,36rem)] lg:items-end lg:justify-between">
        <div>
          <Kicker>what if</Kicker>
          <div className="relative ml-4 mt-3 inline-block">
            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Lab</h1>
            {/* A pen that goes all the way round the word, so it circles it and
                doesn't cross it out. */}
            <div aria-hidden className="absolute -inset-x-5 -bottom-4 -top-2 [&_svg]:h-full [&_svg]:w-full">
              <HandDrawnReveal variant="circle" tone="cyan" fluid strokeWidth={3} />
            </div>
          </div>
        </div>
        <p className="text-lg text-pretty leading-relaxed text-soft">{d.intro}</p>
      </header>

      <LabIdeas ideas={ideas} />

      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-3 border-t border-line py-8">
        <p className="font-hand text-2xl text-ink">Is one of these stuck in your head too?</p>
        <ArrowLink href="/connect">Tell me about it</ArrowLink>
      </div>

      <section aria-labelledby="small-heading" className="border-t border-line pt-10 sm:pt-14">
        <h2 id="small-heading" className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">Small things to play with</h2>
        <div className="mt-8 grid gap-x-8 gap-y-12 lg:grid-cols-2">
          {toys.map((toy) => (
            <SectionReveal key={toy.component}>
              <section aria-labelledby={`toy-${toy.component}`} className="flex h-full flex-col">
                <h3 id={`toy-${toy.component}`} className="font-display text-xl font-semibold tracking-tight sm:text-2xl">{toy.title}</h3>
                <p className="mb-5 mt-1.5 max-w-md text-soft">{toy.note}</p>
                <div className="mt-auto"><CustomBlock component={toy.component} /></div>
              </section>
            </SectionReveal>
          ))}
        </div>
        <section aria-labelledby="small-drawings" className="mt-16 sm:mt-20">
          <h3 id="small-drawings" className="font-display text-xl font-semibold tracking-tight sm:text-2xl">Three small drawings</h3>
          <p className="mb-8 mt-1.5 max-w-md text-soft">From a logo, a film and an app I made. Press one and it draws itself again.</p>
          <SmallDrawings works={works} />
        </section>
      </section>
    </div>
  );
}
