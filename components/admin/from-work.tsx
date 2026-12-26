"use client";

import { useState } from "react";
import { sheetFromWork } from "@/lib/home-story";
import { LinkTargetPicker } from "./link-target-picker";

type Row = Record<string, string>;

/**
 * The short way to put one of his works on Home: choose it, and the sheet is
 * filled with what Works already says about it (lib/home-story.ts). On his
 * wall of designs it only hangs one picture more. What the sheet held before
 * is one press away, for as long as it stays open.
 */
export function FromWork({ row, onFill }: { row: Row; onFill: (row: Row) => void }) {
  const [choosing, setChoosing] = useState(false);
  const [last, setLast] = useState<{ before: Row; title: string } | null>(null);
  // The newest note fills that sheet by itself.
  if (row.look === "note") return null;
  const wall = row.look === "wall" && Boolean(row.title?.trim());

  return (
    <div className="space-y-3">
      <div>
        <button
          type="button"
          aria-expanded={choosing}
          onClick={() => setChoosing(!choosing)}
          className="min-h-12 rounded border border-line-strong px-4 text-sm font-medium text-ink transition-colors hover:border-pen"
        >
          {wall ? "Add one of your works" : "Show one of your works"}
        </button>
        {!choosing && !last && (
          <p className="mt-1.5 text-sm text-soft">
            {wall ? "Its picture hangs beside the others." : "The title, the story, the picture and the link come from its page. Then change what you like."}
          </p>
        )}
      </div>
      {choosing && (
        <LinkTargetPicker
          only="project"
          onPick={({ work, title }) => {
            if (!work) return;
            setLast({ before: row, title });
            setChoosing(false);
            onFill(sheetFromWork(row, work));
          }}
        />
      )}
      {last && !choosing && (
        <p role="status" className="text-sm text-soft">
          {wall ? `${last.title} hangs on it.` : `Filled in from ${last.title}.`}{" "}
          <button
            type="button"
            onClick={() => {
              onFill(last.before);
              setLast(null);
            }}
            className="min-h-11 px-1 font-medium text-pen underline underline-offset-4"
          >
            Undo
          </button>
        </p>
      )}
    </div>
  );
}
