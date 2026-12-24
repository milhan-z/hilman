"use client";

import { useState } from "react";
import { extractYouTubeId } from "@/lib/embed";

/**
 * YouTube has no large still for a small or old upload, and does not say so:
 * it answers with a grey picture 120 pixels wide.
 */
export const isMissingStill = (width: number): boolean => width > 0 && width <= 120;

/**
 * Lite YouTube embed — renders only a thumbnail + play button until clicked,
 * keeping the iframe (and ~1MB of YouTube JS) off the critical path.
 * Accepts a bare id, a watch/share URL, or a pasted <iframe> snippet.
 */
export function YouTubeFacade({ youtubeId, caption }: { youtubeId: string; caption?: string }) {
  const [playing, setPlaying] = useState(false);
  const [still, setStill] = useState<"maxresdefault" | "hqdefault">("maxresdefault");
  const id = extractYouTubeId(youtubeId);
  const check = (img: HTMLImageElement | null) => {
    if (img?.complete && isMissingStill(img.naturalWidth)) setStill("hqdefault");
  };

  return (
    <figure>
      <div className="relative aspect-video overflow-hidden rounded-md border border-line bg-black">
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
            title={caption || "YouTube video"}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="absolute inset-0 h-full w-full"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`Play video${caption ? `: ${caption}` : ""}`}
            className="group absolute inset-0 h-full w-full"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              // Asked twice: it can have arrived before the page came alive.
              ref={check}
              onLoad={(event) => check(event.currentTarget)}
              src={`https://i.ytimg.com/vi/${id}/${still}.jpg`}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover opacity-90 transition-opacity duration-base group-hover:opacity-100"
            />
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-paper shadow-lift transition-transform duration-base ease-out group-hover:scale-110">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="var(--pen)" aria-hidden>
                  <path d="M8 5.5v13l11-6.5z" />
                </svg>
              </span>
            </span>
          </button>
        )}
      </div>
      {caption && (
        <figcaption className="mt-2.5 font-hand text-xl leading-snug text-soft">{caption}</figcaption>
      )}
    </figure>
  );
}
