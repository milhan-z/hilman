"use client";

import { useState } from "react";
import Link from "next/link";
import { MobileSheet } from "../mobile-sheet";
import { StudioIcon, type StudioIconName } from "../studio-icon";
import { cn } from "@/lib/utils";

/**
 * The ••• menu, as a sheet.
 *
 * One list of full-width rows rather than a floating popover: a popover has to
 * be positioned against a 32px button near the top of a phone screen, which is
 * the one place a thumb cannot comfortably reach.
 *
 * Destructive items arm themselves in place instead of opening a second
 * dialog. window.confirm() on iOS is a system alert that steals the sheet's
 * focus and looks nothing like the rest of the studio, and "are you sure"
 * stacked on "are you sure" is how people learn to tap through both.
 */

export interface ActionItem {
  id: string;
  label: string;
  /** An external or internal address instead of a callback. */
  href?: string;
  external?: boolean;
  onSelect?: () => void;
  tone?: "default" | "danger";
  /** Shown under the label — why this is here, or what it will do. */
  detail?: string;
  disabled?: boolean;
  /** Arms in place and asks once. Only meaningful with onSelect. */
  confirm?: string;
  icon?: StudioIconName;
}

/* One list with hairlines. Each row used to be a framed box of its own, and
   seven boxes are seven things to look at before the first word is read. */
const ROW =
  "flex min-h-[52px] w-full items-center gap-3 py-2 text-left text-base transition-colors duration-[120ms] hover:text-pen active:bg-card-hover";

export function ActionSheet({
  open,
  onClose,
  title,
  subtitle,
  items,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  items: ActionItem[];
}) {
  const [arming, setArming] = useState<string | null>(null);

  const close = () => {
    setArming(null);
    onClose();
  };

  return (
    <MobileSheet open={open} onClose={close} title={title} subtitle={subtitle}>
      <ul className="divide-y divide-line">
        {items.map((item) => {
          const danger = item.tone === "danger";
          const armed = arming === item.id;

          if (item.href) {
            const className = cn(ROW, "text-ink");
            return (
              <li key={item.id}>
                {item.external ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={close}
                    className={className}
                  >
                    <Label item={item} />
                    <span aria-hidden className="shrink-0 text-soft">↗</span>
                  </a>
                ) : (
                  <Link href={item.href} onClick={close} className={className}>
                    <Label item={item} />
                  </Link>
                )}
              </li>
            );
          }

          if (armed) {
            return (
              <li key={item.id} className="py-3">
                <p className="text-sm font-semibold text-red">{item.confirm}</p>
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setArming(null)}
                    className="min-h-12 rounded-md border border-line-strong text-sm font-semibold text-ink"
                  >
                    Keep it
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      item.onSelect?.();
                      close();
                    }}
                    className="min-h-12 rounded-md bg-red text-sm font-semibold text-red-ink"
                  >
                    {item.label}
                  </button>
                </div>
              </li>
            );
          }

          return (
            <li key={item.id}>
              <button
                type="button"
                disabled={item.disabled}
                onClick={() => {
                  if (item.confirm) {
                    setArming(item.id);
                    return;
                  }
                  item.onSelect?.();
                  close();
                }}
                className={cn(
                  ROW,
                  "disabled:pointer-events-none disabled:opacity-40",
                  danger ? "text-red hover:text-red" : "text-ink"
                )}
              >
                <Label item={item} />
              </button>
            </li>
          );
        })}
      </ul>
    </MobileSheet>
  );
}

function Label({ item }: { item: ActionItem }) {
  return (
    <>
      {item.icon && <StudioIcon name={item.icon} className="shrink-0 text-soft" />}
      <span className="min-w-0 flex-1">
        <span className="block">{item.label}</span>
        {item.detail && <span className="block text-sm text-soft">{item.detail}</span>}
      </span>
    </>
  );
}

/** The trigger these sheets hang off, at a size a thumb can actually hit. */
export function MoreButton({
  onClick,
  label = "More actions",
  className,
}: {
  onClick: () => void;
  label?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "flex min-h-12 min-w-12 items-center justify-center rounded-md text-soft transition-colors hover:text-ink",
        className
      )}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <circle cx="5" cy="12" r="1.8" />
        <circle cx="12" cy="12" r="1.8" />
        <circle cx="19" cy="12" r="1.8" />
      </svg>
    </button>
  );
}
