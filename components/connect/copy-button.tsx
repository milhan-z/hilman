"use client";

import { useEffect, useState } from "react";

/** Puts his address on the clipboard, for whoever writes from an app of their own. */
export function CopyButton({ value }: { value: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    if (state === "idle") return;
    const timer = window.setTimeout(() => setState("idle"), 2500);
    return () => window.clearTimeout(timer);
  }, [state]);

  return (
    <>
      <button
        type="button"
        onClick={() => navigator.clipboard.writeText(value).then(() => setState("copied"), () => setState("failed"))}
        className="connect-copy"
      >
        {state === "copied" ? "Copied" : "Copy"}<span className="sr-only"> my email address</span>
      </button>
      <span role="status" className={state === "failed" ? "text-sm" : "sr-only"}>
        {state === "copied" ? "My email address is copied." : state === "failed" ? "That didn’t work here. Hold the address to copy it." : ""}
      </span>
    </>
  );
}
