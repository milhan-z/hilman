"use client";

import { useId, useState, useTransition } from "react";
import Link from "next/link";
import { Field, LongText, Select, TextArea, TextInput } from "./fields";
import { DraftRecoveryNotice } from "./save-status";
import { useEditorDraft } from "./use-editor-draft";
import { Chevron, FoldingList } from "./folding-list";
import { FromWork } from "./from-work";
import { MediaField } from "./media-field";
import { linesToList, listToLines, nameOf, partSummary, partsOf } from "./page-parts";
import { PicturesField } from "./pictures-field";
import { SaveBar } from "./save-bar";
import { savePageData } from "@/app/admin/actions";
import { hasPendingRefs, replacePendingRefs } from "@/lib/studio-media-refs";
import { flushPendingMedia } from "@/lib/studio-local/media";
import {
  cleanPageData,
  readField,
  type FieldSpec,
  type ListColumn,
  type PageSchema,
} from "./page-schemas";

/**
 * Form-based editor for the pages that describe you: Home, About, Connect
 * and the Lab.
 *
 * These used to be edited as raw JSON, which made "update my bio" a coding
 * task and made a stray comma capable of blanking the page. Then they were
 * forms, with every field standing open under the last one. Now a page opens
 * as its parts, named the way you would point at them, each with a line of
 * what it says; you open the one you came for.
 */
export function StructuredPageEditor({
  schema,
  title,
  data,
  initialData = data,
  preserveEmptyFields = [],
  previewHref,
}: {
  schema: PageSchema;
  title: string;
  data: Record<string, any>;
  initialData?: Record<string, any>;
  preserveEmptyFields?: string[];
  previewHref?: string;
}) {
  const initial = {
    title,
    fields: Object.fromEntries(schema.fields.map((f) => [f.key, readField(initialData, f)])),
  };

  const draft = useEditorDraft(`page:${schema.slug}`, initial);
  const [pending, startTransition] = useTransition();
  // Older recovered drafts can lack newly added fields.
  const values: Record<string, any> = { ...initial.fields, ...draft.value.fields };

  function setField(key: string, value: any) {
    draft.setValue((prev) => ({ ...prev, fields: { ...prev.fields, [key]: value } }));
  }

  function onSave() {
    const snapshot = draft.value;
    if (!snapshot.title.trim()) {
      draft.markError("the page needs a name");
      return;
    }
    draft.markSaving();
    startTransition(async () => {
      // Explicitly cleared fields still override the defaults.
      const fields = { ...initial.fields, ...snapshot.fields };
      let payload = cleanPageData(schema, fields, data, preserveEmptyFields);

      /* Pages are saved straight to the server rather than through the outbox,
         so nothing here holds a photo back on their behalf. Upload whatever is
         still stashed on the device first, and refuse rather than write a
         reference the public site could never resolve. */
      if (hasPendingRefs(payload)) {
        const { resolved } = await flushPendingMedia();
        payload = replacePendingRefs(payload, resolved);
      }
      if (hasPendingRefs(payload)) {
        draft.markError(
          "a photo is still waiting to upload. Reconnect, or remove it before saving"
        );
        return;
      }

      const res = await savePageData(schema.slug, snapshot.title.trim(), payload);
      if (res.status === "error") draft.markError(res.message ?? "save failed");
      else draft.markSaved(snapshot, res.savedAt);
    });
  }

  const renderFields = (fields: FieldSpec[]) => (
    <div className="space-y-6">
      {fields.map((field) => (
        <FieldRenderer key={field.key} field={field} alone={fields.length === 1} value={values[field.key]} onChange={(value) => setField(field.key, value)} />
      ))}
    </div>
  );

  return (
    <div className="max-w-3xl">
      <PageBar title={schema.title} href={previewHref} />
      <p className="mt-5 max-w-prose text-base leading-relaxed text-soft">{schema.blurb}</p>
      <div className="mt-5 empty:hidden">
        <DraftRecoveryNotice recovery={draft.recovery} onAccept={draft.acceptRecovery} onDiscard={draft.discardRecovery} />
      </div>

      <div className="mt-6">
        {partsOf(schema).map((part) =>
          part.name ? (
            <Part key={part.name} name={part.name} summary={partSummary(part.fields, values)}>{renderFields(part.fields)}</Part>
          ) : (
            <div key="whole" className="mb-8">{renderFields(part.fields)}</div>
          )
        )}
        <Part name="Name of the page" summary={draft.value.title}>
          <Field label="Name" hint="In Studio and in the browser's tab, not on the page itself.">
            <TextInput value={draft.value.title} onChange={(e) => draft.setValue((p) => ({ ...p, title: e.target.value }))} />
          </Field>
        </Part>
      </div>

      <SaveBar state={draft.save} busy={pending} onSave={onSave} label="Save page" />
    </div>
  );
}

