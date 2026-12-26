import Link from "next/link";
import { currentYear } from "@/lib/dates";
import type { Settings } from "@/lib/types";

/**
 * The last lines of every page: whose notebook this was, the way to its other
 * parts, and Hilman elsewhere. Two rows, because the page above has just said
 * the rest. On a phone it used to be a screen and a half of the menu again.
 */
export function SiteFooter({ settings, blurb, based }: { settings: Settings; blurb?: string; based?: string }) {
  const link = "inline-flex min-h-11 items-center px-2.5 text-sm text-soft underline-offset-4 transition-colors hover:text-pen hover:underline";
  return (
    <footer className="mt-[var(--site-gap)] border-t border-line-strong">
      <div className="mx-auto max-w-wide px-5 py-4 sm:px-8 sm:py-8 lg:px-12">
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-2">
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-display text-2xl font-bold">Hilman<span className="text-pen">.</span></span>
            <span className="font-hand text-xl text-soft">Thanks for stopping by.</span>
          </p>
          <nav aria-label="Site index" className="-mx-2.5 flex flex-wrap">
            {settings.nav.map((item) => (
              <Link key={item.href} href={item.href} className={link}>{item.label}</Link>
            ))}
          </nav>
        </div>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-10 border-t border-line pt-1 text-sm text-soft sm:mt-4 sm:pt-4">
          <p className="py-2.5 max-sm:pb-0 max-sm:text-2xs">{[`© ${currentYear()} Hilman`, blurb, based].filter(Boolean).join(" · ")}</p>
          <div className="-mx-2.5 flex flex-wrap">
            {/* Only real accounts, from Studio → Settings. */}
            {settings.socials.map((social) => (
              <a key={social.label} href={social.url} target="_blank" rel="noopener noreferrer" className={link}>
                {social.label}<span className="sr-only"> (opens in a new tab)</span>
              </a>
            ))}
            <Link href="/admin" className={link}>Studio</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
