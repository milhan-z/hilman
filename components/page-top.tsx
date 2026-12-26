import type { ReactNode } from "react";
import { Kicker } from "./ui";

/**
 * The top of an index page: what it is called, a few words by hand, and a
 * line or two about it.
 *
 * It is kept low on purpose. Somebody opens Works to see the works, and on a
 * phone the name and the handwriting share one line, so that what is on the
 * page starts on the first screen.
 */
export function PageTop({ title, aside, pen, children }: { title: string; aside: string; /** A stroke drawn under or around the title. */ pen?: ReactNode; children?: ReactNode }) {
  return (
    <header className="grid gap-x-16 gap-y-3 lg:grid-cols-[auto_minmax(0,36rem)] lg:items-end lg:justify-between">
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 sm:block">
        <Kicker className="max-sm:order-2">{aside}</Kicker>
        <div className="relative inline-block sm:mt-2.5">
          <h1 className="font-display text-4xl font-bold tracking-tight">{title}</h1>
          {pen}
        </div>
      </div>
      {children && <div className="space-y-2 text-pretty text-base text-soft sm:text-[1.0625rem] sm:leading-relaxed">{children}</div>}
    </header>
  );
}
