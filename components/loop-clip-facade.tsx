"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserFrame, PhoneFrame } from "./blocks/media-frames";
import { useReducedMotion } from "./use-reduced-motion";
import { cn } from "@/lib/utils";
import type { LoopClipLayout } from "@/lib/media-layouts";
import { resolveLoopClipSrc } from "@/lib/loop-clip";

/**
 * A Loop Clip, mounted only once it is close to being seen.
 *
 * There is no `loading="lazy"` for `<video>` the way there is for `<img>`. An
 * autoplaying, muted, looping clip in the DOM starts asking for bytes the
 * moment the browser parses the tag — so a case study with six of them would
 * otherwise open six video connections before a visitor has scrolled past the
 * first one, which is exactly the bandwidth problem this block exists to
 * avoid (see the file comment in lib/studio-local/clip-check.ts: the whole
 * point of a muted, looping MP4 over a GIF is that it is *lighter*, and
 * loading eight of them at once throws that away).
 *
 * So the `<video>` element itself does not exist until an IntersectionObserver
 * says the clip is within about one screen height of the viewport, mirroring
 * `<YouTubeFacade />`'s click-to-mount for the same reason: keep the heavy
 * element off the critical path until there is a real chance it gets watched.
 * `aspect-video` on both the placeholder and the mounted clip is the same
 * simplification `<YouTubeFacade />` already makes — most clips captured for
 * a case study are landscape UI recordings, and a fixed box means nothing
 * jumps when the real element mounts.
 *
 * It loops for as long as it is on the page, so it comes with a way to stop
 * it: somebody reading the paragraph beside it should not have to scroll the
 * picture away first. With reduced motion it waits, and the same button
 * plays it.
 */
export function LoopClipFacade({
  src,
  caption,
  label,
  fit = "cover",
  layout = "default",
}: {
  src: string;
  caption?: string;
  /** What is in it, for a clip that has its words beside it instead of a caption. */
  label?: string;
  fit?: "cover" | "contain";
  /** Presentation only. It never changes how the clip plays or when it mounts. */
  layout?: LoopClipLayout;
}) {
  const [visible, setVisible] = useState(false);
  const [playing, setPlaying] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  /** It shows one picture and has not been played yet. */
  const still = useRef(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (visible) return;
    const node = boxRef.current;
    if (!node) return;

    if (typeof IntersectionObserver === "undefined") {
      // No observer support: show it rather than never show it.
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  /**
   * The clip itself, identical in every presentation.
   *
   * The observer ref, the mount gate and every video attribute live here and
   * not in the branches below, so a presentation can change what is drawn
   * around a clip and cannot change how it plays or when it loads.
   */
  const resolvedSrc = resolveLoopClipSrc(src);

  function toggle() {
    const node = videoRef.current;
    if (!node) return;
    if (!node.paused) return node.pause();
    if (still.current) node.currentTime = 0;
    still.current = false;
    void node.play().catch(() => {});
  }

  const screen = (aspect: string) => (
    <div ref={boxRef} className={cn("relative overflow-hidden bg-black", aspect)}>
      {visible && (
        <>
          <video
            ref={videoRef}
            src={resolvedSrc}
            autoPlay={!reduced}
            muted
            loop
            playsInline
            preload="metadata"
            aria-label={caption || label || undefined}
            // With less motion a clip waits to be asked. Its first picture
            // is often an empty page or the dark, so it waits further on.
            onLoadedMetadata={(event) => {
              if (!reduced) return;
              still.current = true;
              event.currentTarget.currentTime = event.currentTarget.duration * 0.6;
            }}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            className={cn(
              "absolute inset-0 h-full w-full",
              fit === "contain" ? "object-contain" : "object-cover"
            )}
          />
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause this clip" : "Play this clip"}
            className="absolute bottom-2 right-2 flex h-11 w-11 items-center justify-center rounded-md border border-white/30 bg-black/70 text-white transition-colors hover:bg-black"
          >
            <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              {playing ? <path d="M7 5h4v14H7zM13 5h4v14h-4z" /> : <path d="M8 5v14l11-7z" />}
            </svg>
          </button>
        </>
      )}
    </div>
  );

  if (layout === "browser") {
    return (
      <figure className="!max-w-none">
        <BrowserFrame>{screen("aspect-video")}</BrowserFrame>
        {caption && <figcaption className="mt-2.5 font-hand text-xl leading-snug text-soft">{caption}</figcaption>}
      </figure>
    );
  }

  if (layout === "phone") {
    return (
      <figure className="!max-w-none">
        {/* The shape of the screens people have now: a recording from one of
            them fills it, and nothing of it is cut off. */}
        <PhoneFrame>{screen("aspect-[9/19.5]")}</PhoneFrame>
        {caption && (
          <figcaption className="mt-2.5 text-center font-hand text-xl leading-snug text-soft">{caption}</figcaption>
        )}
      </figure>
    );
  }

  if (layout === "floating") {
    return (
      <figure className="!max-w-none">
        <div
          className={cn(
            "overflow-hidden rounded-lg border border-line shadow-lift",
            // One settle as it comes into view, driven by the same flag that
            // mounts the video — no library, and nothing that keeps moving
            // afterwards. Reduced motion gets the final state immediately.
            "transition-[transform,opacity] duration-500 ease-out motion-reduce:transition-none",
            visible ? "translate-y-0 scale-100 opacity-100" : "translate-y-2 scale-[0.98] opacity-0",
            "motion-reduce:translate-y-0 motion-reduce:scale-100 motion-reduce:opacity-100"
          )}
        >
          {screen("aspect-video")}
        </div>
        {caption && <figcaption className="mt-2.5 font-hand text-xl leading-snug text-soft">{caption}</figcaption>}
      </figure>
    );
  }

  return (
    <figure className="!max-w-none">
      <div className="overflow-hidden rounded-md border border-line">
        {screen("aspect-video")}
      </div>
      {caption && <figcaption className="mt-2.5 font-hand text-xl leading-snug text-soft">{caption}</figcaption>}
    </figure>
  );
}
