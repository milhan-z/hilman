"use client";

import { cn } from "@/lib/utils";
import { GrowingText, type GrowingTextProps } from "./growing-text";
import type { ReactNode } from "react";

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-sm text-soft">{hint}</span>}
    </label>
  );
}

/**
 * min-h-12 is the studio's floor for anything you tap. Apple asks for 44pt;
 * the bottom tabs and the PIN keypad already sit at 48px, so 48 is the number
 * the whole studio uses rather than two different "big enough"s.
 *
 * text-base matters as much: iOS zooms the page when you focus an input whose
 * text is under 16px, and a form that jumps on every field is unusable.
 */
export const inputCls =
  "w-full min-h-12 rounded border border-line bg-raise px-3.5 py-2.5 text-base text-ink outline-none transition-colors placeholder:text-faint focus:border-pen disabled:opacity-50";

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(inputCls, props.className)} />;
}

/** Longer text in a form: as tall as what is in it, and never less than `rows` lines. */
export function LongText({ rows = 2, ...props }: Omit<GrowingTextProps, "boxed"> & { rows?: number }) {
  return <GrowingText {...props} boxed style={{ minHeight: `calc(${rows}lh + 1.25rem + 2px)` }} />;
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn(inputCls, "leading-relaxed", props.className)} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn(inputCls, props.className)} />;
}

export function CheckRow({
  label,
  ...props
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-2.5 text-sm">
      <input type="checkbox" {...props} className="h-5 w-5 accent-[var(--pen)]" />
      {label}
    </label>
  );
}
