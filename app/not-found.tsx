import type { Metadata } from "next";
import Link from "next/link";
import { PenDrawing } from "@/components/bits/pen-drawing";
import { DEFAULT_SETTINGS } from "@/lib/types";

export const metadata: Metadata = { title: "Page not found" };

/**
 * The page for a URL the notebook does not have.
 *
 * It renders outside the site layout: there is no header or footer here, so
 * the way back and the main pages are on it. Somebody who followed an old link
 * to a project usually wants the projects, not Home.
 *
 * Next renders this file in two ways. For a URL with no route at all it is
 * the page itself, and gets a page's props. But a finished copy of it is also
 * sent inside every other page, ready for the moment that page calls
 * notFound(), and whatever is in that copy every visitor downloads. So the
 * drawing is only there where this is the page; a missing work or journal
 * entry gets the same words without it.
 */
export default function NotFound({ params }: { params?: Promise<unknown> }) {
  const isPage = params !== undefined;
  return (
    <main id="main" data-site="" className="lost text-base">
      <div>
        <p className="font-hand text-xl sm:text-2xl">404, page not found</p>
        <h1 className="mt-1 max-w-[11ch] font-display text-4xl font-semibold leading-[1.02] tracking-[-0.03em] text-balance sm:mt-3 sm:text-[clamp(2.75rem,8vw,5.75rem)]">I can’t find that page.</h1>
        <p className="mt-3 max-w-md leading-relaxed text-pretty sm:mt-6 sm:text-lg">
          I went through the whole drawer. Maybe there’s a typo in the address, or I took the page out. Everything else is still where it was.
        </p>
        <Link href="/" className="lost-back">Back to the first page</Link>
        <nav aria-label="Other pages" className="mt-3 sm:mt-6">
          <ul className="-ml-3 flex flex-wrap">
            {DEFAULT_SETTINGS.nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="inline-flex min-h-11 items-center px-3 font-medium underline decoration-2 underline-offset-4">{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      {isPage && <PenDrawing name="drawer" trigger="load" className="lost-drawing" />}
    </main>
  );
}
