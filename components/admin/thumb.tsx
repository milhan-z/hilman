import { Pic } from "../cld-image";
import { StudioIcon } from "./studio-icon";
import { cn } from "@/lib/utils";

/**
 * The picture beside a title in Studio's lists, or an empty place of the same
 * size. `corner`: an interface is recognised by its top left corner, the way
 * the cards on the site crop it.
 */
export function Thumb({ src, kind, corner = false, className }: { src?: string | null; kind: "project" | "journal"; corner?: boolean; className?: string }) {
  return (
    <span data-thumb aria-hidden className={cn("relative flex h-14 w-[4.5rem] shrink-0 items-center justify-center overflow-hidden rounded-[3px] bg-raise text-faint", className)}>
      {src ? <Pic src={src} alt="" fill sizes="96px" className={cn("object-cover", corner && "object-left-top")} /> : <StudioIcon name={kind === "project" ? "projects" : "journal"} size={18} />}
    </span>
  );
}
