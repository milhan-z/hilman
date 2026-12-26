"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PenDrawing } from "@/components/bits/pen-drawing";
import type { PenPictureName } from "@/components/bits/pen-pictures";

const DRAWINGS: { name: PenPictureName; work: string; from: string }[] = [
  { name: "letter", work: "kidnesia", from: "the i from KidNesia" },
  { name: "bird", work: "volunteer-profile-video", from: "the bird from a film" },
  { name: "coin", work: "patungapp", from: "the coin from PatungApp" },
];

/**
 * Three drawings, one from each kind of thing he makes. Press one and the pen
 * goes over it again. The letter does what it does in its logo: it looks back
 * at you, wherever the pointer or a finger is.
 */
export function SmallDrawings({ works }: { works: string[] }) {
  const [again, setAgain] = useState<Partial<Record<PenPictureName, number>>>({});
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const node = list.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const look = (event: PointerEvent) => {
      const letter = node.querySelector("svg")?.getBoundingClientRect();
      if (!letter || letter.bottom < 0 || letter.top > window.innerHeight) return;
      const x = event.clientX - (letter.left + letter.width / 2);
      const y = event.clientY - (letter.top + letter.height * 0.18);
      const far = Math.max(120, Math.hypot(x, y));
      // In the drawing's own units: the eyes stay inside the dot of the i.
      node.style.setProperty("--look-x", `${((x / far) * 16 - 12).toFixed(1)}px`);
      node.style.setProperty("--look-y", `${((y / far) * 5).toFixed(1)}px`);
    };
    window.addEventListener("pointermove", look, { passive: true });
    window.addEventListener("pointerdown", look, { passive: true });
    return () => {
      window.removeEventListener("pointermove", look);
      window.removeEventListener("pointerdown", look);
    };
  }, []);

  return (
    <ul ref={list} className="grid grid-cols-3 gap-x-4 sm:gap-x-12">
      {DRAWINGS.map(({ name, work, from }) => {
        const times = again[name] ?? 0;
        return (
          <li key={name} className="flex min-w-0 flex-col items-center">
            <button
              type="button"
              aria-label={`Draw the ${name} again`}
              onClick={() => setAgain((now) => ({ ...now, [name]: (now[name] ?? 0) + 1 }))}
              className="w-full max-w-[15rem] rounded p-1 sm:p-3"
            >
              <PenDrawing key={times} name={name} trigger={times === 0 ? "view" : "load"} />
            </button>
            <p className="mt-1 text-center font-hand text-lg leading-tight text-soft sm:mt-2 sm:text-xl">
              {works.includes(work) ? <Link href={`/works/${work}`} className="inline-flex min-h-11 items-center underline decoration-line-strong decoration-2 underline-offset-4 hover:text-pen">{from}</Link> : from}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
