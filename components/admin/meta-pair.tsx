"use client";

import { useState } from "react";
import { GrowingText } from "./growing-text";

/**
 * One editable line of a project's metadata, set the way its page sets it.
 *
 * ── why this keeps its own copy of the text ──
 *
 * `tools` is stored as an array and shown as a string, so the value handed
 * back down is `split(",")`, trimmed, emptied-out, and `join(", ")`d again.
 * Fully controlled, that round trip fights the typist: type "Figma," and the
 * split gives ["Figma", ""], the empty is dropped, and the comma you just
 * pressed is deleted before you can type the next letter. A second tool could
 * never be entered at all.
 *
 * So while the field has focus, what was typed wins over what the document
 * thinks it means. The array is still written on every keystroke — nothing is
 * deferred or lost — it is only the *display* that stops being re-derived
 * mid-word. On blur the canonical form comes back, so "Figma,  riso ," tidies
 * itself up to "Figma, riso" the moment you look away.
 */
export function MetaPair({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <label className="block cursor-text">
      <span className="block text-sm text-soft">{label}</span>
      <GrowingText
        oneLine
        value={draft ?? value}
        onChange={(next) => {
          setDraft(next);
          onChange(next);
        }}
        onBlur={() => setDraft(null)}
        placeholder={placeholder}
        className="mt-1 block border-transparent text-base leading-relaxed text-ink hover:border-line"
      />
    </label>
  );
}
