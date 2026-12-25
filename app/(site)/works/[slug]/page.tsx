import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlockRenderer } from "@/components/blocks/renderer";
import { Pic } from "@/components/cld-image";
import { PrevNext } from "@/components/prev-next";
import { EditorialReveal } from "@/components/bits/editorial-reveal";
import { WorkTransition, workHeaderStyle, workPhotoName } from "@/components/bits/work-transition";
import { ReaderCount } from "@/components/reader-count";
import { ArrowLink, Button, EntryMeta, Tag } from "@/components/ui";
import { getProjectBySlug, getProjects, load } from "@/lib/data";
import { ContentUnavailablePage } from "@/components/content-unavailable";
import { sayOnce } from "@/lib/say-once";
import { shareImage } from "@/lib/share";
import { DEFAULT_SHARE_IMAGE, SITE_NAME } from "@/lib/site";
import { STREAMS } from "@/lib/types";
import { cn } from "@/lib/utils";
import { inShelfOrder } from "@/lib/works-fields";

export const revalidate = 60;

/**
 * Every published project is rendered ahead of time and kept like the other
 * public pages (ISR). Without this the route was dynamic: each visit to each
 * project ran its database reads again, on demand, before a byte was sent.
 *
 * A project published later is still rendered on its first visit —
 * `dynamicParams` defaults to true — and cached from then on, and every Studio
 * save revalidates "/works/[slug]". A failed read here lists nothing instead of
 * failing the deploy; the pages are then simply rendered on first visit.
 */
export async function generateStaticParams() {
  const res = await load(() => getProjects());
  return res.ok ? res.value.map((project) => ({ slug: project.slug })) : [];
}

export async function generateMetadata(
  props: {
    params: Promise<{ slug: string }>;
  }
): Promise<Metadata> {
  const params = await props.params;
  const res = await load(() => getProjectBySlug(params.slug));
  const project = res.ok ? res.value : null;
  if (!project) return { title: "Page not found" };
  const description = project.excerpt ?? project.subtitle ?? undefined;
  const path = `/works/${project.slug}`;
  return {
    title: project.title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      url: path,
      title: project.title,
      description,
      images: [shareImage(project.thumbnail_public_id ?? project.cover_public_id, project.title) ?? DEFAULT_SHARE_IMAGE],
    },
  };
}

