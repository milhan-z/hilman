"use client";

import { useEffect, useRef, useState } from "react";
import { StudioIcon } from "./studio-icon";
import { cn } from "@/lib/utils";

/**
 * A list of things that each have a few fields: sheets, roles, ideas, links.
 *
 * Folded, it is a list you can read. One of them opens at a time, and moving
 * or removing it is asked there, where you can see what it is about. Every
 * row used to stand open with three square buttons beside it.
 */
export function FoldingList<Row>({ label, labelHidden = false, hint, itemLabel, rows, onChange, blank, name, detail, problem, empty, children }: {
  label: string;
  /** When the heading above it already says the same. */
  labelHidden?: boolean;
  hint?: string;
  /** "Sheet", "Link": one of them. */
  itemLabel: string;
  rows: Row[];
  onChange: (rows: Row[]) => void;
  blank: () => Row;
  name: (row: Row) => string;
  detail?: (row: Row) => string;
  /** What is wrong with it. Said while it is folded, too, or nobody would know which to open. */
  problem?: (row: Row) => string | null;
  empty: string;
  children: (row: Row, change: (next: Row) => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const [fresh, setFresh] = useState(false);
  const one = itemLabel.toLowerCase();

  const move = (from: number, to: number) => {
    const next = [...rows];
    const [row] = next.splice(from, 1);
    next.splice(to, 0, row);
    onChange(next);
    setOpen(to);
  };

  return (
    <section aria-label={label}>
      {!labelHidden && <h3 className="text-sm font-medium text-ink">{label}</h3>}
      {hint && <p className={cn("text-sm text-soft", !labelHidden && "mt-1")}>{hint}</p>}

      {rows.length === 0 ? (
        <p className="mt-3 border-y border-line py-4 text-sm text-soft">{empty}</p>
      ) : (
        <ol className="mt-3 divide-y divide-line border-y border-line">
          {rows.map((row, index) => (
            <FoldedRow
              key={index}
              name={name(row) || `New ${one}`}
              detail={detail?.(row)}
              problem={problem?.(row) ?? null}
              one={one}
              open={open === index}
              fresh={fresh && open === index}
              onToggle={() => {
                setFresh(false);
                setOpen(open === index ? null : index);
              }}
              onUp={index > 0 ? () => move(index, index - 1) : undefined}
              onDown={index < rows.length - 1 ? () => move(index, index + 1) : undefined}
              onRemove={() => {
                onChange(rows.filter((_, at) => at !== index));
                setOpen(null);
              }}
            >
              {children(row, (next) => onChange(rows.map((other, at) => (at === index ? next : other))))}
            </FoldedRow>
          ))}
        </ol>
      )}

      <button
        type="button"
        onClick={() => {
          onChange([...rows, blank()]);
          setFresh(true);
          setOpen(rows.length);
        }}
        className="-ml-2 mt-1 flex min-h-12 items-center gap-2 rounded-md px-2 text-sm font-medium text-ink transition-colors hover:text-pen"
      >
        <StudioIcon name="plus" size={18} />
        Add {/^[aeiou]/.test(one) ? "an" : "a"} {one}
      </button>
    </section>
  );
}

function FoldedRow({ name, detail, problem, one, open, fresh, onToggle, onUp, onDown, onRemove, children }: {
  name: string;
  detail?: string;
  problem: string | null;
  one: string;
  open: boolean;
  fresh: boolean;
  onToggle: () => void;
  onUp?: () => void;
  onDown?: () => void;
  onRemove: () => void;
  children: React.ReactNode;
}) {
  const [asking, setAsking] = useState(false);
  const inside = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) setAsking(false);
    if (fresh) inside.current?.querySelector<HTMLElement>("input, textarea, select")?.focus();
  }, [open, fresh]);

  const quiet = "min-h-12 rounded-md px-3 text-sm text-soft transition-colors hover:text-ink disabled:opacity-40";
  return (
    <li>
      <button type="button" aria-expanded={open} onClick={onToggle} className="flex min-h-14 w-full items-center gap-3 py-2.5 text-left">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-medium">{name}</span>
          {!open && (problem ?? detail) && <span className={cn("block truncate text-sm", problem ? "text-red" : "text-soft")}>{problem ?? detail}</span>}
        </span>
        <Chevron open={open} />
      </button>
      {open && (
        <div ref={inside} className="space-y-5 pb-4 pt-1">
          {children}
          <div className="-mx-3 flex flex-wrap items-center">
            {asking ? (
              <>
                <span className="px-3 text-sm">Remove this {one}?</span>
                <button type="button" onClick={onRemove} className="min-h-12 rounded-md px-3 text-sm font-semibold text-red">Remove</button>
                <button type="button" onClick={() => setAsking(false)} className={quiet}>Keep it</button>
              </>
            ) : (
              <>
                <button type="button" className={quiet} disabled={!onUp} onClick={onUp}>Move up</button>
                <button type="button" className={quiet} disabled={!onDown} onClick={onDown}>Move down</button>
                <button type="button" onClick={() => setAsking(true)} className="ml-auto min-h-12 rounded-md px-3 text-sm text-soft transition-colors hover:text-red">Remove</button>
              </>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

export function Chevron({ open }: { open: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={cn("shrink-0 text-faint transition-transform duration-fast motion-reduce:transition-none", open && "rotate-180")}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