/** Back, what you are editing, and where to see it: the same three as over a work. */
export function PageBar({ title, href }: { title: string; href?: string }) {
  return (
    <header className="sticky top-0 z-20 -mx-4 -mt-6 border-b border-line bg-paper px-4 pt-[env(safe-area-inset-top)] sm:-mx-8 sm:px-8 lg:mx-0 lg:-mt-8 lg:px-0">
      <div className="flex min-h-16 items-center gap-1">
        <Link href="/admin/pages" aria-label="All pages" className="-ml-3 flex min-h-12 min-w-12 items-center justify-center rounded-md text-soft transition-colors hover:text-ink">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </Link>
        <h1 className="min-w-0 flex-1 truncate font-display text-xl font-bold sm:text-2xl">{title}</h1>
        {href && (
          <a href={href} target="_blank" rel="noopener noreferrer" className="flex min-h-12 shrink-0 items-center rounded-md px-2 text-sm text-soft underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink">
            View live<span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}
      </div>
    </header>
  );
}

function Part({ name, summary, children }: { name: string; summary: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <section className="border-b border-line first:border-t">
      <h2>
        <button type="button" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)} className="flex min-h-[4.5rem] w-full items-center gap-4 py-3.5 text-left">
          <span className="min-w-0 flex-1 sm:grid sm:grid-cols-[17rem_minmax(0,1fr)] sm:items-baseline sm:gap-5">
            <span className="block font-display text-lg font-semibold leading-snug">{name}</span>
            {!open && <span className="mt-0.5 line-clamp-2 text-sm leading-relaxed text-soft sm:mt-0 sm:line-clamp-1">{summary}</span>}
          </span>
          <Chevron open={open} />
        </button>
      </h2>
      {open && <div id={id} className="pb-8 pt-1">{children}</div>}
    </section>
  );
}

function FieldRenderer({ field, alone, value, onChange }: { field: FieldSpec; /** The only field of its part, whose heading has said its name. */ alone: boolean; value: any; onChange: (v: any) => void }) {
  switch (field.kind) {
    case "text":
    case "url":
      return (
        <Field label={field.label} hint={field.hint}>
          <TextInput type={field.kind === "url" ? "url" : "text"} value={value ?? ""} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />
        </Field>
      );

    case "longtext":
      return (
        <Field label={field.label} hint={field.hint}>
          <LongText rows={field.rows ?? 3} value={value ?? ""} onChange={onChange} />
        </Field>
      );

    case "media":
      return <MediaField label={field.label} hint={field.hint} value={value ?? ""} onChange={(next) => onChange(next)} />;

    case "stringList":
      return (
        <Field label={field.label} hint={field.hint}>
          <LongText rows={field.multiline ? 6 : 3} value={listToLines(value ?? [], field.multiline)} onChange={(text) => onChange(linesToList(text, field.multiline))} />
        </Field>
      );

    case "objectList": {
      const rows: Row[] = value ?? [];
      const detailKeys = field.foldDetail ?? [];
      return (
        <FoldingList
          label={field.label}
          labelHidden={alone}
          hint={field.hint}
          itemLabel={field.itemLabel}
          rows={rows}
          onChange={onChange}
          blank={() => Object.fromEntries(field.columns.map((column) => [column.key, column.options?.[0].value ?? ""]))}
          name={(row) => nameOf(row, field.foldUnder)}
          detail={(row) => detailKeys.map((key) => nameOf(row, [key])).filter((said) => said && said !== nameOf(row, field.foldUnder)).join(" · ")}
          empty="Nothing here yet, so the page leaves it out."
        >
          {(row, change) => (
            <>
              {field.fromWork && <FromWork row={row} onFill={change} />}
              {field.columns.map((column) => <ColumnInput key={column.key} column={column} row={row} onChange={(cell) => change({ ...row, [column.key]: cell })} />)}
            </>
          )}
        </FoldingList>
      );
    }
  }
}

