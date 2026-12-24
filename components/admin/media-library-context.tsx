"use client";

import { createContext, useCallback, useContext, useState, ReactNode } from "react";
import { MediaPickerSheet } from "./mobile/media-picker-sheet";

/**
 * One way to ask for a picture.
 *
 * Every field that wants media calls `openSelector` and gets back a reference:
 * a `pending:` placeholder for something taken or chosen just now, or a stored
 * id for something already in the library.
 *
 * A laptop used to answer with a window of its own, a grid of the library and
 * nothing else. A photo that was not uploaded yet could not be chosen there at
 * all. It is the phone's sheet at every width now, which takes files as well.
 */

export interface MediaPick {
  ref: string;
  alt?: string;
}

interface MediaSelectorOptions {
  /** Gallery blocks want several at once. */
  multiple?: boolean;
  title?: string;
  kind?: "image" | "file";
}

interface MediaSelectorContextType {
  openSelector: (
    onSelect: (publicId: string, altText?: string) => void,
    options?: MediaSelectorOptions
  ) => void;
  /** Gallery insertion — receives everything chosen in one call. */
  openMultiSelector: (onSelect: (picks: MediaPick[]) => void, title?: string) => void;
  closeSelector: () => void;
}

const MediaSelectorContext = createContext<MediaSelectorContextType | undefined>(undefined);

export function useMediaSelector() {
  const context = useContext(MediaSelectorContext);
  if (!context) {
    throw new Error("useMediaSelector must be used within a MediaSelectorProvider");
  }
  return context;
}

/** For a form that is also drawn where there is no library, such as a test. */
export const useOptionalMediaSelector = () => useContext(MediaSelectorContext) ?? null;

export function MediaSelectorProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [multiple, setMultiple] = useState(false);
  const [title, setTitle] = useState<string | undefined>(undefined);
  const [handler, setHandler] = useState<((picks: MediaPick[]) => void) | null>(null);

  const [kind, setKind] = useState<"image" | "file">("image");

  const closeSelector = useCallback(() => {
    setIsOpen(false);
    setHandler(null);
    setMultiple(false);
    setTitle(undefined);
    setKind("image");
  }, []);

  const openSelector = useCallback(
    (onSelect: (publicId: string, altText?: string) => void, options?: MediaSelectorOptions) => {
      setHandler(() => (picks: MediaPick[]) => {
        const first = picks[0];
        if (first) onSelect(first.ref, first.alt);
      });
      setMultiple(Boolean(options?.multiple));
      setTitle(options?.title);
      setKind(options?.kind ?? "image");
      setIsOpen(true);
    },
    []
  );

  const openMultiSelector = useCallback(
    (onSelect: (picks: MediaPick[]) => void, sheetTitle?: string) => {
      setHandler(() => onSelect);
      setMultiple(true);
      setTitle(sheetTitle);
      setKind("image");
      setIsOpen(true);
    },
    []
  );

  const handlePick = useCallback(
    (picks: MediaPick[]) => {
      handler?.(picks);
      closeSelector();
    },
    [handler, closeSelector]
  );

  return (
    <MediaSelectorContext.Provider value={{ openSelector, openMultiSelector, closeSelector }}>
      {children}

      <MediaPickerSheet open={isOpen} onClose={closeSelector} onPick={handlePick} multiple={multiple} kind={kind} {...(title ? { title } : {})} />
    </MediaSelectorContext.Provider>
  );
}

/**
 * Opens the shared media picker and hands the chosen reference back.
 * Lives here so any form field can reuse the library instead of asking the
 * editor to remember a Cloudinary id.
 */
export function MediaSelectorButton({
  onSelect,
  label = "Choose from library",
}: {
  onSelect: (publicId: string, altText?: string) => void;
  label?: string;
}) {
  const { openSelector } = useMediaSelector();
  return (
    <button
      type="button"
      onClick={() => openSelector(onSelect)}
      className="min-h-12 shrink-0 rounded border border-line-strong px-3.5 text-sm text-soft transition-colors hover:border-pen hover:text-pen"
    >
      {label}
    </button>
  );
}
