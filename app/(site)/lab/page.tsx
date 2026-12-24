import type { Metadata } from "next";
import { HandDrawnReveal } from "@/components/bits/hand-drawn-reveal";
import { LabIdeas } from "@/components/lab/ideas";
import { CustomBlock } from "@/components/lab/registry";
import { SectionReveal } from "@/components/motion";
import { NotebookPlay } from "@/components/notebook-play";
import { ArrowLink, Kicker, Marginalia } from "@/components/ui";
import { getPage, getProjects, load } from "@/lib/data";
import { labIdeas } from "@/lib/lab";
import { resolveProfileData } from "@/lib/profile";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Lab",
  description: "Hilman’s wild ideas, and the first versions of them you can try right on the page.",
};

const experiments = [
  {
    component: "ink-field",
    title: "Ink Field",
    note: "A flow field drawn like ink soaking into paper. A cursor or a finger stirs it.",
    marginalia: "no two runs look the same",
    controls: [
      "Mouse or trackpad: move the pointer across the field to stir it.",
      "Touch: drag a finger sideways across the canvas. Up and down still scrolls the page.",
      "Keyboard: nothing to operate. The field animates on its own, and holds still if you have reduced motion enabled.",
    ],
  },
  {
    component: "doodle-pad",
    title: "Doodle Pad",
    note: "A ruled page with this site’s three tools: ink pen, highlighter, red pen. Draw something.",
    marginalia: "stylus works too",
    controls: [
      "Mouse, touch or stylus: drag on the page to draw.",
      "Keyboard: Tab to the pen buttons and press Enter or Space to switch tool or clear. Drawing itself needs a pointer.",
    ],
  },
];

/**
 * His ideas come first, from Studio → Pages → Lab, each with the part of it
 * that can already be tried. Under them the small things that are only code.
 * Without the database the page still has the ideas it started with.
 */
export default async function LabPage() {
  const [pageRes, projectsRes] = await Promise.all([load(() => getPage("lab")), load(getProjects)]);
  const d = resolveProfileData("lab", pageRes.ok ? pageRes.value?.data : undefined);
  const ideas = labIdeas(d.ideas, projectsRes.ok ? projectsRes.value.map((project) => project.slug) : undefined);

  return (
    <div className="mx-auto max-w-wide px-5 pb-14 pt-9 sm:px-8 sm:pt-10 lg:px-12">
      <header className="grid gap-x-16 gap-y-4 lg:grid-cols-[auto_minmax(0,36rem)] lg:items-end lg:justify-between">
        <div>
          <Kicker>what if</Kicker>
          <div className="relative mt-3 inline-block">
            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Lab</h1>
            <div className="absolute -bottom-2 left-0">
              <HandDrawnReveal variant="circle" tone="cyan" width={120} strokeWidth={3} />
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
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {experiments.map((exp, i) => (
            <SectionReveal key={exp.component}>
              <section aria-labelledby={`exp-${i}`} className="flex h-full flex-col overflow-hidden rounded-md border border-line-strong bg-surface">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
                  <h3 id={`exp-${i}`} className="font-display text-lg font-semibold tracking-tight">{exp.title}</h3>
                  <Marginalia className="-rotate-1 text-base">{exp.marginalia}</Marginalia>
                </div>
                <div className="graphpaper flex-1 p-4 sm:p-5">
                  <p className="text-soft">{exp.note}</p>
                  <details className="group mt-1">
                    <summary className="cursor-pointer py-3 text-sm text-pen underline-offset-4 hover:underline">How to use it</summary>
                    <ul className="space-y-1.5 pb-3 text-sm text-soft">
                      {exp.controls.map((c) => (
                        <li key={c} className="flex gap-2">
                          <span aria-hidden className="text-pen">&rarr;</span>
                          <span>{c}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                  <CustomBlock component={exp.component} />
                </div>
              </section>
            </SectionReveal>
          ))}
        </div>
        {/* Three small drawings, one for each thing Hilman does. They lived on
            Home until Home became one scroll; this is where things to press are. */}
        <SectionReveal>
          <section aria-labelledby="exp-doodles" className="mt-12 grid gap-8 lg:grid-cols-2 lg:items-center lg:gap-16">
            <div>
              <h3 id="exp-doodles" className="font-display text-xl font-semibold tracking-tight sm:text-2xl">Three small drawings</h3>
              <p className="mt-3 max-w-md text-soft">One for each thing I do. Press a word and it draws itself.</p>
            </div>
            <NotebookPlay />
          </section>
        </SectionReveal>
      </section>
    </div>
  );
}