type Row = Record<string, string>;

function ColumnInput({ column, row, onChange }: { column: ListColumn; row: Row; onChange: (value: string) => void }) {
  const value = row[column.key] ?? "";
  if (column.media) return <MediaField label={column.label} hint={column.hint} value={value} onChange={(next) => onChange(next)} />;
  // Which look a sheet has decides whether a video belongs on it, and whether pictures do.
  if (column.pictures) {
    return row.look === "note" ? null : <PicturesField label={column.label} value={value} onChange={onChange} clips={column.clips || row.look === "film"} />;
  }
  // What the chosen answer means is worth more here than a hint about all of them.
  const hint = column.options?.find((option) => option.value === value)?.hint ?? column.hint;
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">{column.label}</span>
      {column.options ? (
        <Select value={value || column.options[0].value} onChange={(event) => onChange(event.target.value)}>
          {column.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </Select>
      ) : column.multiline ? (
        <LongText rows={column.hint ? 3 : 2} value={value} placeholder={column.placeholder} onChange={onChange} />
      ) : (
        <TextInput value={value} placeholder={column.placeholder} onChange={(event) => onChange(event.target.value)} />
      )}
      {hint && <span className="mt-1.5 block text-sm text-soft">{hint}</span>}
    </label>
  );
}

/** Kept for pages that have no schema yet — raw JSON, but never silently lossy. */
export function RawPageDataEditor({
  slug,
  title,
  data,
}: {
  slug: string;
  title: string;
  data: Record<string, any>;
}) {
  const [text, setText] = useState(JSON.stringify(data ?? {}, null, 2));
  const [pageTitle, setPageTitle] = useState(title);
  const [status, setStatus] = useState<{ kind: "idle" | "ok" | "error"; message?: string }>({
    kind: "idle",
  });
  const [pending, startTransition] = useTransition();

  function onSave() {
    let parsed: Record<string, any>;
    try {
      parsed = JSON.parse(text);
    } catch (e: any) {
      setStatus({ kind: "error", message: `Not valid JSON, so nothing was saved. ${e.message}` });
      return;
    }
    if (typeof parsed !== "object" || Array.isArray(parsed) || parsed === null) {
      setStatus({ kind: "error", message: "Page data must be a JSON object." });
      return;
    }
    startTransition(async () => {
      const res = await savePageData(slug, pageTitle, parsed);
      setStatus(
        res.status === "error"
          ? { kind: "error", message: res.message }
          : { kind: "ok", message: "Saved" }
      );
    });
  }

  return (
    <div className="max-w-3xl space-y-5">
      <Field label="Title">
        <TextInput value={pageTitle} onChange={(e) => setPageTitle(e.target.value)} />
      </Field>
      <Field label="Structured content (JSON)" hint="This page has no form yet.">
        <TextArea
          rows={22}
          className="font-mono text-sm"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setStatus({ kind: "idle" });
          }}
        />
      </Field>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onSave}
          disabled={pending}
          className="rounded bg-hl px-5 py-2.5 text-sm font-semibold text-hl-ink disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save page"}
        </button>
        {status.kind === "ok" && <span className="text-sm text-pen">Saved ✓</span>}
        {status.kind === "error" && (
          <span role="alert" className="text-sm text-red">
            {status.message}
          </span>
        )}
      </div>
    </div>
  );
}
