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
import { mediaSrc } from "@/lib/cloudinary";
import { sayOnce } from "@/lib/say-once";
import { DEFAULT_SHARE_IMAGE, SITE_NAME } from "@/lib/site";
import { STREAMS } from "@/lib/types";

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
  if (!project) return {};
  const og = mediaSrc(project.cover_public_id ?? project.thumbnail_public_id, { width: 1200 });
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
      images: og ? [{ url: og, alt: project.title }] : [DEFAULT_SHARE_IMAGE],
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
  const chapters = (project.blocks ?? []).filter((block) => block.type === "heading" && block.data?.text).sort((a, b) => a.position - b.position);

  const allRes = await load(() => getProjects());
  const all = allRes.ok ? allRes.value : [];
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
        {/* What it is, before what it looks like. The photograph that travels
            from the card lands under this, so it is named (workHeaderStyle). */}
        <header className="relative z-10 pt-10 sm:pt-16" style={workHeaderStyle}>
          {/* The title is there from the first paint; what surrounds it
              arrives. The title itself never moves: it is the page's largest
              text, and often what the first paint is measured by. */}
          <EditorialReveal className="flex flex-wrap items-center gap-3">
            <EntryMeta
              items={[STREAMS[project.stream].name, project.year ? String(project.year) : null]}
              trailing={<ReaderCount kind="project" id={project.id} initial={project.reads} separator />}
            />
          </EditorialReveal>
          <h1 className="mt-4 max-w-4xl font-display text-[clamp(2.4rem,8.5vw,4.77rem)] font-bold leading-[1.05] tracking-tight text-balance">
            {project.title}
          </h1>
          <EditorialReveal stagger={60}>
            {lead && <p className="mt-5 max-w-3xl text-xl leading-snug text-pretty sm:text-2xl">{lead}</p>}
            {more && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-soft">{more}</p>}
            {links.length > 0 && (
              <div className="mt-7 flex flex-wrap gap-3">
                {links.map((l) => (
                  <Button key={l.url} arrow href={l.url} variant="ghost">
                    {l.label}
                  </Button>
                ))}
              </div>
            )}
          </EditorialReveal>
        </header>

        {/* The whole cover, mounted on the notebook's cream paper, not a strip
            cut out of its middle. Any shape fits: a wide screen, a poster, a
            phone. The paper keeps its own shape, so nothing below moves when
            the picture arrives. */}
        {project.cover_public_id && (
          <div className="mt-10 aspect-[4/3] rounded-md bg-n-200 p-3 dark:bg-cream sm:mt-14 sm:aspect-[16/10] sm:p-8 lg:p-12">
            <div className="relative h-full w-full">
              {/* Where the card's photograph lands when the card is opened. */}
              <WorkTransition name={workPhotoName(project.id)}>
                <Pic src={project.cover_public_id} alt={`${project.title}, the whole picture`} fill priority sizes="(max-width: 1344px) 92vw, 1152px" className="!object-contain" />
              </WorkTransition>
            </div>
          </div>
        )}

        {(facts.length > 0 || Boolean(project.tags?.length)) && (
          <div className="mt-8 sm:mt-10">
            <dl className="grid gap-x-16 gap-y-6 sm:grid-cols-3">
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

        {chapters.length > 1 && <nav aria-label="In this project" className="mx-auto mt-8 max-w-3xl rounded-md border border-line px-5 py-4"><p className="mb-3 font-mono text-xs uppercase tracking-wider text-soft">Inside this project</p><ul className="flex flex-wrap gap-x-6 gap-y-2">{chapters.map((chapter) => <li key={chapter.id}><a href={`#block-${chapter.id}`} className="inline-flex min-h-11 items-center text-sm text-pen underline-offset-4 hover:underline">{chapter.data.text}<span aria-hidden className="ml-2">↓</span></a></li>)}</ul></nav>}

        {/* body — block engine */}
        <div className="mt-14 w-full">
          <BlockRenderer blocks={project.blocks ?? []} />
        </div>

        <footer className="mx-auto mt-20 max-w-3xl border-t-2 border-line-strong pt-8">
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
