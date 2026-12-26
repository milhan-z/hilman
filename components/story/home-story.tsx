import Link from "next/link";
import { Fragment, type CSSProperties } from "react";
import { HandDrawnReveal } from "@/components/bits/hand-drawn-reveal";
import { Pic } from "@/components/cld-image";
import { Button } from "@/components/ui";
import { mediaSrc } from "@/lib/cloudinary";
import { resolveLoopClipSrc } from "@/lib/loop-clip";
import { isClip, parseInk, sentenceLines, storyPrints, WALL_ROOM, type HomeFact, type StoryPage, type StoryPhoto } from "@/lib/home-story";
import { fieldAddress, fieldNamed } from "@/lib/works-fields";
import { StoryFilm, type StoryClip } from "./story-film";
import { StoryGuard } from "./story-guard";

type Vars = CSSProperties & Record<`--${string}`, string | number>;

export interface StoryPortrait {
  src: string;
  alt: string;
  /** A photograph with its background removed stands on the yellow; any other fills it. */
  cutout: boolean;
}

/** One line of "Also in here", on the Journal's sheet. */
export interface StoryNote {
  href: string;
  title: string;
  day: string;
  iso?: string;
}

/**
 * Home, as one scroll.
 *
 * The first screen answers what a stranger asks first: who this is, what he
 * does, what he is free for, and where the work is. Each thing in that
 * sentence leads to the works of its kind, and a picture of three of them
 * lies around his portrait. Scrolling then turns the yellow behind him into a
 * page of its own while he steps out of it: one sentence, and the few facts
 * somebody in a hurry came for. The sheets from Studio are laid on top of
 * that, one at a time. Every sheet says one thing about Hilman
 * and has one way further in.
 *
 * Server-rendered and finished: with no JavaScript, no scroll timelines or
 * less motion this is an ordinary page, in the same order. What moves, and
 * why, is in story.css.
 */
