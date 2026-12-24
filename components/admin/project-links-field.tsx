"use client";

import { Field, TextInput } from "./fields";
import { FoldingList } from "./folding-list";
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
 * Live app, demo video, source code: the buttons at the top of a work's page.
 * They could only be edited as a line of JSON, where one missing comma
 * stopped the whole work from being saved.
 */
export function ProjectLinksField({ doc, patch }: { doc: EditorDoc; patch: EditorPatch }) {
  // Half-typed JSON reads as "nothing here", and writing links into nothing
  // would throw the rest of it away.
  if (!metaIsValid(doc)) {
    return <p className="text-sm text-soft">Links can be edited here again once the JSON below is complete.</p>;
  }

  const problem = (link: ProjectLink) => (link.url ? linkProblem(link.url) : null);
  return (
    <FoldingList
      label="Links"
      hint="Buttons at the top of the work’s page, in this order."
      itemLabel="Link"
      rows={projectLinks(doc)}
      onChange={(next) => patch({ rawMeta: withProjectLinks(doc, next) })}
      blank={() => ({ label: "", url: "" })}
      name={(link) => link.label.trim()}
      detail={(link) => link.url.replace(/^https?:\/\/(www\.)?/, "")}
      problem={problem}
      empty="None yet."
    >
      {(link, change) => (
        <>
          <Field label="Words on the button">
            <TextInput value={link.label} placeholder="Live app" onChange={(event) => change({ ...link, label: event.target.value })} />
          </Field>
          <div>
            <Field label="Address">
              <TextInput type="url" inputMode="url" value={link.url} placeholder="https://" aria-invalid={problem(link) ? true : undefined} onChange={(event) => change({ ...link, url: event.target.value })} />
            </Field>
            {problem(link) && <p role="status" className="mt-1.5 text-sm text-red">{problem(link)}</p>}
          </div>
        </>
      )}
    </FoldingList>
  );
}
