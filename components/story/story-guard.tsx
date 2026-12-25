"use client";

import { useEffect, useRef } from "react";

/** A phone's sheet has its picture under the words. Less room than this and there is no picture. */
const PICTURE = 144;

/**
 * The two things stacked sheets need a script for. It draws nothing.
 *
 * - A sheet that is taller than the window would have its last lines covered
 *   before anyone could reach them: large system text, a long title typed in
 *   Studio. If the words of any sheet, or of the yellow page, do not fit, the
 *   story becomes the plain page (`data-story="plain"`, story.css). How much room there is comes from
 *   an empty ruler as tall as a stacked sheet, not from trying the other
 *   layout on, and somebody who is already halfway stays where they were.
 * - A covered sheet is still "on screen" as far as the browser knows, so
 *   going back through the links with the keyboard would put the focus where
 *   nobody can see it. When that happens the page goes to that sheet.
 */
export function StoryGuard() {
  const ruler = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const room = ruler.current;
    const story = room?.closest<HTMLElement>(".story");
    if (!room || !story) return;
    const copies = [...story.querySelectorAll<HTMLElement>(".story-copy")];
    const said = story.querySelector<HTMLElement>(".story-said");

    const measure = () => {
      const fits = (said?.offsetHeight ?? 0) <= room.offsetHeight && copies.every((copy) => {
        const picture = copy.nextElementSibling as HTMLElement | null;
        const below = picture && picture.offsetTop >= copy.offsetTop + copy.offsetHeight;
        return copy.scrollHeight + (below ? PICTURE : 0) <= room.offsetHeight + 1;
      });
      const next = fits ? "stacked" : "plain";
      if (story.dataset.story === next) return;
      const stay = placeIn(story);
      story.dataset.story = next;
      stay();
    };

    const onFocus = (event: FocusEvent) => {
      const link = event.target;
      // A mouse or a finger can only reach what is visible already.
      if (story.dataset.story === "plain" || !(link instanceof HTMLElement) || !link.matches(":focus-visible")) return;
      const pages = [...story.querySelectorAll<HTMLElement>("[data-story-page]")];
      const own = pages.findIndex((page) => page.contains(link));
      if (own < 0) {
        // On the first screen, which the yellow covers as soon as it grows.
        if (window.scrollY > 8) window.scrollTo({ top: 0 });
        return;
      }
      const next = pages[own + 1]?.querySelector(".story-sheet");
      // Its words have gone quiet by then, or lie under the next sheet.
      const words = link.closest(".story-copy");
      const quiet = words !== null && Number(getComputedStyle(words).opacity) < 0.9;
      if (!quiet && (!next || next.getBoundingClientRect().top >= link.getBoundingClientRect().bottom - 2)) return;
      document.getElementById(pages[own].dataset.storyPage ?? "")?.scrollIntoView();
    };

    measure();
    void document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);
    story.addEventListener("focusin", onFocus);
    return () => {
      window.removeEventListener("resize", measure);
      story.removeEventListener("focusin", onFocus);
    };
  }, []);

  return <span ref={ruler} aria-hidden className="story-room" />;
}

/**
 * Remembers what is being read and hands back the way to return to it. The two
 * layouts are not equally tall, so the same scroll position is a different page.
 */
function placeIn(story: HTMLElement): () => void {
  const line = window.innerHeight / 2;
  const to = (top: number) => window.scrollTo({ top, behavior: "instant" });
  const top = (element: Element) => element.getBoundingClientRect().top;

  // Past the story: the end of it keeps its place in the window.
  const end = story.getBoundingClientRect().bottom;
  if (end < line) return () => to(window.scrollY + story.getBoundingClientRect().bottom - end);

  const page = [...story.querySelectorAll<HTMLElement>("[data-story-page]")].filter((sheet) => top(sheet) < line).pop();
  if (page) return () => document.getElementById(page.dataset.storyPage ?? "")?.scrollIntoView({ behavior: "instant" });

  // The yellow page, once its sentence can be read; before that, the hello.
  const said = story.querySelector(".story-statement");
  if (said && top(said) < line && Number(getComputedStyle(said).opacity) > 0.5) {
    return () => {
      const open = story.querySelector<HTMLElement>(".story-open");
      if (story.dataset.story === "stacked" && open) to(open.offsetTop + open.offsetHeight * 0.3);
      else said.scrollIntoView({ behavior: "instant" });
    };
  }
  return () => to(0);
}
