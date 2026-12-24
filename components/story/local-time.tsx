"use client";

import { useEffect, useState } from "react";
import { AUTHOR_TIME_ZONE } from "@/lib/dates";

const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: AUTHOR_TIME_ZONE });

/** Exported for the test: what the line says at a given moment. */
export function localTimeLine(now: Date): string {
  const time = clock.format(now);
  const hour = Number(time.slice(0, 2));
  return hour >= 23 || hour < 6
    ? `It’s ${time} in Surabaya right now, so I’ll probably answer in the morning.`
    : `It’s ${time} in Surabaya right now.`;
}

/**
 * What time it is where Hilman is: "say hello" is said to a person somewhere,
 * and somebody writing from another time zone knows when to expect an answer.
 *
 * The server cannot know when the page will be read (these pages are kept for
 * a minute at least), so it sends the place and the browser adds the time.
 */
export function LocalTime({ className }: { className?: string }) {
  const [line, setLine] = useState("Written in Surabaya, GMT+7.");
  useEffect(() => {
    const tick = () => setLine(localTimeLine(new Date()));
    tick();
    const timer = window.setInterval(tick, 30_000);
    return () => window.clearInterval(timer);
  }, []);
  return <p className={className}>{line}</p>;
}
