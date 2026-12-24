"use client";

import { useEffect, useRef, useState } from "react";

export interface StoryClip {
  src: string;
  poster?: string;
}

/** Where the sheets change from a phone's shape to a desk's (story.css). */
const NARROW = "(max-width: 1023px)";

/**
 * The clip on Home's yellow sheet.
 *
 * It plays once, by itself, when it is properly on screen, and then rests on
 * its last frame. Not a loop: this notebook has no picture that keeps moving
 * while somebody is trying to read beside it. The button pauses it and plays
 * it again.
 *
 * Until it is near there is only the still, because a browser starts asking
 * for a clip's bytes as soon as a <video> exists. With reduced motion nothing
 * starts by itself and the button plays it. If the clip cannot be loaded the
 * still stays, and the button goes.
 *
 * `tall` is the same film cut for a phone, when there is one.
 */
export function StoryFilm({ wide, tall, label }: { wide: StoryClip; tall?: StoryClip; label: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [clip, setClip] = useState<StoryClip | null>(null);
  const [state, setState] = useState<"ready" | "playing" | "paused" | "seen" | "failed">("ready");

  useEffect(() => {
    const node = frame.current;
    const load = () => setClip(tall && window.matchMedia(NARROW).matches ? tall : wide);
    if (!node || typeof IntersectionObserver === "undefined") {
      load();
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        load();
      },
      { rootMargin: "80% 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
    // The clip is chosen once, when it is first needed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const node = frame.current;
    if (!clip || !node || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.75) return;
        observer.disconnect();
        void video.current?.play().catch(() => {});
      },
      { threshold: 0.75 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [clip]);

  function press() {
    const node = video.current;
    if (!node) return;
    if (state === "playing") return node.pause();
    if (state !== "paused") node.currentTime = 0;
    void node.play().catch(() => {});
  }

  return (
    <div ref={frame} className="story-screenframe" data-tall={tall ? "" : undefined}>
      {clip && state !== "failed" ? (
        <video
          ref={video}
          src={clip.src}
          poster={clip.poster}
          muted
          playsInline
          preload="auto"
          aria-label={label || undefined}
          onPlay={() => setState("playing")}
          onPause={(event) => !event.currentTarget.ended && setState("paused")}
          onEnded={() => setState("seen")}
          onError={() => setState("failed")}
        />
      ) : (
        wide.poster && (
          <picture>
            {tall?.poster && <source media={NARROW} srcSet={tall.poster} />}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={wide.poster} alt={label} loading="lazy" />
          </picture>
        )
      )}
      {/* Always there while there is a clip: a button that leaves while it
          has the focus takes the focus with it. */}
      {clip && state !== "failed" && (
        <button type="button" onClick={press} className="story-replay">
          {state === "playing" ? "Pause" : state === "seen" ? "Play it again" : "Play it"}
        </button>
      )}
    </div>
  );
}
