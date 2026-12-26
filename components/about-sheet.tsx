import Link from "next/link";
import type { ReactNode } from "react";
import { HandDrawnReveal } from "@/components/bits/hand-drawn-reveal";
import { Pic } from "@/components/cld-image";
import { Button } from "@/components/ui";
import type { AboutPrize, AboutRole, AboutTools } from "@/lib/about-roles";
import { mediaSrc } from "@/lib/cloudinary";
import { cn } from "@/lib/utils";
import { PROFILE_DEFAULTS } from "@/lib/profile";
import { fieldAddress, fieldNamed } from "@/lib/works-fields";

/**
 * About's first screen, in the style of Hilman's old About Me page and filled
 * with the notebook's own About, each thing said once. It is the top of the
 * sheet of linen paper that app/(site)/about/page.tsx lays on the page; the
 * rest of About is written further down the same sheet.
 *
 * On the left, a card clipped over the sheet's top-left corner: the photo
 * (cut out, on a yellow block), the greeting with "Hilman." signed in red, the
 * introduction, what he gravitates towards, and the way on. Under it, his
 * story, ending on his note in red, what he won and where his curiosity goes.
 * On the right, his work experience; a role can say what he did there and
 * lead to it. Under it, what he works with.
 *
 * The clip, the marker and the red pen are the old page's. Its other habits
 * (a story in handwriting, boxes, stars, headings in a letter of their own)
 * went when people who tried the site skipped the story and called the page
 * busy: handwriting is for a few words, and headings are set like everywhere
 * else in the notebook.
 *
 * A server component, like the page: it ships no JavaScript. The pen under
 * the signature draws as the page opens; the two highlighted headings are
 * HandDrawnReveal's marker, which waits for the screen through InView.
 */