export function HomeStory({
  headline,
  intro,
  now,
  portrait,
  statement,
  statementNote,
  facts = [],
  pages,
  contents = [],
  notes = [],
}: {
  headline?: string;
  intro?: string;
  /** What he is free for: Connect's own sentence, so it is changed in one place. */
  now?: string;
  portrait?: StoryPortrait | null;
  statement?: string;
  statementNote?: string;
  facts?: HomeFact[];
  pages: StoryPage[];
  /** The notebook's parts, for a screen whose menu is behind a button. */
  contents?: { href: string; label: string; count?: number }[];
  /** The entries after the newest one, for the Journal's sheet. */
  notes?: StoryNote[];
}) {
  const lines = pages.map((_, index) => `--story-${index}`);
  const prints = storyPrints(pages).filter((print) => mediaSrc(print.src));
  let inked = 0;

  return (
    <div className="story" data-story="stacked">
      <StoryGuard />
      <section className="story-open" aria-labelledby="hello-heading">
        <div className="story-stage" data-facts={(statement && facts.length > 0) || undefined}>
          <div className="story-hello">
            <h1 id="hello-heading" className="font-display font-semibold">
              Hello, I’m{" "}
              <br className="story-break" />
              {/* The highlighter swept under the name once, as it always was here. */}
              <span className="relative inline-block">
                Hilman<span className="text-pen">.</span>
                <span aria-hidden className="absolute -bottom-[0.09em] left-0 right-[8%]">
                  <HandDrawnReveal variant="brush" tone="hl" delay={350} duration={700} />
                </span>
              </span>
            </h1>
            {headline && <p className="story-lead whitespace-pre-line"><Lead text={headline} /></p>}
            {intro && <p className="story-intro whitespace-pre-line">{intro}</p>}
            {now && <p className="story-now whitespace-pre-line">{now}</p>}
            <div className="story-actions">
              <Button arrow href="/works">See my work</Button>
              <Button href="/connect" variant="ghost">Say hello</Button>
            </div>
            {contents.length > 0 && (
              <nav aria-label="What is in here" className="story-contents">
                {contents.map((part) => (
                  <Link key={part.href} href={part.href}>{part.label}{part.count ? <span className="tnum"> {part.count}</span> : null}</Link>
                ))}
              </nav>
            )}
            {pages.length > 0 && (
              <a href={`#${pages[0].id}`} className="story-cue font-hand text-soft">
                or scroll, I’ll show you around
                <svg aria-hidden width="14" height="22" viewBox="0 0 14 22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 2C5.6 7 8.4 12 7 19M2 14.5C4 16 5.8 17.6 7 19.6C8.2 17.4 10 15.6 12 14.4" />
                </svg>
              </a>
            )}
          </div>

          <div className="story-figure" data-photo={portrait ? (portrait.cutout ? "cutout" : "framed") : "none"}>
            <span aria-hidden className="story-yellow" />
            {prints.length > 0 && (
              <ul className="story-desk" aria-label="Some of what I make">
                {prints.map((print, index) => (
                  <li key={print.href} className="story-spot" data-spot={index}>
                    {print.under?.map((photo) => (
                      <span key={photo.src} className="story-under"><Pic src={photo.src} alt="" width={240} height={180} sizes="(max-width: 1023px) 32vw, 240px" loading="eager" className="story-under-photo" /></span>
                    ))}
                    <a href={print.href} className="story-pinned">
                      <Pic src={print.src} alt="" width={480} height={300} sizes="(max-width: 1023px) 32vw, 240px" loading="eager" className="story-pinned-photo" />
                      <span className="font-hand">{print.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {portrait ? (
              <Pic
                src={portrait.src}
                alt={portrait.alt}
                width={900}
                height={1125}
                sizes="(max-width: 1023px) 80vw, 560px"
                loading="eager"
                fetchPriority="high"
                className="story-portrait"
              />
            ) : (
              <span aria-hidden className="story-signature font-hand">hilman.</span>
            )}
          </div>

          {statement && (
            <div className="story-statement">
              <div className="story-said">
                <div>
                  <p className="story-sentence font-display font-semibold">
                    {sentenceLines(statement).map((line, at) => (
                      <Fragment key={at}>
                        {at > 0 && " "}
                        <span className="story-line">
                          {parseInk(line).map((part, index) =>
                            part.ink ? (
                              <span key={index} className="whitespace-nowrap">
                                <span className="story-inked">
                                  {part.text}
                                  <span aria-hidden className="story-pen" style={{ "--pen": inked++ } as Vars}>
                                    <HandDrawnReveal variant="underline2" tone="red" trigger="view" fluid strokeWidth={4} />
                                  </span>
                                </span>
                                {part.tail}
                              </span>
                            ) : (
                              <span key={index}>{part.text}</span>
                            )
                          )}
                        </span>
                      </Fragment>
                    ))}
                  </p>
                  {statementNote && <p className="story-aside">{statementNote}</p>}
                </div>
                {facts.length > 0 && (
                  <section className="story-facts" aria-labelledby="facts-heading">
                    <h2 id="facts-heading" className="font-hand">So far</h2>
                    <ul>
                      {facts.map((fact, index) => (
                        <li key={index}><Fact fact={fact} /></li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {pages.length > 0 && (
        <div className="story-pages" style={{ "--story-lines": lines.join(", "), "--n": pages.length } as Vars}>
          {pages.map((page, index) => (
            <StorySheet key={page.id} page={page} index={index} line={lines[index]} next={lines[index + 1]} notes={page.look === "note" ? notes : []} after={pages[index - 1]?.look} />
          ))}
        </div>
      )}
    </div>
  );
}

/** The sentence on the first screen, with a way into each kind of work it names. */
function Lead({ text }: { text: string }) {
  return parseInk(text).map((part, index) => {
    if (!part.ink) return <span key={index}>{part.text}</span>;
    const field = fieldNamed(part.text);
    return (
      <span key={index}>
        {field ? <Link href={fieldAddress(field)} className="story-field">{part.text}</Link> : <span className="story-field">{part.text}</span>}
        {part.tail}
      </span>
    );
  });
}

/** One line of "So far". All of it is the link, and a line without one is only words. */
function Fact({ fact }: { fact: HomeFact }) {
  const words = (
    <>
      <span className="story-mark font-hand">{fact.mark}</span>
      <span className="story-fact">
        <span>{fact.text}</span>
        {fact.detail && <span className="story-detail"><span className="sr-only">, </span>{fact.detail}</span>}
      </span>
    </>
  );
  if (!fact.link) return <span className="story-factline">{words}</span>;
  return /^https?:/.test(fact.link)
    ? <a href={fact.link} target="_blank" rel="noopener noreferrer" className="story-factline">{words}<span className="sr-only"> (opens in a new tab)</span></a>
    : <Link href={fact.link} className="story-factline">{words}</Link>;
}

function StorySheet({ page, index, line, next, notes, after }: { page: StoryPage; index: number; line: string; next?: string; notes: StoryNote[]; /** What lies on the sheet before this one: some take longer to look at. */ after?: StoryPage["look"] }) {
  const heading = `${page.id}-title`;
  const vars = { "--story-line": line, "--i": index, ...(next && { "--story-next": next }) } as Vars;
  const external = /^https?:/.test(page.link);
  return (
    <>
      {index > 0 && <div aria-hidden className="story-hold" data-after={after} />}
      {/* Where /#design lands. The sheet itself is sticky, so once it has
          been covered the browser would think it is already on screen. */}
      <div id={page.id} className="story-target" data-story-target="" data-look={page.look}>
        <i aria-hidden className="story-ruler" style={{ "--story-line": line } as Vars} />
      </div>
      <section className="story-page" data-look={page.look} data-story-page={page.id} aria-labelledby={heading} style={vars}>
        <div className="story-strip">
          <a href={`#${page.id}`} className="story-tab">{page.tab}</a>
        </div>
        <div className="story-sheet">
          <div className="story-copy">
            <h2 id={heading} className="font-display font-semibold">{page.title}</h2>
            {page.text && <p className="story-text">{page.text}</p>}
            {page.result && page.look !== "stamps" && <p className="story-result">{page.result}</p>}
            {page.link && (
              <p>
                <a href={page.link} className="story-link" {...(external && { target: "_blank", rel: "noopener noreferrer" })}>
                  {page.linkLabel}
                  <span aria-hidden>{external ? "↗" : "→"}</span>
                  {external && <span className="sr-only"> (opens in a new tab)</span>}
                </a>
              </p>
            )}
          </div>
          <StoryObject page={page} />
          {notes.length > 0 && (
            <div className="story-notes font-hand">
              <h3>Also in here</h3>
              <ol>
                {notes.map((note) => (
                  <li key={note.href}><Link href={note.href}><time dateTime={note.iso}>{note.day}</time><span>{note.title}</span></Link></li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

/** Only pictures that can really be shown; one still uploading has no address yet. */
const deliverable = (photos: StoryPhoto[]) =>
  photos.filter((photo) => (isClip(photo.src) ? /^(https:\/\/|\/)/.test(resolveLoopClipSrc(photo.src)) : mediaSrc(photo.src)));

/** The picture side of a sheet. A sheet without pictures is a sheet of words. */
function StoryObject({ page }: { page: StoryPage }) {
  const photos = deliverable(page.photos);
  if (page.look === "note" || photos.length === 0) return null;

  if (page.look === "film") {
    // The first clip and the first still are the film; a second pair is the
    // same film cut for a phone.
    const clips = photos.filter((photo) => isClip(photo.src));
    const stills = photos.filter((photo) => !isClip(photo.src));
    const cut = (index: number, width: number): StoryClip | undefined =>
      clips[index] && { src: resolveLoopClipSrc(clips[index].src), poster: stills[index] ? mediaSrc(stills[index].src, { width }) ?? undefined : undefined };
    const wide = cut(0, 1200);
    return (
      <div className="story-object story-film">
        {wide ? (
          <StoryFilm wide={wide} tall={cut(1, 720)} label={clips[0].alt} />
        ) : (
          <div className="story-screenframe">
            <Pic src={stills[0].src} alt={stills[0].alt} width={1200} height={675} sizes="(max-width: 1023px) 92vw, 700px" />
          </div>
        )}
      </div>
    );
  }

  const pictures = photos.filter((photo) => !isClip(photo.src));
  if (pictures.length === 0) return null;

  if (page.look === "wall") {
    return (
      <div className="story-object story-wall">
        <div className="story-tiles">
        {pictures.slice(0, WALL_ROOM).map((photo, index) => {
          const picture = <Pic src={photo.src} alt={photo.alt} width={960} height={600} sizes={index === 0 ? "(max-width: 1023px) 92vw, 560px" : "(max-width: 1023px) 46vw, 280px"} />;
          return photo.href
            ? (
              <Link key={photo.src} href={photo.href} className="story-tile">
                {picture}
                {photo.name && <span className="story-tile-name font-hand">{photo.name}</span>}
              </Link>
            )
            : <span key={photo.src} className="story-tile">{picture}</span>;
        })}
        </div>
      </div>
    );
  }

  if (page.look === "fan") {
    return (
      <div className="story-object story-fan">
        {pictures.slice(0, 3).map((photo) => (
          <Pic key={photo.src} src={photo.src} alt={photo.alt} width={560} height={1149} sizes="(max-width: 1023px) 46vw, 304px" />
        ))}
      </div>
    );
  }

  if (page.look === "stamps") {
    return (
      <figure className="story-object story-stamps">
        {pictures.slice(0, 3).map((photo, index) => (
          <span key={photo.src} className="story-stamp" style={{ "--s": index } as Vars}>
            <Pic src={photo.src} alt={photo.alt} width={360} height={360} sizes="(max-width: 1023px) 44vw, 304px" />
          </span>
        ))}
        {page.result && <figcaption className="font-hand">{page.result}</figcaption>}
      </figure>
    );
  }

  const [screen, print] = pictures;
  return (
    <div className="story-object story-screen">
      <Pic src={screen.src} alt={screen.alt} width={1600} height={1000} sizes="(max-width: 1023px) 608px, 860px" className="story-shot" />
      {print && <Pic src={print.src} alt={print.alt} width={720} height={471} sizes="(max-width: 1023px) 62vw, 352px" className="story-print" />}
    </div>
  );
}
