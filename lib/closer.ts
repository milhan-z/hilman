/**
 * How wide an opened picture is once somebody asks to see it closer, or 0
 * when it has nothing more to give.
 *
 * Its own size, as long as that is a real step: nearly twice what fits on a
 * laptop, two and a half times on a phone. A picture made for a page is often
 * hardly wider than the window, and then "closer" was a nudge to the left.
 */
export function closerWidth(fitted: number, natural: number, windowWidth: number): number {
  if (!natural || natural <= fitted * 1.05) return 0;
  const step = windowWidth < 640 ? 2.5 : 1.8;
  return Math.min(Math.max(natural, fitted * step), fitted * 3);
}
