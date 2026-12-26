"use client";

import { Pic } from "../../cld-image";
import { cn } from "@/lib/utils";
import { Lightbox, ZoomTrigger, useLightbox } from "../lightbox";
import { itemLabel, type GalleryItem } from "./shared";

/**
 * Everything at once: three across and cropped to one shape, which is right
 * for photographs of an evening. "Let me see the whole photograph" is a
 * question that crop creates, so every tile is a button that answers it; see
 * components/blocks/lightbox.tsx.
 *
 * `columns` is two across, and there every picture keeps its own shape. It is
 * for screenshots: a crop takes the menu off the left of one and the numbers
 * off the right, and what remains looks like a careless picture of careful
 * work.
 */
export function GalleryGrid({
  items,
  columns = false,
}: {
  items: GalleryItem[];
  columns?: boolean;
}) {
  const lightbox = useLightbox();

  return (
    <div
      className={cn(
        "!max-w-none grid gap-4",
        columns ? "items-start gap-y-3.5 sm:grid-cols-2 sm:gap-y-6" : "grid-cols-2 sm:grid-cols-3"
      )}
    >
      {items.map((item, i) => (
        <figure key={i}>
          <ZoomTrigger
            onOpen={() => lightbox.open(i)}
            label={`Open ${itemLabel(item, i, items.length)}`}
            className="overflow-hidden rounded border border-line"
          >
            <Pic
              src={item.src}
              alt={item.alt}
              width={columns ? item.width ?? 1200 : 900}
              height={columns ? item.height ?? 750 : 1200}
              sizes={columns ? "(max-width: 640px) 92vw, 460px" : "(max-width: 640px) 50vw, 33vw"}
              className={columns ? "h-auto w-full" : "aspect-[4/3] w-full object-cover"}
            />
          </ZoomTrigger>
          {item.caption && (
            <figcaption className="mt-1.5 font-hand text-lg leading-snug text-soft">{item.caption}</figcaption>
          )}
        </figure>
      ))}

      <Lightbox
        items={items}
        index={lightbox.index}
        onClose={lightbox.close}
        onIndex={lightbox.setIndex}
      />
    </div>
  );
}
