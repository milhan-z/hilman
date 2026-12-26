import { cn } from "@/lib/utils";

/**
 * The wall's place on the page. A square on a phone, so that a hand fits and
 * what it is stands on the same screen; on a laptop as tall as the screen lets
 * it be, with the line under it still in sight.
 */
export const WALL_SHAPE =
  "relative aspect-square overflow-hidden rounded-md border border-line-strong bg-raise sm:aspect-video lg:aspect-auto lg:h-[clamp(24rem,calc(100svh-19.5rem),44rem)]";

/**
 * The wall before it wakes up, and all there is of it in a browser that
 * cannot draw it: a hand resting on it, exactly where the real one waits.
 */
export function WallStill() {
  return (
    <>
      <Still theme="dark" className="[[data-theme=light]_&]:hidden" />
      <Still theme="light" className="hidden [[data-theme=light]_&]:block" />
    </>
  );
}

function Still({ theme, className }: { theme: "dark" | "light"; className: string }) {
  return (
    <picture className={cn("absolute inset-0", className)}>
      <source media="(min-width: 1024px)" srcSet={`/lab/wall-${theme}-wide.webp`} width={1280} height={514} />
      <source media="(min-width: 640px)" srcSet={`/lab/wall-${theme}.webp`} width={1200} height={675} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/lab/wall-${theme}-tall.webp`} width={640} height={800} alt="" className="h-full w-full object-cover" />
    </picture>
  );
}

/** Holds the place of the wall and of the line under it while the code loads. */
export function WallLoading() {
  return (
    <div>
      <div className={WALL_SHAPE}><WallStill /></div>
      <div className="mt-3 min-h-11" />
    </div>
  );
}
