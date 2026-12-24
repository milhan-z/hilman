import recap from "@/content/works/2112.json";
import bundleOfJoy from "@/content/works/bundle-of-joy.json";
import kidnesia from "@/content/works/kidnesia.json";
import rollCall from "@/content/works/roll-call.json";
import volunteers from "@/content/works/volunteer-profile-video.json";
import type { BlockType, Project, Stream } from "./types";

/**
 * Works that ship with the code.
 *
 * Works live in the database and are made in Studio. These are not there
 * yet: each is a file in content/works, holding a Studio document (the same
 * JSON the editor imports) and the fields around it. The site shows them
 * between the works of the database. To edit one in Studio it is brought in
 * there; from then on the row in the database is the work, and the file is
 * never looked at again.
 */
export interface ShippedWork {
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

export const SHIPPED_WORKS = [bundleOfJoy, rollCall, recap, kidnesia, volunteers] as ShippedWork[];

/** Vercel's own word for where this is running. On his own computer the site shows what is in its database. */
export const shipsWorks = (env: Record<string, string | undefined> = process.env): boolean => env.VERCEL_ENV === "production" || env.VERCEL_ENV === "preview";

function asProject(work: ShippedWork): Project {
  return {
    // Not a row's id, so nothing that counts readers can mistake it for one.
    id: `shipped-${work.slug}`,
    slug: work.slug,
    title: work.document.title,
    subtitle: work.subtitle,
    excerpt: work.excerpt,
    stream: work.stream,
    thumbnail_public_id: work.thumbnail,
    cover_public_id: work.cover,
    year: work.year,
    status: "published",
    featured: false,
    sort_order: work.sort_order,
    meta: work.meta,
    published_at: null,
    blocks: work.document.blocks.map((block, position) => ({
      id: `${work.slug}-${position + 1}`,
      type: block.type as BlockType,
      position,
      data: block.data,
    })),
  };
}

/** The works, and every shipped one whose address is not taken by a row in the database. */
export function withShippedWorks(projects: Project[]): Project[] {
  const taken = new Set(projects.map((project) => project.slug));
  return [...projects, ...SHIPPED_WORKS.filter((work) => !taken.has(work.slug)).map(asProject)];
}
