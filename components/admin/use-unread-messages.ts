"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase/client";

/**
 * How many messages nobody has opened yet, for the number beside "Messages".
 *
 * The Connect form sends no email, so a note could wait in the inbox for
 * weeks: the only place that said so was the bottom of Studio's Home. One
 * number is kept for the whole Studio, shared by the desktop rail and the
 * phone's tab bar, and asked for again when you move between screens. It
 * fails to nothing: with no connection there is simply no number.
 */

let unread = 0;
let askedAt = 0;
const listeners = new Set<() => void>();

/** Between two screens opened in quick succession the answer has not changed. */
const FRESH_MS = 20_000;

export async function refreshUnreadMessages(): Promise<void> {
  askedAt = Date.now();
  try {
    const { count, error } = await createBrowserSupabase()
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("status", "new");
    if (error || typeof count !== "number" || count === unread) return;
    unread = count;
    listeners.forEach((listener) => listener());
  } catch {
    // Offline. The number on screen stays what it was.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useUnreadMessages(): number {
  const pathname = usePathname();
  useEffect(() => {
    if (Date.now() - askedAt > FRESH_MS) void refreshUnreadMessages();
  }, [pathname]);
  return useSyncExternalStore(subscribe, () => unread, () => 0);
}
