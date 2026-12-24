"use client";

import { useEffect, useState } from "react";
import { MobileSheet } from "../mobile-sheet";
import { BLOCK_TYPES } from "../block-editors";
import type { BlockType } from "@/lib/types";

/**
 * Add something to a page.
 *
 * This used to be the contents of the block registry, in registry order:
 * fourteen equal rows beginning "Heading, Paragraph, Markdown". That is the
 * database's view of the world. Someone adding to a case study on their phone
 * wants a photo or a sentence, and wants it without reading a list.
 *
 * So the handful of things that actually get used are large targets at the top, and
 * everything else — embeds, code, files, experiments — is behind one more tap.
 * The list underneath is still generated from BLOCK_TYPES, so a new block type
 * appears there automatically and nothing has to be kept in step by hand.
 *
 * Photo and Gallery do not insert an empty block and leave you looking at a
 * placeholder. They ask for the picture first, which is the thing you came to
 * do; the block is created around what you chose.
 */

/** The ones that earn a tile, in the order they get reached for. */
const COMMON: { type: BlockType; label: string; icon: React.ReactNode }[] = [
  {
    type: "image",
    label: "Photo",
    icon: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <polyline points="21 15 16 10 5 21" />
      </>
    ),
  },
  {
    type: "paragraph",
    label: "Text",
    icon: (
      <>
        <path d="M4 7V5h16v2" />
        <path d="M12 5v14" />
        <path d="M9 19h6" />
      </>
    ),
  },
  {
    type: "heading",
    label: "Heading",
    icon: (
      <>
        <path d="M6 4v16M18 4v16M6 12h12" />
      </>
    ),
  },
  {
    type: "gallery",
    label: "Gallery",
    icon: (
      <>
        <rect x="3" y="3" width="7" height="7" />
        <rect x="14" y="3" width="7" height="7" />
        <rect x="14" y="14" width="7" height="7" />
        <rect x="3" y="14" width="7" height="7" />
      </>
    ),
  },
  {
    type: "youtube",
    label: "Video",
    icon: (
      <>
        <path d="M23 7a2 2 0 0 0-2-2H3a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V7z" />
        <polygon points="10 11 10 15 14 13" />
      </>
    ),
  },
  {
    type: "loop-clip",
    label: "Silent clip",
    icon: (
      <>
        <polyline points="17 1 21 5 17 9" />
        <path d="M3 11V9a4 4 0 0 1 4-4h14" />
        <polyline points="7 23 3 19 7 15" />
        <path d="M21 13v2a4 4 0 0 1-4 4H3" />
      </>
    ),
  },
];

/** Plainer words for the long list, where the registry's own names show. */
const PLAIN_NAME: Partial<Record<BlockType, string>> = {
  paragraph: "Text",
  image: "Photo",
  youtube: "Video",
  link: "Link card",
  custom: "Experiment",
  markdown: "Text as Markdown",
  html: "HTML",
  embed: "Something from another site",
  divider: "Line between two parts",
};

const ROW = "flex min-h-[52px] w-full items-center text-left text-base transition-colors hover:text-pen active:bg-card-hover";

const COMMON_TYPES = new Set(COMMON.map((entry) => entry.type));

export function AddBlockSheet({
  open,
  onClose,
  onInsert,
  onImport,
}: {
  open: boolean;
  onClose: () => void;
  onInsert: (type: BlockType) => void;
  /** Hands over to the template/import sheet. */
  onImport?: () => void;
}) {
  const [showAll, setShowAll] = useState(false);

  // Reopening should always land on the short list.
  useEffect(() => {
    if (open) setShowAll(false);
  }, [open]);

  const choose = (type: BlockType) => {
    onInsert(type);
    onClose();
  };

  return (
    <MobileSheet open={open} onClose={onClose} title="Add something">
      <ul className="grid grid-cols-3 gap-2">
        {COMMON.map((entry) => (
          <li key={entry.type}>
            <button
              type="button"
              onClick={() => choose(entry.type)}
              className="flex min-h-[5.5rem] w-full flex-col items-center justify-center gap-2 rounded-md border border-line text-sm transition-colors hover:border-pen active:bg-card-hover"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="text-soft">
                {entry.icon}
              </svg>
              {entry.label}
            </button>
          </li>
        ))}
      </ul>

      <ul className="mt-3 divide-y divide-line">
        {onImport && (
          <li>
            <button
              type="button"
              onClick={() => {
                onClose();
                onImport();
              }}
              className={ROW}
            >
              A template, or something you copied
            </button>
          </li>
        )}
        {showAll ? (
          BLOCK_TYPES.filter((block) => !COMMON_TYPES.has(block.type)).map((block) => (
            <li key={block.type}>
              <button type="button" onClick={() => choose(block.type)} className={ROW}>
                {PLAIN_NAME[block.type] ?? block.label}
              </button>
            </li>
          ))
        ) : (
          <li>
            <button type="button" onClick={() => setShowAll(true)} className={ROW}>
              Everything else
              <span className="ml-2 text-soft">quote, link card, code, line…</span>
            </button>
          </li>
        )}
      </ul>
    </MobileSheet>
  );
}
