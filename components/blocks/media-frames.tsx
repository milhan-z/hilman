import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/**
 * Frames that put media in a context.
 *
 * A screenshot of a website reads as a website when it has a window around it,
 * and as a rectangle when it does not. That is the whole job of this file: two
 * small wrappers that say "this was on the web" and "this was on a phone",
 * shared by the image block and the loop clip so the two never drift into
 * having slightly different windows.
 *
 * They know nothing about where the media came from — no Cloudinary, no R2, no
 * pending uploads, no publishing. They take children and draw a border around
 * them. That is deliberate: the moment a frame knows about a storage provider
 * it stops being reusable by the other block.
 *
 * Neither copies a product. A window or a phone that is recognisably somebody
 * else's dates as soon as the next one comes out, and puts their design in the
 * middle of this portfolio.
 */

/**
 * A minimal browser window: a title bar with three dots and an address strip.
 *
 * Not Safari, not Chrome, not a recognisable anything — the dots are the
 * universal shorthand and the strip is a grey rounded rectangle.
 */
export function BrowserFrame({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-line bg-raise shadow-card",
        className
      )}
    >
      <div className="flex items-center gap-2 border-b border-line bg-surface px-3 py-2">
        <span aria-hidden className="flex shrink-0 gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
          <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
          <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
        </span>
        <span aria-hidden className="ml-1 h-[1.15rem] flex-1 rounded bg-line" />
      </div>
      <div className="bg-black">{children}</div>
    </div>
  );
}

/** Three on one side and one on the other, where a hand would find them. */
const BUTTONS = [
  "-left-[3px] top-[17%] h-[4%]",
  "-left-[3px] top-[24%] h-[8%]",
  "-left-[3px] top-[34%] h-[8%]",
  "-right-[3px] top-[27%] h-[12%]",
];

/**
 * A phone, seen straight from the front.
 *
 * Hilman asked for phones that look like phones instead of a rounded box, and
 * for the screen to stay the thing you look at. So there is a metal rim, an
 * even black edge, buttons on the sides and a hole for the camera, all of it
 * thin, and it stands upright: a phone lying at an angle hides its screen.
 *
 * Constrained to a sensible reading width rather than stretched to the
 * content column. A phone screenshot blown up to 860px wide stops looking
 * like a phone and starts looking like a mistake.
 *
 * The parts are drawn in app/globals.css. They let every tap through to what
 * is on the screen.
 */
export function PhoneFrame({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative mx-auto w-full max-w-[280px]", className)}>
      {BUTTONS.map((place) => (
        <span
          key={place}
          aria-hidden
          className={cn("phone-button pointer-events-none absolute w-[6px] rounded-[2px]", place)}
        />
      ))}
      <div className="phone-rim relative rounded-[2.75rem] p-[3px] shadow-lift">
        <div className="rounded-[2.56rem] bg-black p-[7px]">
          <div className="relative isolate overflow-hidden rounded-[2.12rem] bg-black">
            {children}
            <span
              aria-hidden
              className="phone-camera pointer-events-none absolute left-1/2 top-[9px] z-10 h-[11px] w-[11px] -translate-x-1/2 rounded-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
