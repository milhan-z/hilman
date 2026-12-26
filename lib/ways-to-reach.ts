export interface WayToReach {
  label: string;
  /** What stands behind the label: an address, a name on a network. */
  words: string;
  href: string;
  /** What a "Copy" beside it puts on the clipboard. */
  copy?: string;
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** An address somebody can write to, or nothing. */
export function publicEmail(value: unknown): string | undefined {
  const email = text(value);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : undefined;
}

/** `linkedin.com/in/hilman-azhar` is hilman-azhar there; a bare address is itself. */
function nameAt(url: string): string {
  try {
    const { hostname, pathname } = new URL(url);
    return decodeURIComponent(pathname.split("/").filter(Boolean).pop() ?? "") || hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * Every way to reach him that does not go through the form, in the order
 * somebody hiring looks for them: his email, the networks, his CV. Only what
 * he filled in himself in Studio; there is no row for what is missing.
 */
export function waysToReach({ email, socials, cv }: { email?: unknown; socials: { label: string; url: string }[]; cv?: unknown }): WayToReach[] {
  const address = publicEmail(email);
  const paper = text(cv);
  return [
    ...(address ? [{ label: "Email", words: address, href: `mailto:${address}`, copy: address }] : []),
    ...socials.map((social) => ({ label: social.label, words: nameAt(social.url), href: social.url })),
    ...(/^(https?:\/\/|\/(?!\/))/.test(paper) ? [{ label: "CV", words: "Open my CV", href: paper }] : []),
  ];
}
