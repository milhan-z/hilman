import { siteUrl } from "./site";

/**
 * Who the site is about, in the words a search engine reads.
 *
 * Somebody with an application in front of them types the name that is on the
 * form. The pages say "Hilman."; this is where the two are the same person.
 */
export function personData({ name, socials }: { name: string; socials: { url?: string | null }[] }) {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: `${siteUrl}/about`,
    mainEntity: {
      "@type": "Person",
      name,
      alternateName: "Hilman",
      url: siteUrl,
      affiliation: { "@type": "CollegeOrUniversity", name: "Institut Teknologi Sepuluh Nopember" },
      sameAs: socials.map((social) => social.url ?? "").filter((url) => /^https:\/\//.test(url)),
    },
  };
}

/** JSON that can stand inside a script element, whatever was typed into it. */
export const inScript = (data: unknown): string => JSON.stringify(data).replace(/</g, "\\u003c");
