"use client";

import { useState } from "react";
import { TextInput } from "./fields";
import { useOptionalMediaSelector } from "./media-library-context";
import { PendingPhoto } from "./pending-media";
import { mediaSrc } from "@/lib/cloudinary";
import { isPendingRef } from "@/lib/studio-media-refs";
import { releaseIfUnreferenced } from "@/lib/studio-local/media-release";
import { cn } from "@/lib/utils";

/**
 * One photo in a form: what it looks like, and what can be done with it.
 *
 * There were three of these, and the largest of them put a preview, a camera
 * tile, a photos tile and a library button in every form that wanted one
 * picture. A project wants two, so its details were three screens long. The
 * picture is the button now, and the sheet it opens has the camera, the
 * photos and the library in it.
 */
export function MediaField({
  label,
  hint,
  value,
  onChange,
  kind = "image",
  className,
}: {
  label: string;
  hint?: string;
  value: string;
  /** With the description the library already has for it, when it has one. */
  onChange: (value: string, alt?: string) => void;
  kind?: "image" | "file";
  className?: string;
}) {
  const selector = useOptionalMediaSelector();
  const [typing, setTyping] = useState(false);
  const pending = isPendingRef(value);
  const file = kind === "file";
  const src = pending || file ? null : mediaSrc(value, { width: 480 });
  const noun = file ? "file" : "photo";

  const choose = () => selector?.openSelector((ref, alt) => onChange(ref, alt), { kind, title: value ? `Change the ${noun}` : `Choose a ${noun}` });
  const remove = () => {
    // Released only if no queued save still names it; see media-release.ts.
    if (pending) void releaseIfUnreferenced(value);
    onChange("");
  };
  const quiet = "min-h-11 text-sm underline decoration-line-strong underline-offset-4 transition-colors";

  return (
    <fieldset className={cn("min-w-0", className)}>
      <legend className="mb-1.5 text-sm font-medium text-ink">{label}</legend>

      {pending && !file ? (
        <PendingPhoto photoRef={value} />
      ) : (
        <button
          type="button"
          onClick={choose}
          aria-label={value ? `Change: ${label}` : `Choose a ${noun}: ${label}`}
          className={cn(
            "flex w-full max-w-60 items-center justify-center overflow-hidden rounded-md border text-sm transition-colors hover:border-pen",
            // An empty place for a picture needs to be seen, not to be the size of one.
            file ? "min-h-12 px-3" : value ? "aspect-[4/3]" : "min-h-20",
            value ? "border-line bg-raise text-ink" : "border-dashed border-line-strong text-soft"
          )}
        >
          {src ? (
            // A preview at a fixed width from the CDN, or a file of the site's own.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="truncate">{value ? value.split("/").pop() : `Choose a ${noun}`}</span>
          )}
        </button>
      )}

      <div className="flex flex-wrap gap-x-4">
        {value && (
          <>
            {!pending && <button type="button" onClick={choose} className={cn(quiet, "text-soft hover:text-ink")}>Change</button>}
            <button type="button" onClick={remove} className={cn(quiet, "text-soft hover:text-red")}>Remove</button>
          </>
        )}
        {!typing && !pending && !value && (
          <button type="button" onClick={() => setTyping(true)} className={cn(quiet, "text-soft hover:text-ink")}>Use a link instead</button>
        )}
      </div>

      {typing && (
        <TextInput
          aria-label={`${label}: address`}
          value={pending ? "" : value}
          placeholder="https://… or a Cloudinary id"
          onChange={(event) => onChange(event.target.value)}
          className="mt-1"
        />
      )}
      {hint && <p className="mt-1 text-sm text-soft">{hint}</p>}
    </fieldset>
  );
}
