"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Field, TextArea, TextInput, inputCls } from "./fields";
import { MobileSheet } from "./mobile-sheet";
import { ScreenHeading } from "./screen-heading";
import { StudioIcon } from "./studio-icon";
import { uploadToCloudinary } from "./upload";
import {
  deleteMedia,
  getMediaReferences,
  updateMediaMeta,
  type ActionState,
  type MediaReference,
} from "@/app/admin/actions";
import { mediaSrc } from "@/lib/cloudinary";
import type { MediaRow } from "@/lib/types";

const initialState: ActionState = { status: "idle" };

/** A picture that cannot be described to somebody who cannot see it. */
const needsWords = (item: MediaRow) => item.kind === "image" && !item.alt?.trim();

/**
 * The media library: pictures you can look through, and one opened at a time.
 *
 * Every card used to carry its whole form (id, description, title, folder,
 * Save, Delete), so thirteen photos were a page four screens long with a
 * delete button every few centimetres. Now the wall is only pictures, and
 * what can be done to one of them is on the sheet it opens.
 */
export function MediaLibrary({ media, children }: { media: MediaRow[]; /** What went wrong, under the heading. */ children?: React.ReactNode }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [folder, setFolder] = useState("hilman");
  const [inFolder, setInFolder] = useState("");
  const [query, setQuery] = useState("");
  const [onlyBare, setOnlyBare] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const folders = Array.from(new Set(media.map((m) => m.folder).filter(Boolean))) as string[];
  const bare = media.filter(needsWords).length;
  const wanted = query.trim().toLowerCase();
  const visible = media.filter(
    (m) =>
      (!inFolder || m.folder === inFolder) &&
      (!onlyBare || needsWords(m)) &&
      (!wanted || [m.title, m.alt, m.public_id].some((text) => text?.toLowerCase().includes(wanted)))
  );
  const open = media.find((m) => m.id === openId) ?? null;

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    setWarnings([]);
    const notRecorded: string[] = [];
    try {
      for (const file of Array.from(files)) {
        const asset = await uploadToCloudinary(file, folder.trim() || "hilman");
        // Uploaded, but the library row failed — a half-done upload must not
        // read as a finished one.
        if (asset.unrecorded) {
          notRecorded.push(`${file.name} → uploaded as ${asset.public_id}, but ${asset.unrecorded}`);
        }
      }
      setWarnings(notRecorded);
      router.refresh();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div>
      <ScreenHeading title="Media library" line="Open a picture to describe it, see where it is used, or delete it.">
        <label
          className={`inline-flex min-h-12 shrink-0 cursor-pointer items-center gap-1.5 rounded-md bg-hl pl-3 pr-4 text-sm font-semibold text-hl-ink focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-pen ${busy ? "opacity-50" : ""}`}
        >
          <StudioIcon name="plus" size={18} />
          {busy ? "Uploading…" : "Upload"}
          <input ref={fileRef} type="file" multiple className="sr-only" disabled={busy} onChange={(e) => onFiles(e.target.files)} />
        </label>
      </ScreenHeading>
      {children}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red">
          {error}
        </p>
      )}
      {warnings.length > 0 && (
        <div role="alert" className="mt-3 rounded border border-red bg-red-soft p-3">
          <p className="text-sm font-semibold text-red">Uploaded, but not fully filed</p>
          <ul className="mt-1.5 space-y-1 text-xs text-soft">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-soft">
            The file is in Cloudinary. Upload it again to retry the library entry.
          </p>
        </div>
      )}

      {media.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <input
            type="search"
            aria-label="Search the library"
            placeholder="Search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={`${inputCls} min-w-0 flex-1 sm:max-w-xs`}
          />
          {folders.length > 1 && (
            <select aria-label="Show one folder" value={inFolder} onChange={(e) => setInFolder(e.target.value)} className={`${inputCls} !w-auto max-w-[12rem]`}>
              <option value="">All folders</option>
              {folders.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          )}
          {bare > 0 && (
            <button
              type="button"
              aria-pressed={onlyBare}
              onClick={() => setOnlyBare(!onlyBare)}
              className={`min-h-12 rounded-md px-3 text-sm transition-colors ${onlyBare ? "bg-raise font-medium text-ink" : "text-soft hover:text-ink"}`}
            >
              {bare} without a description
            </button>
          )}
        </div>
      )}

      {visible.length > 0 ? (
        <ul className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
          {visible.map((m) => (
            <li key={m.id}>
              <Thumb item={m} onOpen={() => setOpenId(m.id)} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 border-y border-line py-10 text-center text-base text-soft">
          {media.length === 0 ? "Nothing in the library yet. Upload a photo and it will be here." : "Nothing matches that."}
        </p>
      )}

      <details className="mt-8 border-t border-line">
        <summary className="flex min-h-12 cursor-pointer items-center text-sm text-soft">New uploads go into the folder “{folder.trim() || "hilman"}”</summary>
        <div className="max-w-xs pb-4 pt-1">
          <Field label="Folder">
            <TextInput value={folder} autoCapitalize="none" onChange={(e) => setFolder(e.target.value)} />
          </Field>
        </div>
      </details>

      {open && <MediaDetail key={open.id} item={open} onClose={() => setOpenId(null)} />}
    </div>
  );
}

function Thumb({ item, onOpen }: { item: MediaRow; onOpen: () => void }) {
  const src = item.kind === "image" ? mediaSrc(item.public_id, { width: 400 }) : null;
  const bare = needsWords(item);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${item.title || item.alt || "Untitled"}${bare ? ", without a description" : ""}`}
      className="relative block aspect-square w-full overflow-hidden rounded border border-line bg-n-100"
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <span className="flex h-full items-center justify-center p-2 text-center text-xs text-soft">{item.title || item.format || "File"}</span>
      )}
      {/* The one thing worth finding on this wall: a picture nobody has described. */}
      {bare && <span aria-hidden className="absolute right-1.5 top-1.5 h-3 w-3 rounded-full border-2 border-[#0a0a0a] bg-hl" />}
    </button>
  );
}

type Usage = { status: "checking" } | { status: "known"; references: MediaReference[] } | { status: "unknown"; reason: string };

function MediaDetail({ item, onClose }: { item: MediaRow; onClose: () => void }) {
  const router = useRouter();
  const [state, action, saving] = useActionState(updateMediaMeta, initialState);
  const [copied, setCopied] = useState(false);
  const [usage, setUsage] = useState<Usage>({ status: "checking" });
  const [asking, setAsking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const src = item.kind === "image" ? mediaSrc(item.public_id, { width: 1000 }) : null;

  // Where it is used is worth knowing before anything is changed, and it is
  // what decides how deleting is asked about.
  useEffect(() => {
    let cancelled = false;
    void getMediaReferences(item.public_id).then((answer) => {
      if (!cancelled) setUsage(answer);
    });
    return () => {
      cancelled = true;
    };
  }, [item.public_id]);

  const used = usage.status === "known" ? usage.references : [];

  async function destroy() {
    setDeleting(true);
    setFailure(null);
    const res = await deleteMedia(item.id, item.public_id, item.kind, { force: used.length > 0 });
    setDeleting(false);
    if (res.status === "error") {
      setFailure(res.message ?? "Delete failed.");
      return;
    }
    onClose();
    router.refresh();
  }

  return (
    <MobileSheet open onClose={onClose} title={item.title || "Photo"} size="wide">
      <div className="space-y-5 pb-4">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={item.alt ?? ""} className="mx-auto max-h-[38dvh] rounded border border-line object-contain" />
        ) : null}

        <form action={action} className="space-y-4">
          <input type="hidden" name="id" value={item.id} />
          <Field label="What is in it" hint="Read out to people who cannot see the picture. Say what it shows, not that it is a picture.">
            <TextArea name="alt" rows={2} defaultValue={item.alt ?? ""} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" hint="Only for you, to find it again.">
              <TextInput name="title" defaultValue={item.title ?? ""} />
            </Field>
            <Field label="Folder">
              <TextInput name="folder" defaultValue={item.folder ?? ""} />
            </Field>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={saving} className="min-h-12 rounded-md bg-hl px-5 text-sm font-semibold text-hl-ink disabled:opacity-50">
              {saving ? "Saving…" : "Save"}
            </button>
            <p role="status" className={`text-sm ${state.status === "error" ? "text-red" : "text-soft"}`}>
              {state.status === "error" ? state.message : state.status === "success" && !saving ? "Saved" : ""}
            </p>
          </div>
        </form>

        <div className="border-t border-line pt-4 text-sm text-soft">
          {usage.status === "checking" && <p>Looking up where it is used…</p>}
          {usage.status === "unknown" && <p className="text-red">{usage.reason}</p>}
          {usage.status === "known" && (used.length === 0 ? (
            <p>Not used anywhere yet.</p>
          ) : (
            <>
              <p className="font-medium text-ink">Used in</p>
              <ul className="mt-1 space-y-0.5">
                {used.slice(0, 6).map((r, i) => (
                  <li key={`${r.kind}-${r.ref_id}-${i}`}>{r.label} <span className="text-soft">({r.kind.replace("block:", "inside a ")})</span></li>
                ))}
                {used.length > 6 && <li>and {used.length - 6} more</li>}
              </ul>
            </>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(item.public_id);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="min-h-12 rounded border border-line-strong px-4 text-sm text-soft hover:text-ink"
          >
            {copied ? "Copied" : "Copy its address"}
          </button>
          {!asking && (
            <button
              type="button"
              // A lookup that failed is not an empty list: with no answer to
              // "is it used?", there is no delete to offer.
              disabled={usage.status !== "known"}
              onClick={() => setAsking(true)}
              className="ml-auto min-h-12 px-3 text-sm text-red disabled:opacity-50"
            >
              Delete
            </button>
          )}
        </div>

        {asking && (
          <div className="rounded border border-red bg-red-soft p-4 text-sm">
            <p className="font-semibold text-red">{used.length ? `Still used in ${used.length} ${used.length === 1 ? "place" : "places"}` : "Delete this file for good?"}</p>
            <p className="mt-1 text-soft">
              {used.length ? "Deleting it leaves a missing picture there." : "Nothing uses it. It goes from the library and from Cloudinary, and cannot be brought back."}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={destroy} disabled={deleting} className="min-h-12 rounded bg-red px-4 font-semibold text-red-ink disabled:opacity-50">
                {deleting ? "Deleting…" : used.length ? "Delete anyway" : "Delete"}
              </button>
              <button type="button" onClick={() => setAsking(false)} className="min-h-12 rounded border border-line-strong px-4">
                Keep it
              </button>
            </div>
          </div>
        )}
        {failure && <p role="alert" className="text-sm text-red">{failure}</p>}
      </div>
    </MobileSheet>
  );
}