export default async function ProjectPage(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;
  // A failed read is not a missing page. 404ing on an outage would tell the
  // visitor (and every crawler) that this work does not exist.
  const projectRes = await load(() => getProjectBySlug(params.slug));
  if (!projectRes.ok) {
    return <ContentUnavailablePage what="this project" detail={projectRes.error} />;
  }
  const project = projectRes.value;
  if (!project) notFound();

  const meta = project.meta ?? {};
  const award = meta.award?.trim();
  const chapters = (project.blocks ?? []).filter((block) => block.type === "heading" && block.data?.text).sort((a, b) => a.position - b.position);

  const chaptered = chapters.length > 1;

  const allRes = await load(() => getProjects());
  const all = allRes.ok ? inShelfOrder(allRes.value) : [];
  const idx = all.findIndex((p) => p.slug === project.slug);
  const prevP = idx > 0 ? all[idx - 1] : null;
  const nextP = idx >= 0 && idx < all.length - 1 ? all[idx + 1] : null;
  const toItem = (p: typeof prevP) =>
    p ? { href: `/works/${p.slug}`, title: p.title, kicker: STREAMS[p.stream].name, image: p.thumbnail_public_id } : null;

  // The card on Works says the subtitle; here it opens the page, and the
  // excerpt and the brief add only what has not been said.
  const lead = project.subtitle || project.excerpt || "";
  const more = project.subtitle ? sayOnce(project.excerpt, project.subtitle) : "";
  const links = (meta.links ?? []).filter((link) => link.label?.trim() && link.url?.trim());
  const facts = [
    { label: "My part", value: meta.role },
    { label: "Tools", value: meta.tools?.join(", ") },
    { label: "For", value: sayOnce(meta.client, lead, more) },
  ].filter((fact) => fact.value);

  return (
    <article className="pb-20">
      <div className="mx-auto max-w-wide px-5 sm:px-8 lg:px-12">
        {/* What it is and what it looks like, in one look: side by side from a
            laptop up, one under the other on a phone. The photograph that
            travels from the card may land behind the words, so they are named
            (workHeaderStyle). */}
        <div className={cn("pt-9 sm:pt-12", project.cover_public_id && "grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:items-center xl:gap-x-16")}>
          <header className="relative z-10" style={workHeaderStyle}>
            {/* The title is there from the first paint; what surrounds it
                arrives. The title itself never moves: it is the page's largest
                text, and often what the first paint is measured by. */}
            <EditorialReveal className="flex flex-wrap items-center gap-3">
              <EntryMeta
                items={[STREAMS[project.stream].name, project.year ? String(project.year) : null]}
                trailing={<ReaderCount kind="project" id={project.id} initial={project.reads} separator />}
              />
              {award && <span><span className="work-award">{award}</span></span>}
            </EditorialReveal>
            <h1 className={cn("mt-4 max-w-4xl font-display text-[clamp(2.4rem,8.5vw,4.77rem)] font-bold leading-[1.05] tracking-tight text-balance", project.cover_public_id && "lg:text-[clamp(2.4rem,min(3.9vw,8.4svh),3.9rem)]")}>
              {project.title}
            </h1>
            <EditorialReveal stagger={60}>
              {lead && <p className="mt-4 max-w-3xl text-xl leading-snug text-pretty">{lead}</p>}
              {more && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-soft">{more}</p>}
              {links.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-3">
                  {links.map((l) => (
                    <Button key={l.url} arrow href={l.url} variant="ghost">
                      {l.label}
                    </Button>
                  ))}
                </div>
              )}
            </EditorialReveal>
          </header>

          {/* The whole cover, not a strip cut out of its middle. Any shape
              fits: a wide screen, a poster, a phone. The place it hangs in
              keeps its shape, so nothing below moves when the picture arrives;
              the cream paper is the picture's own edge, so it is as wide on
              one side as on the other. */}
          {project.cover_public_id && (
            <div className="flex aspect-[16/10] items-center justify-center lg:justify-end">
              {/* Where the card's photograph lands when the card is opened. */}
              <WorkTransition name={workPhotoName(project.id)}>
                <Pic src={project.cover_public_id} alt={`${project.title}, the whole picture`} width={1600} height={1000} priority sizes="(max-width: 1023px) 92vw, 700px" className="h-auto max-h-full w-auto max-w-full rounded-md border-[10px] border-cream shadow-card sm:border-[16px]" />
              </WorkTransition>
            </div>
          )}
        </div>

        {(facts.length > 0 || Boolean(project.tags?.length)) && (
          <div className="mt-8 border-t border-line pt-6">
            <dl className="grid gap-x-12 gap-y-5 sm:grid-cols-3">
              {facts.map((fact) => (
                <div key={fact.label}>
                  <dt className="text-sm text-soft">{fact.label}</dt>
                  <dd className="mt-1 whitespace-pre-line leading-relaxed">{fact.value}</dd>
                </div>
              ))}
            </dl>
            {Boolean(project.tags?.length) && (
              <div className="mt-7 flex flex-wrap items-center gap-x-2 gap-y-5">
                {project.tags?.map((t) => (
                  <Tag key={t.id} href={`/works?tag=${t.slug}`}>
                    {t.name}
                  </Tag>
                ))}
              </div>
            )}
          </div>
        )}

        <div className={cn("mt-10 sm:mt-14", chaptered && "xl:grid xl:grid-cols-[13rem_minmax(0,1fr)] xl:gap-x-14")}>
          {/* Where you are and what else there is. Beside the text where the
              window is wide enough for both, above it where it is not. */}
          {chaptered && (
            <nav aria-label="In this project" className="work-chapters mx-auto mb-10 w-full max-w-prose xl:sticky xl:top-24 xl:mx-0 xl:mb-0 xl:max-w-none xl:self-start">
              <p className="text-sm font-semibold">In this project</p>
              <ol className="mt-2 columns-1 gap-x-8 sm:columns-2 xl:columns-1">
                {chapters.map((chapter) => (
                  <li key={chapter.id} className="break-inside-avoid border-t border-line">
                    <a href={`#block-${chapter.id}`} className="flex min-h-11 items-center py-2 pl-3 leading-snug transition-colors xl:min-h-0 xl:py-2.5">
                      {chapter.data.text}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}

          {/* body — block engine */}
          <div className="work-body min-w-0" data-chapters={chaptered || undefined}>
            <BlockRenderer blocks={project.blocks ?? []} />
          </div>
        </div>

        {/* Beside its chapters a work starts on one line, and so does its end. */}
        <footer className={cn("mx-auto mt-20 max-w-3xl border-t-2 border-line-strong pt-8", chaptered && "xl:ml-[16.5rem]")}>
          <div className="mb-10 flex flex-wrap items-center justify-between gap-5 rounded-lg border border-line bg-surface p-6"><div><h2 className="font-display text-xl font-semibold">Have an idea we could make together?</h2><p className="mt-2 text-sm text-soft">I’d love to hear what you have in mind.</p></div><Button arrow href="/connect">Let’s talk</Button></div>
          <PrevNext prev={toItem(prevP)} next={toItem(nextP)} label="project" />
          <div className="mt-8">
            <ArrowLink href="/works" back>
              Back to the archive
            </ArrowLink>
          </div>
        </footer>
      </div>
    </article>
  );
}
