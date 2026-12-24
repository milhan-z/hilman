"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { QuickCreateSheet } from "./mobile/quick-create-sheet";
import {
  PRIMARY_DESTINATIONS,
  SECONDARY_DESTINATIONS,
  isDestinationActive,
} from "@/lib/studio-nav";
import { StudioIcon } from "./studio-icon";
import { cn } from "@/lib/utils";
import { useUnreadMessages } from "./use-unread-messages";

/**
 * The studio's navigation, as a desktop rail.
 *
 * This is the same navigation as the phone's bottom tab bar, not a second one.
 * Both read lib/studio-nav.ts, so the destinations, their names and their
 * order are decided in one place; what differs here is only the shape a wide
 * screen can afford — a vertical rail with room for labels, and the secondary
 * destinations listed under a rule instead of behind a "More" sheet.
 *
 * Three things changed when the two lists were merged, all of them cases where
 * the desktop had quietly drifted into being a different product:
 *
 *   `/admin` was called "Dashboard" here and "Home" on the phone. It is Home.
 *   It is the same screen, and the word "Dashboard" is a promise about stat
 *   cards that the screen stopped making some time ago.
 *
 *   There was no way to create anything from this rail. The ✛ in the middle of
 *   the tab bar is the studio's create affordance, and Quick note only existed
 *   behind it — so on a laptop that flow was reachable from exactly one screen.
 *   The rail now opens the same sheet.
 *
 *   "Media"/"Media library" and "Taxonomy"/"Tags & categories" were two names
 *   for two screens each. One name now.
 */

const rowClass = (active: boolean) =>
  cn(
    "flex min-h-11 items-center gap-3 whitespace-nowrap rounded px-3 text-sm font-medium",
    "transition-colors",
    // The one yellow thing on a screen is the thing to press. Where you are is
    // said with ink instead.
    active ? "bg-raise font-semibold text-ink" : "text-soft hover:bg-card-hover hover:text-ink"
  );

export function AdminNav() {
  const pathname = usePathname();
  const [creating, setCreating] = useState(false);
  const unread = useUnreadMessages();

  return (
    <>
      <nav aria-label="Studio" className="flex flex-col gap-1 px-3 pb-5">
        {/* ⌘K — the fast path. The tab bar offers the same thing inside More. */}
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("hilman:cmdk"))}
          className="mb-2 flex min-h-10 items-center justify-between gap-3 rounded border border-line-strong px-3 text-sm text-faint transition-colors hover:border-pen hover:text-pen"
        >
          <span className="flex items-center gap-2.5">
            <StudioIcon name="search" size={16} />
            Search
          </span>
          <kbd className="rounded border border-line px-1.5 py-0.5 font-mono text-2xs">⌘K</kbd>
        </button>

        {PRIMARY_DESTINATIONS.map((destination) => {
          const active = isDestinationActive(destination.href, pathname);
          return (
            <Link key={destination.href} href={destination.href} className={rowClass(active)}>
              <StudioIcon name={destination.icon} size={18} className={active ? "shrink-0 text-pen" : "shrink-0"} />
              <span>{destination.label}</span>
            </Link>
          );
        })}

        {/* The rail's ✛. Same sheet, same four choices, same results as the
            one in the middle of the phone's tab bar. */}
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="mt-1 flex min-h-11 items-center gap-3 rounded border border-line-strong px-3 text-sm font-medium text-ink transition-colors hover:border-pen"
        >
          <StudioIcon name="plus" size={18} />
          New
        </button>

        <hr className="my-3 border-line" />

        {SECONDARY_DESTINATIONS.map((destination) => {
          const active = isDestinationActive(destination.href, pathname);
          return (
            <Link key={destination.href} href={destination.href} className={rowClass(active)}>
              <StudioIcon name={destination.icon} size={18} className={active ? "shrink-0 text-pen" : "shrink-0"} />
              <span>{destination.label}</span>
              {destination.id === "messages" && unread > 0 && (
                <span className={cn("ml-auto rounded-full px-2 text-xs font-semibold leading-5 tnum", "bg-hl text-hl-ink")}>
                  {unread}<span className="sr-only"> new</span>
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <QuickCreateSheet open={creating} onClose={() => setCreating(false)} />
    </>
  );
}
