import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { AdminNav } from "@/components/admin/nav";
import { CommandPalette } from "@/components/admin/command-palette";
import { StudioTabBar } from "@/components/admin/mobile/studio-tab-bar";
import { KeyboardInset } from "@/components/admin/mobile/keyboard-inset";
import { StudioMobileHeader } from "@/components/admin/mobile/studio-mobile-header";
import { ThemeToggle } from "@/components/theme-toggle";
import { supabaseConfigured } from "@/lib/supabase/config";
import { checkOwnerForRender, getSessionUser } from "@/lib/owner";
import { signOut } from "./actions";
import { MediaSelectorProvider } from "@/components/admin/media-library-context";
import { StudioRuntime } from "@/components/admin/studio-runtime";
import { SyncIndicator } from "@/components/admin/sync-indicator";
import { SignOutButton } from "@/components/admin/sign-out-button";

export const metadata: Metadata = {
  title: { default: "Studio", template: "%s — Hilman. Studio" },
  robots: { index: false, follow: false },
  // Linked here rather than from app/manifest.ts: the file convention would put
  // an "install Hilman. Studio" prompt in front of every reader of the public
  // notebook, for an admin tool they cannot open.
  manifest: "/studio.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Studio",
    // The status bar blends into --paper instead of sitting as a white band
    // above a black app.
    statusBarStyle: "black-translucent",
  },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

/**
 * The studio's own viewport, which is not the public site's.
 *
 * A `viewport` export on a layout applies to that segment and everything under
 * it, so this covers /admin and nothing else. The notebook at app/(site)/ keeps
 * the root export in app/layout.tsx, where pinch zoom stays available — a
 * reader with poor eyesight must always be able to enlarge the writing.
 *
 * Inside /admin the trade is different and deliberate. This is a private,
 * single-owner tool that runs as an installed app on one phone, and pinch zoom
 * there does not help anyone read: it rescales the visual viewport out from
 * under a fixed app shell, which is how a two-finger scroll turns into a
 * crooked header and a save bar in the wrong place. Locking the scale is what
 * makes the shell hold still. It is a documented accessibility trade-off,
 * scoped to the one surface where the owner asked for it and where he is the
 * only user; the public site is untouched.
 *
 * `interactiveWidget: resizes-content` asks the browser to take the keyboard's
 * space out of the layout viewport rather than laying the keyboard over it.
 * Safari does not honour it yet, which is why <KeyboardInset /> measures the
 * same thing from visualViewport; the two agree where both apply.
 */
export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  // Next merges these per key, root → leaf (see mergeViewport in
  // next/dist/lib/metadata/resolve-metadata.js), so this would be inherited
  // from app/layout.tsx anyway. Restated because a viewport you have to read
  // two files to understand is one people get wrong.
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!supabaseConfigured) {
    return (
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <h1 className="font-display text-2xl font-bold">Studio needs its keys</h1>
        <p className="mt-4 text-soft">
          The CMS requires Supabase. Add <code className="rounded bg-n-100 px-1.5">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code className="rounded bg-n-100 px-1.5">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
          <code className="rounded bg-n-100 px-1.5">.env.local</code>, then follow the setup guide to
          configure the owner and review required database migrations. The public site keeps running
          on its bundled content meanwhile.
        </p>
        <Link href="/" className="mt-6 inline-block text-pen underline underline-offset-4">
          ← Back to the site
        </Link>
      </div>
    );
  }

  // Shared with the page below through React's cache(): one getUser() and one
  // ownership check per render, however many server components ask.
  const user = await getSessionUser();

  // unauthenticated → /admin/login renders without the shell. No runtime here:
  // there is no session to sync with, and a service worker registered from the
  // login screen would outlive a visit that never got in.
  if (!user) return <div className="min-h-[100dvh]">{children}</div>;

  // Signed in is not the same as owning the site. A non-owner gets a door,
  // not a studio — and RLS would refuse their writes anyway.
  const owner = await checkOwnerForRender();
  if (!owner.ok) {
    return (
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <h1 className="font-display text-2xl font-bold">
          {owner.reason === "unavailable" ? "Studio access is temporarily unavailable" : "This isn’t your studio"}
        </h1>
        <p className="mt-4 text-soft">{owner.message}</p>
        <p className="mt-2 text-sm text-soft">Signed in as {user.email}.</p>
        <div className="mt-6 flex items-center justify-center gap-4 text-sm">
          <Link href="/" className="text-pen underline underline-offset-4">
            ← Back to the site
          </Link>
          <form action={signOut}>
            <button className="text-soft hover:text-red">Sign out</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <MediaSelectorProvider>
      <StudioRuntime />
      <KeyboardInset />
      {/* min-h-[100dvh], not 100vh: Safari's toolbar makes vh taller than the
          space you can actually see, which pushes the bottom bar off-screen. */}
      {/* The phone's top bar. A client component because it has to know
          whether this route is an editor — those carry their own header — and
          because it sticks, which the sidebar below never needs to do. */}
      <StudioMobileHeader />

      <div className="flex min-h-[100dvh] flex-col lg:flex-row">
        {/* Desktop sidebar. Below `lg` everything in here is hidden: the phone
            gets <StudioMobileHeader /> above and the tab bar below. */}
        <aside className="hidden border-line bg-surface lg:sticky lg:top-0 lg:h-[100dvh] lg:flex lg:w-60 lg:shrink-0 lg:flex-col lg:overflow-y-auto lg:border-r">
          <div className="flex items-center justify-between py-3 pl-5 pr-2">
            <Link href="/admin" className="shrink-0 font-display text-lg font-bold">
              Hilman<span className="text-pen">.</span>{" "}
              <span className="font-hand text-lg text-faint">studio</span>
            </Link>
            <div className="flex items-center">
              {/* Where your work actually is — queued, syncing, or on the site. */}
              <SyncIndicator />
              <ThemeToggle />
            </div>
          </div>
          <div>
            <AdminNav />
          </div>
          <div className="mt-auto border-t border-line px-5 py-3">
            <p className="truncate text-xs text-faint">{user.email}</p>
            <div className="flex items-center gap-4 text-sm">
              <Link href="/" className="inline-flex min-h-11 items-center text-soft transition-colors hover:text-ink">
                See the site
              </Link>
              <SignOutButton className="min-h-11" />
            </div>
          </div>
        </aside>

        {/* Landscape on a notched phone puts the rounded corner over the left
            or right edge, so the gutters honour those insets too. */}
        <main className="min-w-0 flex-1 py-6 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(2rem,env(safe-area-inset-left))] sm:pr-[max(2rem,env(safe-area-inset-right))] lg:py-8">
          {children}
        </main>
      </div>

      <CommandPalette />
      <StudioTabBar />
    </MediaSelectorProvider>
  );
}
