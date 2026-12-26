"use client";

import { Field, LongText, TextArea, TextInput } from "./fields";
import { MediaField } from "./media-field";
import { ProjectLinksField } from "./project-links-field";
import { PublicationDateField } from "./publication-date-field";
import { TagField } from "./tag-field";
import { VoiceNoteField } from "./voice-note-field";
import { metaIsValid, metaWith, parsedMeta, type EditorDoc, type EditorPatch } from "./editor-doc";
import { readTimeLabel } from "@/lib/read-time-core";
import { STREAMS, type TagRow } from "@/lib/types";
import { cn, slugify } from "@/lib/utils";

/**
 * Everything about a piece of work that isn't the work.
 *
 * One form, wherever there is room for it: in a sheet on a phone, beside the
 * page on a laptop. There used to be two, and they had drifted into different
 * words for the same thing: "Slug" and "Address on the site", "Excerpt" and
 * "Short description".
 *
 * What stands on the page is not asked for here again. The title, the line
 * under it, your part, the tools and who it was for are edited where they are
 * read. Where a work stands among the others is a matter of the list: see
 * Arrange in content-directory.tsx.
 */

export interface DetailsFieldsProps {
  kind: "project" | "journal";
  doc: EditorDoc;
  patch: EditorPatch;
  allTags: TagRow[];
  /** What the public site serves right now. Said, not offered: the bar at the bottom publishes. */
  published: boolean;
  /** A journal's reading time, counted by the editor. */
  readingMinutes: number;
}

export function DetailsFields({ kind, doc, patch, allTags, published, readingMinutes }: DetailsFieldsProps) {
  const isProject = kind === "project";
  const award = String((parsedMeta(doc) as { award?: unknown }).award ?? "");

  return (
    <div className="space-y-6">
      <p className="text-sm text-soft">
        {published ? "On the site. Anyone can read it." : "A draft. Only you can see it."}
        {!isProject && ` ${readTimeLabel(readingMinutes)}.`}
      </p>

      <Field label="Short description" hint="On its card and in search results.">
        <LongText rows={3} value={doc.excerpt} onChange={(excerpt) => patch({ excerpt })} />
      </Field>

      <div className={cn("grid gap-4", isProject && "grid-cols-2")}>
        <MediaField label="Cover" value={doc.coverPublicId} onChange={(value) => patch({ coverPublicId: value })} />
        {isProject && <MediaField label="On its card" value={doc.thumbnailPublicId} onChange={(value) => patch({ thumbnailPublicId: value })} />}
      </div>
      {isProject && <p className="-mt-3 text-sm text-soft">For the card: one thing, up close. A design can show itself; everything else does without words. Left empty, it gets the first letter of the title.</p>}

      {isProject && (
        <>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-ink">Kind of work</legend>
            <div className="grid grid-cols-3 rounded border border-line bg-raise p-1">
              {Object.entries(STREAMS).map(([key, stream]) => (
                <label
                  key={key}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center justify-center rounded-[3px] px-1 text-center text-sm leading-tight transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-pen",
                    doc.stream === key ? "bg-ink font-medium text-paper" : "text-soft hover:text-ink"
                  )}
                >
                  <input type="radio" name="kind-of-work" value={key} checked={doc.stream === key} onChange={() => patch({ stream: key })} className="sr-only" />
                  {stream.name}
                </label>
              ))}
            </div>
          </fieldset>

          <Field label="Year">
            <TextInput type="number" inputMode="numeric" value={doc.year} onChange={(event) => patch({ year: event.target.value })} className="max-w-32" />
          </Field>

          {metaIsValid(doc) && (
            <Field label="Award" hint="What it won, in a few words. It’s marked in yellow on its card.">
              <TextInput value={award} onChange={(event) => patch({ rawMeta: metaWith(doc, "award", event.target.value) })} placeholder="1st place, Nufian Creative League" />
            </Field>
          )}

          <ProjectLinksField doc={doc} patch={patch} />
        </>
      )}

      {!isProject && <VoiceNoteField value={doc.voiceNote} onChange={(voiceNote) => patch({ voiceNote })} />}

      <TagField doc={doc} patch={patch} allTags={allTags} />

      <label className="flex min-h-12 cursor-pointer items-center gap-3 text-sm">
        <input type="checkbox" checked={doc.featured} onChange={(event) => patch({ featured: event.target.checked })} className="h-5 w-5 accent-[var(--pen)]" />
        <span>
          Pin it
          <span className="block text-sm text-soft">It stays in front of the others.</span>
        </span>
      </label>

      <PublicationDateField doc={doc} patch={patch} />

      <details className="group border-t border-line pt-2">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm text-soft hover:text-ink [&::-webkit-details-marker]:hidden">
          Rarely needed
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="transition-transform group-open:rotate-180"><path d="m6 9 6 6 6-6" /></svg>
        </summary>
        <div className="space-y-6 pb-2 pt-2">
          <Field label="Address on the site" hint="Left empty, it follows the title.">
            <TextInput value={doc.slug} onChange={(event) => patch({ slug: event.target.value })} placeholder={slugify(doc.title) || "from the title"} autoCapitalize="none" spellCheck={false} />
          </Field>
          {isProject && (
            <Field label="Everything as JSON" hint="Your part, the tools, who it was for and the links in one text. The fields write it for you.">
              <TextArea rows={5} className="font-mono text-sm" value={doc.rawMeta} onChange={(event) => patch({ rawMeta: event.target.value })} />
            </Field>
          )}
        </div>
      </details>
    </div>
  );
}
