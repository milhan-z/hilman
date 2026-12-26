import type { ReactNode } from "react";
import { Kicker } from "./ui";

/**
 * The top of an index page: what it is called, a few words by hand, and a
 * line or two about it.
 *
 * It is kept low on purpose. Somebody opens Works to see the works, so the
 * name and the handwriting share one line, and what is on the page starts on
 * the first screen.
 */
export function PageTop({ title, aside, pen, children }: { title: string; aside: string; /** A stroke drawn under or around the title. */ pen?: ReactNode; children?: ReactNode }) {
  return (
    <header className="grid gap-x-12 gap-y-3 sm:gap-y-5 lg:grid-cols-[auto_minmax(0,44rem)] lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 sm:gap-x-8">
        <div className="relative inline-block">
          <h1 className="font-display text-4xl font-bold leading-tight tracking-tight">{title}</h1>
          {pen}
        </div>
        <Kicker>{aside}</Kicker>
      </div>
      {children && <div className="space-y-1 text-pretty text-base text-soft max-sm:space-y-2">{children}</div>}
    </header>
  );
}
