"use client";

import { useState } from "react";
import { Reorder, useDragControls } from "framer-motion";
import type { DirectoryItem } from "./content-directory";
import { useDragEdgeScroll } from "./mobile/use-drag-edge-scroll";
import { Thumb } from "./thumb";
import { describePosition } from "@/lib/studio-gestures";
import { cn } from "@/lib/utils";

/**
 * The works, put in order by hand.
 *
 * The order used to be a number in each work's details, "lower numbers appear
 * first", so moving one work meant opening several and doing sums. A mode of
 * its own rather than a grip on every row of the list: in the list a finger
 * is there to scroll, and here it is there to move things.
 *
 * Fetched when it is asked for, because it brings the drag library with it.
 */
export function ArrangeWorks({ items, saving, onSave, onCancel }: { items: DirectoryItem[]; saving: boolean; onSave: (ids: string[]) => void; onCancel: () => void }) {
  const pinned = items.filter((item) => item.featured);
  const byId = new Map(items.map((item) => [item.id, item]));
  const [order, setOrder] = useState(() => items.filter((item) => !item.featured).map((item) => item.id));
  const [announcement, setAnnouncement] = useState("");
  const [lifted, setLifted] = useState<string | null>(null);
  // The header is above the list, the tab bar and these two buttons below it.
  useDragEdgeScroll({ active: lifted !== null, topInset: 64, bottomInset: 140 });

  const move = (id: string, step: -1 | 1) => {
    const from = order.indexOf(id);
    const to = from + step;
    if (to < 0 || to >= order.length) return;
    const next = [...order];
    [next[from], next[to]] = [next[to], next[from]];
    setOrder(next);
    setAnnouncement(`${byId.get(id)?.title}: ${describePosition(to, next.length)}.`);
  };

  return (
    <div>
      <p className="mb-4 max-w-prose text-sm leading-relaxed text-soft">
        Drag them by the dots, or use the arrows. The first six are listed at the end of Home. On Works every field keeps this order, and the first of each is where somebody with a minute is told to start.
      </p>

      <div className="border-y border-line">
        {pinned.map((item) => (
          <div key={item.id} className="flex items-center gap-3 border-b border-line py-2.5 pl-12 pr-2">
            <Thumb src={item.image} kind="project" corner={item.group === "digital-lab"} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-base font-medium">{item.title}</span>
              <span className="block text-sm text-soft">Pinned, so it stays in front</span>
            </span>
          </div>
        ))}
        <Reorder.Group as="ol" axis="y" values={order} onReorder={setOrder} className="divide-y divide-line">
          {order.map((id, index) => (
            <Row key={id} item={byId.get(id)!} first={index === 0} last={index === order.length - 1} lifted={lifted === id} onLift={(on) => setLifted(on ? id : null)} onMove={(step) => move(id, step)} />
          ))}
        </Reorder.Group>
      </div>

      <p aria-live="polite" className="sr-only">{announcement}</p>

      <div className="sticky bottom-[var(--studio-tabs)] z-10 -mx-4 mt-6 grid grid-cols-2 gap-2 border-t border-line bg-paper px-4 py-3 sm:mx-0 sm:flex sm:justify-end sm:px-0">
        <button type="button" onClick={onCancel} disabled={saving} className="min-h-12 rounded-md border border-line-strong px-5 text-sm font-semibold text-ink disabled:opacity-50">
          Cancel
        </button>
        <button type="button" onClick={() => onSave(order)} disabled={saving} className="min-h-12 rounded-md bg-hl px-5 text-sm font-semibold text-hl-ink disabled:opacity-50">
          {saving ? "Saving…" : "Save this order"}
        </button>
      </div>
    </div>
  );
}

function Row({ item, first, last, lifted, onLift, onMove }: { item: DirectoryItem; first: boolean; last: boolean; lifted: boolean; onLift: (on: boolean) => void; onMove: (step: -1 | 1) => void }) {
  const controls = useDragControls();
  const step = "flex min-h-12 min-w-11 items-center justify-center rounded text-soft transition-colors hover:text-ink disabled:opacity-25";
  return (
    <Reorder.Item
      as="li"
      value={item.id}
      dragListener={false}
      dragControls={controls}
      onDragStart={() => onLift(true)}
      onDragEnd={() => onLift(false)}
      whileDrag={{ scale: 1.02, boxShadow: "var(--shadow-lift)", zIndex: 1 }}
      // A shadow alone does not show on a dark page: what is off the ground is lighter, too.
      className={cn("relative flex items-center gap-1 py-2.5 transition-colors duration-[120ms]", lifted ? "rounded-md bg-raise" : "bg-paper")}
    >
      {/* Starts at once, not after a hold: moving things is all this list is
          for, and the finger can still scroll anywhere beside the dots. */}
      <button
        type="button"
        aria-label={`Drag ${item.title}`}
        onPointerDown={(event) => controls.start(event)}
        className="flex h-14 w-11 shrink-0 cursor-grab touch-none select-none items-center justify-center text-soft active:cursor-grabbing"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M9 4.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zm6 0a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zM9 10.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zm6 0a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zM9 16.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zm6 0a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z" />
        </svg>
      </button>
      <Thumb src={item.image} kind="project" corner={item.group === "digital-lab"} />
      <span className="ml-2 min-w-0 flex-1">
        <span className="line-clamp-2 text-base font-medium leading-snug">{item.title}</span>
        <span className="block truncate text-sm text-soft">{item.meta}</span>
      </span>
      <button type="button" disabled={first} onClick={() => onMove(-1)} aria-label={`Move ${item.title} up`} className={step}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m6 15 6-6 6 6" /></svg>
      </button>
      <button type="button" disabled={last} onClick={() => onMove(1)} aria-label={`Move ${item.title} down`} className={step}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg>
      </button>
    </Reorder.Item>
  );
}
