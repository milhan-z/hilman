"use client";

import { useEffect, useLayoutEffect, useRef, type ComponentProps } from "react";

/**
 * A field as tall as the words in it.
 *
 * On the canvas a field stands in for the text it edits, so it wraps like that
 * text and never scrolls. `field-sizing` does this in CSS where a browser has
 * it, which also gets the height right before any script has run; the
 * measuring below is for the ones that do not, and for a phone being turned.
 */

export interface GrowingTextProps extends Omit<ComponentProps<"textarea">, "value" | "onChange" | "rows"> {
  value: string;
  onChange: (value: string) => void;
  /** Set in more than 16px. The floor for phones in globals.css leaves these alone. */
  large?: boolean;
  /** A title or a name: Return ends it instead of starting a second line. */
  oneLine?: boolean;
  /** Puts the cursor behind the last word as soon as this turns true. */
  focusAtEnd?: boolean;
}

const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function GrowingText({ value, onChange, large, oneLine, focusAtEnd, className = "", onKeyDown, style, ...rest }: GrowingTextProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useBrowserLayoutEffect(() => {
    const field = ref.current;
    if (!field) return;
    const fit = () => {
      field.style.height = "auto";
      // scrollHeight leaves out the borders, and height counts them.
      field.style.height = `${field.scrollHeight + field.offsetHeight - field.clientHeight}px`;
    };
    fit();
    let width = field.clientWidth;
    const watcher = new ResizeObserver(() => {
      // Its own new height reports here as well. Only a new width can rewrap it.
      if (field.clientWidth === width) return;
      width = field.clientWidth;
      fit();
    });
    watcher.observe(field);
    return () => watcher.disconnect();
  }, [value]);

  useEffect(() => {
    const field = ref.current;
    if (!focusAtEnd || !field) return;
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  }, [focusAtEnd]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      data-large={large || undefined}
      enterKeyHint={oneLine ? "done" : undefined}
      onChange={(event) => onChange(oneLine ? event.target.value.replace(/\s*\n\s*/g, " ") : event.target.value)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!oneLine || event.defaultPrevented || event.key !== "Enter" || event.nativeEvent.isComposing) return;
        event.preventDefault();
        event.currentTarget.blur();
      }}
      style={{ overflow: "hidden", ...style }}
      className={`w-full resize-none border-0 border-b border-dashed bg-transparent p-0 outline-none transition-colors [field-sizing:content] focus:border-pen ${className}`}
      {...rest}
    />
  );
}
