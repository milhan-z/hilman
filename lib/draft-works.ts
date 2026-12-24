import recap from "@/content/works/2112.json";
import bundleOfJoy from "@/content/works/bundle-of-joy.json";
import kidnesia from "@/content/works/kidnesia.json";
import rollCall from "@/content/works/roll-call.json";
import volunteers from "@/content/works/volunteer-profile-video.json";
import type { BlockType, Project, Stream } from "./types";

/**
 * Works that are written but not agreed on yet.
 *
 * Works live in the database and are made in Studio. These have not been: each
 * is a file in content/works, holding a Studio document (the same JSON the
 * editor imports) and the fields around it, so Hilman can read it as a page on
 * a preview deployment before anything touches the real site. Saying yes means
 * bringing it into Studio; from then on the row there is the work, and the
 * file is never looked at again.
 */
export interface DraftWork {
  slug: string;
  stream: Stream;
  year: number;
  subtitle: string;
  excerpt: string;
  cover: string;
  thumbnail: string;
  /** Where it would sit among the works; between two of them is fine. */
  sort_order: number;
  meta: Project["meta"];
  document: { version: number; kind: string; title: string; blocks: { type: string; data: Record<string, unknown> }[] };
}

export const DRAFT_WORKS = [bundleOfJoy, rollCall, recap, kidnesia, volunteers] as DraftWork[];

/** Vercel's own word for where this is running. The site itself says "production". */
export const showsDraftWorks = (env: Record<string, string | undefined> = process.env): boolean => env.VERCEL_ENV === "preview";

function asProject(draft: DraftWork): Project {
  return {
    // Not a row's id, so nothing that counts readers can mistake it for one.
    id: `draft-${draft.slug}`,
    slug: draft.slug,
    title: draft.document.title,
    subtitle: draft.subtitle,
    excerpt: draft.excerpt,
    stream: draft.stream,
    thumbnail_public_id: draft.thumbnail,
    cover_public_id: draft.cover,
    year: draft.year,
    status: "published",
    featured: false,
    sort_order: draft.sort_order,
    meta: draft.meta,
    published_at: null,
    blocks: draft.document.blocks.map((block, position) => ({
      id: `${draft.slug}-${position + 1}`,
      type: block.type as BlockType,
      position,
      data: block.data,
    })),
  };
}

/** The works, and every draft whose address is not taken by a real one. */
export function withDraftWorks(projects: Project[]): Project[] {
  const taken = new Set(projects.map((project) => project.slug));
  return [...projects, ...DRAFT_WORKS.filter((draft) => !taken.has(draft.slug)).map(asProject)];
}
