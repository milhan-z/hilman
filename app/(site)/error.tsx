"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui";

/**
 * Shown when a page could not read its content. This exists so a broken
 * database never gets mistaken for an empty site: "nothing here yet" and
 * "this could not be read" must not look the same.
 *
 * "Try again" calls `retry`, not `reset`. In this version of Next.js `reset`
 * only re-renders what the browser already has — the same failed answer — so
 * the button could never succeed; `retry` fetches the page from the server
 * again, which is the whole point of offering it after a failed read.
 */
export default function SiteError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("[site] render failed:", error.message, error.digest ?? "");
  }, [error]);

  return (
    <div className="mx-auto max-w-prose px-5 py-12 sm:px-8 sm:py-24">
      <p className="font-hand text-xl text-red">Something broke</p>
      <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight sm:mt-3 sm:text-4xl">
        This page didn’t load.
      </h1>
      <p className="mt-3 leading-relaxed text-soft sm:mt-4 sm:text-lg">
        It’s on my side, and nothing is lost. Try again, or come back in a minute.
      </p>
      {error.digest && (
        <p className="mt-3 text-xs text-faint tnum">Reference: {error.digest}</p>
      )}
      <div className="mt-6 flex flex-wrap gap-3 sm:mt-8">
        <button
          onClick={() => retry()}
          className="rounded bg-hl px-5 py-2.5 text-sm font-semibold text-hl-ink transition-opacity hover:opacity-90"
        >
          Try again
        </button>
        <Button href="/" variant="ghost">
          Back to the first page
        </Button>
      </div>
    </div>
  );
}
