import { Button } from "./ui";

/**
 * Shown when a page could not read its content.
 *
 * The point of this component is separation: "nothing has been published yet"
 * and "this could not be read" used to look identical, an empty grid, which
 * made a broken database read as an empty portfolio.
 */
export function ContentUnavailable({
  what = "this page",
  compact = false,
}: {
  what?: string;
  detail?: string;
  compact?: boolean;
}) {
  return (
    <div
      role="alert"
      className={`rounded-lg border border-dashed border-red bg-red-soft text-center ${
        compact ? "p-6 sm:p-8" : "p-6 sm:p-12"
      }`}
    >
      <p className="font-hand text-xl text-red">Something broke</p>
      <p className="mt-1 font-display text-xl font-semibold tracking-tight">I couldn’t load {what}.</p>
      <p className="mx-auto mt-2 max-w-md text-soft">It’s on my side, and nothing is lost. Try again, or come back in a minute.</p>
      {!compact && (
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button href="/">Back to the first page</Button>
          <Button href="/connect" variant="ghost">
            Tell me it’s broken
          </Button>
        </div>
      )}
    </div>
  );
}

/** Full-page version, for when the whole route failed rather than one section. */
export function ContentUnavailablePage({ what, detail }: { what?: string; detail?: string }) {
  return (
    <div className="mx-auto max-w-prose px-5 py-10 sm:px-8 sm:py-20">
      <ContentUnavailable what={what} detail={detail} />
    </div>
  );
}
