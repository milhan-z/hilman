/**
 * Pages that got a better address after the first one had been shared. The
 * old one still leads there: a link in somebody's chat or on a form he has
 * already sent cannot be corrected.
 */
const MOVED: Record<string, string> = {
  "/journal/u": "/journal/from-a-media-portfolio",
};

export const movedTo = (path: string): string | undefined => MOVED[path];
