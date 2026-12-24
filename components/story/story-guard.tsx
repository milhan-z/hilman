"use client";

import { useEffect, useRef } from "react";

/**
 * The two things stacked sheets need a script for. It draws nothing.
 *
 * - A sheet that is taller than the window would have its last lines covered
 *   before anyone could reach them: large system text, a long title typed in
 *   Studio. If the words of any sheet do not fit, the story becomes the plain
 *   page (`data-story="plain"`, story.css).
 * - A covered sheet is still "on screen" as far as the browser knows, so
 *   going back through the links with the keyboard would put the focus where
 *   nobody can see it. When that happens the page goes to that sheet.
 */
export function StoryGuard() {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const story = marker.current?.closest<HTMLElement>(".story");
    if (!story) return;
    const copies = [...story.querySelectorAll<HTMLElement>(".story-copy")];

    const measure = () => {
      story.dataset.story = "stacked";
      const fits = copies.every((copy) => {
        const sheet = copy.parentElement;
        return !sheet || copy.offsetTop + copy.scrollHeight <= sheet.clientHeight + 1;
      });
      if (!fits) story.dataset.story = "plain";
    };

    const onFocus = (event: FocusEvent) => {
      const link = event.target;
      // A mouse or a finger can only reach what is visible already.
      if (story.dataset.story === "plain" || !(link instanceof HTMLElement) || !link.matches(":focus-visible")) return;
      const pages = [...story.querySelectorAll<HTMLElement>("[data-story-page]")];
      const own = pages.findIndex((page) => page.contains(link));
      const next = pages[own + 1]?.querySelector(".story-sheet");
      if (!next || next.getBoundingClientRect().top >= link.getBoundingClientRect().bottom - 2) return;
      // Not a link in a sheet: one of the two on the first screen.
      if (own < 0) window.scrollTo({ top: 0 });
      else document.getElementById(pages[own].dataset.storyPage ?? "")?.scrollIntoView();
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

  return <span ref={marker} hidden />;
}
