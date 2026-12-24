import { cn } from "@/lib/utils";

/**
 * A row of words, each another way to look at the list under it. One line at
 * every width: what does not fit can be swiped. For buttons and links alike.
 */
export const choiceRow = "-mx-4 flex overflow-x-auto px-1 [scrollbar-width:none] sm:-mx-3 sm:px-0 [&::-webkit-scrollbar]:hidden";

export const choice = (active: boolean) =>
  cn("flex min-h-12 shrink-0 items-center rounded-md px-3 text-base transition-colors", active ? "bg-raise font-medium text-ink" : "text-soft hover:text-ink");
