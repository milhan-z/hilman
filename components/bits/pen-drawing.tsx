import type { CSSProperties } from "react";
import { InView } from "./in-view";
import { PEN_PICTURES, type PenPictureName } from "./pen-pictures";

type Vars = CSSProperties & Record<`--${string}`, string | number>;

const TONE = { ink: undefined, yellow: "var(--bits-pen-yellow)", red: "var(--bits-pen-red)" } as const;

/**
 * A small drawing that is drawn in front of you, straight onto the page.
 *
 * It is an ordinary SVG in the page's own ink: no player, no picture file and
 * nothing behind it, so it lies on black, on cream or on yellow alike. The pen
 * follows the lines one after another (bits.css); without motion, without
 * JavaScript and on paper the drawing is simply there.
 *
 * `trigger="view"` waits until it is on screen. To draw one again, give it
 * another `key`.
 */
export function PenDrawing({ name, trigger = "view", className }: { name: PenPictureName; trigger?: "load" | "view"; className?: string }) {
  const { box, groups } = PEN_PICTURES[name];
  const drawing = (
    <svg viewBox={box} aria-hidden="true" focusable="false" className="bits-pen" data-trigger={trigger}>
      {groups.map((group, index) => {
        const lines = group.strokes.map((line, at) => (
          <path
            key={at}
            d={line.d}
            pathLength={1}
            stroke={TONE[line.tone]}
            strokeWidth={line.w}
            fill={line.fill && `var(--bits-pen-${line.fill})`}
            data-fill={line.fill === "paper" ? undefined : line.fill}
            style={{ "--at": `${line.at}ms`, "--for": `${line.dur}ms` } as Vars}
          />
        ));
        const part = group.part ? <g className={`bits-pen-${group.part}`}>{lines}</g> : lines;
        return <g key={index} transform={group.matrix}>{part}</g>;
      })}
    </svg>
  );
  return trigger === "view" ? <InView as="span" className={className ? `bits-pen-holder ${className}` : "bits-pen-holder"}>{drawing}</InView> : <span className={className ? `bits-pen-holder ${className}` : "bits-pen-holder"}>{drawing}</span>;
}
