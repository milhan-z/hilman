"use client";

import { useState } from "react";
import { mediaSrc } from "@/lib/cloudinary";
import { formatStoryPhotos, isClip, parseStoryPhotos } from "@/lib/home-story";
import { resolveLoopClipSrc } from "@/lib/loop-clip";
import { releaseIfUnreferenced } from "@/lib/studio-local/media-release";
import { isPendingRef } from "@/lib/studio-media-refs";
import { TextArea, TextInput } from "./fields";
import { MediaCapture } from "./media-capture";
import { MediaSelectorButton } from "./media-library-context";
import { PendingClip, PendingPhoto, usePendingPhoto } from "./pending-media";

/**
 * A few pictures in a row of a page form, each with its description.
 *
 * What is stored is text, one `address | description` per line
 * (lib/home-story.ts), so the page's data stays the plain strings every other
 * part of the form is made of. What is shown is the pictures.
 *
 * With `clips`, a short video can be one of them; it goes through the same
 * upload as a Loop Clip.
 */
export function PicturesField({
  label,
  value,
  onChange,
  clips = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  clips?: boolean;
}) {
  const [address, setAddress] = useState<string | null>(null);
  const pictures = parseStoryPhotos(value);
  const save = (next: typeof pictures) => onChange(formatStoryPhotos(next));
  const add = (src: string, alt = "") => save([...pictures, { src, alt }]);

  return (
    <fieldset className="space-y-3">
      <legend className="mb-1 text-xs font-medium text-soft">{label}</legend>
      {pictures.map((picture, index) => (
        <div key={`${index}-${picture.src}`} className="flex gap-3 rounded border border-line bg-surface p-2.5">
          <Preview src={picture.src} />
          <div className="min-w-0 flex-1">
            <label className="block">
              <span className="mb-1 block text-xs text-soft">What is in it</span>
              <TextArea
                rows={2}
                value={picture.alt}
                onChange={(event) => save(pictures.map((item, at) => (at === index ? { ...item, alt: event.target.value } : item)))}
              />
            </label>
            <div className="-ml-2 mt-1 flex flex-wrap">
              <RowButton disabled={index === 0} label={`Move picture ${index + 1} earlier`} onClick={() => save(swap(pictures, index, index - 1))}>Earlier</RowButton>
              <RowButton disabled={index === pictures.length - 1} label={`Move picture ${index + 1} later`} onClick={() => save(swap(pictures, index, index + 1))}>Later</RowButton>
              <RowButton
                tone="red"
                label={`Remove picture ${index + 1}`}
                onClick={() => {
                  // A file that never left this device is let go only if no queued save names it.
                  if (isPendingRef(picture.src)) void releaseIfUnreferenced(picture.src);
                  save(pictures.filter((_, at) => at !== index));
                }}
              >
                Remove
              </RowButton>
            </div>
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <MediaSelectorButton label="Add a photo" onSelect={(ref, alt) => add(ref, alt)} />
        {address === null && (
          <button type="button" onClick={() => setAddress("")} className="min-h-12 px-2 text-sm text-soft underline underline-offset-4 hover:text-pen">
            Use a link instead
          </button>
        )}
      </div>
      {address !== null && (
        <div className="flex flex-wrap gap-2">
          <TextInput
            aria-label="Address of a picture or video"
            placeholder="https://… or a Cloudinary id"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            className="min-w-0 flex-1"
          />
          <button
            type="button"
            disabled={!address.trim()}
            onClick={() => { add(address.trim().replace(/[|\s]+/g, "")); setAddress(null); }}
            className="min-h-12 rounded border border-line-strong px-4 text-sm text-ink disabled:opacity-50"
          >
            Add
          </button>
        </div>
      )}
      {clips && <MediaCapture accept="video/mp4,video/quicktime,.mp4,.mov" kind="loop-clip" folder="clips" onCaptured={(ref) => add(ref)} />}
    </fieldset>
  );
}

function swap<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

function RowButton({ label, tone, children, ...rest }: { label: string; tone?: "red"; children: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`min-h-11 rounded px-2 text-sm transition-colors disabled:opacity-40 ${tone === "red" ? "text-red" : "text-soft hover:text-ink"}`}
      {...rest}
    >
      {children}
    </button>
  );
}

function Preview({ src }: { src: string }) {
  if (isPendingRef(src)) return <Waiting src={src} />;
  if (isClip(src)) {
    return <video src={resolveLoopClipSrc(src)} muted playsInline preload="metadata" className="h-24 w-24 shrink-0 rounded bg-n-900 object-cover" />;
  }
  const url = mediaSrc(src, { width: 240 });
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" className="h-24 w-24 shrink-0 rounded bg-raise object-cover" />
  ) : (
    <span className="flex h-24 w-24 shrink-0 items-center rounded border border-dashed border-line-strong p-2 text-xs text-soft">No preview</span>
  );
}

function Waiting({ src }: { src: string }) {
  const { entry } = usePendingPhoto(src);
  return (
    <div className="w-36 shrink-0">
      {entry?.kind === "loop-clip" ? <PendingClip clipRef={src} /> : <PendingPhoto photoRef={src} />}
    </div>
  );
}
