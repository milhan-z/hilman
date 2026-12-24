"use client";

import { TextInput } from "./fields";
import { metaIsValid, parsedMeta, type EditorDoc, type EditorPatch } from "./editor-doc";
import { linkProblem } from "./settings-form";

type ProjectLink = { label: string; url: string };

/** The links in a project's `meta`, whatever else has been written there. */
export function projectLinks(doc: EditorDoc): ProjectLink[] {
  const links = (parsedMeta(doc) as { links?: unknown }).links;
  if (!Array.isArray(links)) return [];
  return links
    .filter((link) => link && typeof link === "object")
    .map((link) => ({ label: String(link.label ?? ""), url: String(link.url ?? "") }));
}

/** `rawMeta` with these links in it, and everything else as it was. */
export function withProjectLinks(doc: EditorDoc, links: ProjectLink[]): string {
  const { links: _old, ...rest } = parsedMeta(doc) as Record<string, unknown>;
  return JSON.stringify(links.length ? { ...rest, links } : rest, null, 2);
}

/**
 * Live app, demo video, source code: the buttons at the top of a project's
 * page. They could only be edited as a line of JSON, where one missing comma
 * stopped the whole project from being saved.
 */
export function ProjectLinksField({ doc, patch }: { doc: EditorDoc; patch: EditorPatch }) {
  const links = projectLinks(doc);
  const save = (next: ProjectLink[]) => patch({ rawMeta: withProjectLinks(doc, next) });
  const change = (index: number, part: Partial<ProjectLink>) =>
    save(links.map((link, at) => (at === index ? { ...link, ...part } : link)));

  // Half-typed JSON reads as "nothing here", and writing links into nothing
  // would throw the rest of it away.
  if (!metaIsValid(doc)) {
    return <p className="text-sm text-soft">Links can be edited here again once the JSON below is complete.</p>;
  }

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-ink">Links</legend>
      <div className="space-y-3">
        {links.map((link, index) => {
          const problem = link.url ? linkProblem(link.url) : null;
          return (
            <div key={index} className="rounded-md border border-line bg-raise p-3">
              <div className="grid gap-2 sm:grid-cols-[1fr_1.6fr]">
                <label className="block">
                  <span className="mb-1 block text-xs text-soft">Words on the button</span>
                  <TextInput value={link.label} placeholder="Live app" onChange={(event) => change(index, { label: event.target.value })} />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-soft">Address</span>
                  <TextInput
                    type="url"
                    inputMode="url"
                    value={link.url}
                    placeholder="https://"
                    aria-invalid={problem ? true : undefined}
                    onChange={(event) => change(index, { url: event.target.value })}
                  />
                </label>
              </div>
              <div className="mt-1 flex items-center justify-between gap-3">
                <p role="status" className="text-xs text-red">{problem}</p>
                <button
                  type="button"
                  aria-label={`Remove the link ${link.label || index + 1}`}
                  onClick={() => save(links.filter((_, at) => at !== index))}
                  className="-mr-1 min-h-11 px-2 text-sm text-red"
                >
                  Remove
                </button>
              </div>
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => save([...links, { label: "", url: "" }])}
          className="min-h-12 rounded-md border border-line-strong px-4 text-sm text-soft transition-colors hover:border-pen hover:text-pen"
        >
          Add a link
        </button>
      </div>
      <p className="mt-1.5 text-xs text-soft">Buttons at the top of the project’s page, in this order.</p>
    </fieldset>
  );
}
