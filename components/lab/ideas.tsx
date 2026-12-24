import { Pic } from "@/components/cld-image";
import { CustomBlock } from "@/components/lab/registry";
import { LoopClipFacade } from "@/components/loop-clip-facade";
import { ArrowLink } from "@/components/ui";
import { mediaSrc } from "@/lib/cloudinary";
import { isClip } from "@/lib/home-story";
import { LAB_PLAY, type LabIdea } from "@/lib/lab";

/**
 * His ideas, one after the other. One with a first version is that version,
 * as wide as the page, and its words come after you have touched it. One
 * without is only words, and says so.
 */
export function LabIdeas({ ideas }: { ideas: LabIdea[] }) {
  if (ideas.length === 0) return null;
  return (
    <div className="mt-8 sm:mt-10">
      {ideas.map((idea, at) => (idea.play ? <Tryable key={at} idea={idea} at={at} /> : <Written key={at} idea={idea} at={at} />))}
    </div>
  );
}

function Tryable({ idea, at }: { idea: LabIdea; at: number }) {
  const { place, how } = LAB_PLAY[idea.play!];
  return (
    <article aria-labelledby={`idea-${at}`} className="pb-14 sm:pb-20">
      <CustomBlock component={idea.play!} />
      <div className="mt-7 grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div>
          <Title idea={idea} at={at} state="first version" />
          <Words idea={idea} />
        </div>
        <div className="max-w-prose border-t border-line pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-1">
          <h3 className="font-display text-lg font-semibold tracking-tight">{place}</h3>
          <p className="mt-2 text-soft">{how}</p>
        </div>
      </div>
    </article>
  );
}

function Written({ idea, at }: { idea: LabIdea; at: number }) {
  return (
    <article aria-labelledby={`idea-${at}`} className="grid gap-x-16 border-t border-line py-10 sm:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
      <Title idea={idea} at={at} state="still an idea" />
      <div className="lg:pt-7">
        <Words idea={idea} />
        <Media idea={idea} />
      </div>
    </article>
  );
}

function Title({ idea, at, state }: { idea: LabIdea; at: number; state: string }) {
  return (
    <div>
      <p className="font-hand text-xl leading-none text-soft">{[idea.when, state].filter(Boolean).join(", ")}</p>
      <h2 id={`idea-${at}`} className="mt-2.5 text-balance font-display text-3xl font-semibold tracking-tight sm:text-4xl">{idea.title}</h2>
    </div>
  );
}

function Words({ idea }: { idea: LabIdea }) {
  return (
    <div className="mt-4 max-w-prose space-y-4 text-[1.0625rem] leading-relaxed text-soft lg:mt-0 lg:text-lg lg:leading-relaxed [h2+&]:lg:mt-5 [div+&]:lg:mt-5">
      {idea.text.map((paragraph, at) => <p key={at}>{paragraph}</p>)}
      {idea.link && <Way href={idea.link}>{idea.linkLabel}</Way>}
    </div>
  );
}

function Media({ idea: { media } }: { idea: LabIdea }) {
  // A picture that is still uploading from his phone has no address yet.
  if (!media || !(isClip(media.src) || mediaSrc(media.src))) return null;
  return (
    <div className="mt-6">
      {isClip(media.src) ? (
        <LoopClipFacade src={media.src} label={media.alt} />
      ) : (
        <Pic src={media.src} alt={media.alt} width={1440} height={810} sizes="(max-width: 1023px) 92vw, 680px" className="w-full rounded-md border border-line object-cover" />
      )}
    </div>
  );
}

function Way({ href, children }: { href: string; children: string }) {
  if (!/^https?:/.test(href)) return <ArrowLink href={href}>{children}</ArrowLink>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm font-medium text-pen underline underline-offset-4">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