/** The card and the sheet, from the About page's resolved content. */
export function AboutSheet({
  photo,
  caption,
  fullName,
  lede,
  cv,
  interests,
  story,
  note,
  prizes = [],
  focus,
  roles,
  tools = [],
}: {
  /** A cut-out stands on the yellow block; a plain portrait fills it. */
  photo: { src: string; alt: string; cutout: boolean } | null;
  caption?: string;
  /** The name on his documents, for whoever holds one of them. */
  fullName?: string;
  lede?: string;
  /** Where his CV is. Whoever has a form to fill in looks for it first. */
  cv?: string;
  interests: string[];
  story: string[];
  note?: string;
  prizes?: AboutPrize[];
  focus: string[];
  roles: AboutRole[];
  /** What he works with, one line per field. How well, the works say. */
  tools?: AboutTools[];
}) {
  const intro = lede ? afterGreeting(lede) : "";

  return (
    <section aria-labelledby="about-hello" className="grid text-cream-ink lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
      <div className="min-w-0">
        {/* The card, clipped on over the sheet's top-left corner. */}
        <div className="relative z-10 -mt-8 sm:-mx-4 sm:-mt-10 lg:-ml-5 lg:mr-0 xl:-ml-8">
          <div className={cn("relative rotate-[-0.6deg] bg-cream p-3 shadow-lift sm:-rotate-1 sm:p-5", "grid gap-x-3.5 gap-y-2.5 sm:grid-rows-[auto_1fr] sm:gap-x-6 sm:gap-y-0", photo && "grid-cols-[6.75rem_minmax(0,1fr)] sm:grid-cols-[minmax(0,0.72fr)_minmax(0,1fr)]")}>
            <Paperclip className="absolute -top-6 left-6 z-20 h-14 w-auto -rotate-3 sm:-top-11 sm:left-16 sm:h-24" />
            {photo && (
              <figure className="min-w-0 sm:row-span-2">
                <div className="relative aspect-[4/5] overflow-hidden bg-hl">
                  <Pic
                    src={photo.src}
                    alt={photo.alt}
                    width={592}
                    height={740}
                    sizes="(max-width: 639px) 108px, (max-width: 1023px) 40vw, 272px"
                    // On the first screen at every width, and the largest
                    // thing on it: the page's LCP.
                    loading="eager"
                    fetchPriority="high"
                    className={`absolute inset-0 h-full w-full ${photo.cutout ? "object-contain object-bottom" : "object-cover"}`}
                  />
                </div>
                {caption && <figcaption className="mt-2 text-center font-hand text-lg leading-snug text-cream-soft">{caption}</figcaption>}
              </figure>
            )}
            {/* Sized by its own column (cqi), so the greeting keeps to one
                line on a card that is narrower at some widths than a
                phone's. */}
            <div className="min-w-0 [container-type:inline-size] sm:pt-5">
              <h2 id="about-hello" className="whitespace-nowrap font-display text-[clamp(1.375rem,14cqi,2rem)] font-bold leading-[0.95] tracking-[-0.035em] sm:text-[clamp(2rem,14cqi,3rem)]">
                Hi, I&apos;m{" "}
                <span className="relative inline-block -rotate-3 translate-y-[0.08em] font-hand text-[1.02em] font-bold tracking-normal text-cream-red">
                  Hilman.
                  <span aria-hidden className="absolute -bottom-[0.1em] left-0 right-[4%] overflow-hidden">
                    <HandDrawnReveal variant="underline2" tone="hl" fluid strokeWidth={3} delay={450} />
                  </span>
                </span>
              </h2>
              {fullName && <p className="mt-2 text-[0.8125rem] font-semibold sm:mt-5 sm:text-[0.9375rem]">{fullName}</p>}
              {intro && <p className={`${fullName ? "mt-0.5 sm:mt-1.5" : "mt-2 sm:mt-6"} max-w-md text-pretty text-[0.8125rem] leading-[1.45] text-cream-soft sm:text-base sm:leading-relaxed`}>{intro}</p>}
            </div>
            <div className={cn("min-w-0", photo && "col-span-2 sm:col-span-1 sm:col-start-2")}>
              {interests.length > 0 && (
                <ul aria-label="A few things I gravitate towards" className="flex flex-wrap font-hand text-xl font-semibold leading-snug sm:mt-3">
                  {interests.map((interest, index) => (
                    <li key={index} className="after:px-1.5 after:text-cream-red after:content-['/'] last:after:hidden sm:after:px-2">{interest}</li>
                  ))}
                </ul>
              )}
              <div className="mt-2.5 flex flex-wrap gap-2.5 sm:mt-5 sm:gap-3">
                <Button href="/connect">Let&apos;s make something</Button>
                {cv && <Button href={cv} variant="paper">Read my CV</Button>}
                <Button href="/works" variant="paper">See my work</Button>
              </div>
            </div>
          </div>
        </div>

        {(story.length > 0 || note) && (
          <div className="px-4 pb-1 pt-4 sm:px-10 sm:pb-4 sm:pt-9 lg:pb-6 lg:pl-12 lg:pr-4">
            {story.length > 0 && (
              <div className="max-w-[34rem] space-y-2.5 font-display text-base leading-[1.6] text-pretty sm:space-y-4 sm:text-[1.0625rem] sm:leading-[1.7]">
                {story.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
              </div>
            )}
            {note && (
              <p className={`${story.length ? "mt-3 sm:mt-6" : ""} max-w-[36rem] font-hand text-[1.3125rem] font-semibold leading-snug text-cream-red sm:text-2xl`}>{note}</p>
            )}
          </div>
        )}

        {prizes.length > 0 && (
          <div className="px-4 pb-1 pt-5 sm:px-10 sm:pb-4 sm:pt-8 lg:pb-6 lg:pl-12 lg:pr-4">
            <Marked id="about-awards">Awards</Marked>
            <ul aria-labelledby="about-awards" className="mt-3 max-w-[36rem] space-y-2 sm:mt-6 sm:space-y-5">
              {prizes.map((prize, index) => (
                <li key={index} className="flex gap-3 sm:gap-5">
                  <span className="w-10 shrink-0 -rotate-6 font-hand text-[2rem] font-bold leading-[0.8] text-cream-red sm:w-14 sm:text-[2.75rem] sm:leading-[0.8]">{prize.rank}</span>
                  <div className="min-w-0">
                    <p className="text-base font-bold leading-[1.35] tracking-tight sm:text-[1.0625rem]">{prize.text}</p>
                    {prize.place && <p className="mt-0.5 text-[0.95rem] leading-snug text-cream-soft max-sm:text-sm max-sm:leading-snug">{prize.place}</p>}
                    {prize.link && <RoleLink href={prize.link}>{prize.link_label?.trim() || "See more"}</RoleLink>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {(roles.length > 0 || tools.length > 0) && (
        <div className="min-w-0 px-4 pb-1 pt-5 sm:px-10 sm:pb-4 sm:pt-10 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pb-6 lg:pl-6 lg:pr-12 lg:pt-12">
          {roles.length > 0 && (
            <>
              <Marked id="about-experience">Work experience</Marked>
              <ol aria-labelledby="about-experience" className="relative mt-3.5 space-y-3.5 pl-7 before:absolute before:bottom-3 before:left-[7px] before:top-3 sm:mt-7 sm:space-y-6 sm:pl-8 before:border-l-2 before:border-dashed before:border-cream-soft before:opacity-40">
                {roles.map((role, index) => (
                  <li key={index}>
                    {role.year && <p className="text-sm italic text-cream-soft">{role.year}</p>}
                    <p className="relative mt-0.5 text-base font-bold leading-[1.35] tracking-tight sm:text-[1.0625rem]">
                      <span aria-hidden className="absolute -left-7 top-[0.675em] h-4 w-4 sm:-left-8 -translate-y-1/2 rounded-full border-[3px] border-cream-soft bg-cream" />
                      {role.text}
                    </p>
                    {role.place && <p className="mt-0.5 text-[0.95rem] text-cream-soft">{role.place}</p>}
                    {things(role.did).length > 0 && (
                      <ul className="mt-1.5 max-w-[34rem] list-disc space-y-1 pl-4 text-sm leading-snug marker:text-cream-red sm:mt-2 sm:text-base sm:leading-snug">
                        {things(role.did).map((thing, at) => <li key={at}>{thing}</li>)}
                      </ul>
                    )}
                    {role.link && <RoleLink href={role.link}>{role.link_label?.trim() || "See more"}</RoleLink>}
                  </li>
                ))}
              </ol>
            </>
          )}
          {tools.length > 0 && (
            <div className={roles.length ? "pt-6 sm:pt-10" : undefined}>
              <Marked id="about-tools">What I work with</Marked>
              <dl aria-labelledby="about-tools" className="mt-3 max-w-[34rem] space-y-1.5 text-sm leading-snug sm:mt-6 sm:space-y-3 sm:text-base sm:leading-snug">
                {tools.map((row, index) => (
                  <div key={index} className="flex gap-4">
                    {row.field && <dt className="w-[4.25rem] shrink-0 font-bold">{row.field}</dt>}
                    <dd className="min-w-0 text-pretty">{row.names}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      )}

      {/* After the roles where there is one column; beside them, under what he
          won, where there are two. */}
      {focus.length > 0 && (
        <div className="min-w-0 px-4 pb-1 pt-6 sm:px-10 sm:pb-4 sm:pt-8 lg:col-start-1 lg:row-start-2 lg:pb-6 lg:pl-12 lg:pr-4">
          <Marked id="focus-heading">Where my curiosity goes</Marked>
          <ul aria-labelledby="focus-heading" className="mt-1.5 sm:mt-4">
            {focus.map((item, index) => {
              const field = fieldNamed(item);
              return (
                <li key={index} className="leading-snug">
                  {field ? (
                    <Link href={fieldAddress(field)} className="group inline-block py-2.5 underline decoration-cream-red decoration-2 underline-offset-4">
                      {item}{" "}
                      <span aria-hidden className="ml-1 inline-block text-cream-red transition-transform duration-fast group-hover:translate-x-1 motion-reduce:transition-none">→</span>
                    </Link>
                  ) : (
                    <span className="inline-block py-2.5">{item}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

/** What he did there, one thing per line of the form's box. */
const things = (did?: string) => (did ?? "").split("\n").map((line) => line.trim()).filter(Boolean);

function RoleLink({ href, children }: { href: string; children: ReactNode }) {
  const look = "inline-flex min-h-11 items-center font-medium underline decoration-cream-red decoration-2 underline-offset-4";
  return /^https?:/.test(href)
    ? <a href={href} target="_blank" rel="noopener noreferrer" className={look}>{children}</a>
    : <Link href={href} className={look}>{children}</Link>;
}

/**
 * The introduction as it reads under "Hi, I'm Hilman.": an opening "I'm
 * Hilman." has just been said by the greeting, so it is not said again. (The
 * About copy saved before the card existed opens that way.) Anything else is
 * shown as written, and an introduction that was only the name is not shown.
 */
export function afterGreeting(text: string): string {
  const rest = text.replace(/^\s*I['’]m Hilman(?:[.!,]|\s+[—–-])\s*/i, "");
  if (rest === text) return text.trim();
  return rest.charAt(0).toUpperCase() + rest.slice(1).trimEnd();
}

/**
 * A heading with the marker pressed flat behind it, as on the old page. The
 * marker is one stroke under the heading's last line, so the heading keeps to
 * one line: where its column is narrow (a phone, a small laptop) its size
 * follows the screen.
 */
function Marked({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h3 id={id} className="relative isolate inline-block scroll-mt-28 px-1 font-display text-[clamp(1.2rem,5.4vw,1.5rem)] font-semibold leading-tight tracking-[-0.02em] sm:text-[1.75rem] lg:text-[clamp(1.5rem,2.2vw,1.75rem)]">
      <span aria-hidden className="absolute -inset-x-2 bottom-[0.06em] -z-10">
        <HandDrawnReveal variant="marker" tone="hl" trigger="view" delay={120} />
      </span>
      {children}
    </h3>
  );
}

/* ── the clip ─────────────────────────────────────────────── */

/** A paperclip: one steel wire bent three times, with light along its top. */
function Paperclip({ className }: { className?: string }) {
  const wire = "M9 24V62a3.5 3.5 0 0 0 7 0V10a6.5 6.5 0 0 0-13 0v56a9 9 0 0 0 18 0V26";
  return (
    <svg viewBox="0 0 24 80" fill="none" aria-hidden className={className}>
      <path d={wire} stroke="#8a9098" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      <path d={wire} stroke="#eef1f4" strokeWidth={0.8} strokeLinecap="round" strokeLinejoin="round" transform="translate(-0.4 -0.3)" />
    </svg>
  );
}

/**
 * The portrait this site starts with, on the site's own address. The one on
 * Cloudinary is the same picture, but it is the largest thing on Home's first
 * screen, and there it has to wait for a second connection (largest paint on
 * Lighthouse's slow phone: 3.1 s from Cloudinary, 1.2 s from here). A portrait
 * chosen in Studio still comes from where Studio put it.
 */
const SHIPPED_PORTRAIT = "/story/hilman.webp";

/** The photo on the About card and Home's first screen, or null when there is none. */
export function aboutPhoto(d: Record<string, any>): { src: string; alt: string; cutout: boolean } | null {
  const alt = typeof d.portrait_alt === "string" && d.portrait_alt.trim() ? d.portrait_alt : "Hilman";
  if (d.portrait_cutout === PROFILE_DEFAULTS.about.portrait_cutout) return { src: SHIPPED_PORTRAIT, alt, cutout: true };
  if (mediaSrc(d.portrait_cutout)) return { src: d.portrait_cutout, alt, cutout: true };
  if (mediaSrc(d.portrait)) return { src: d.portrait, alt, cutout: false };
  return null;
}
