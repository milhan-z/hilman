"use client";

import { useTransition } from "react";
import { Field, TextInput } from "./fields";
import { FoldingList } from "./folding-list";
import { SaveBar } from "./save-bar";
import { DraftRecoveryNotice } from "./save-status";
import { useEditorDraft } from "./use-editor-draft";
import { saveSettingsData } from "@/app/admin/actions";
import type { Settings } from "@/lib/types";

/**
 * Identity settings, edited as lists rather than JSON.
 *
 * The link fields validate as you go: a bare `https://instagram.com/` is a
 * placeholder, not a profile, and shipping one sends visitors to the wrong
 * account. The form says so instead of saving it quietly.
 */

const PLACEHOLDER_HOSTS = [
  "instagram.com",
  "www.instagram.com",
  "github.com",
  "www.github.com",
  "youtube.com",
  "www.youtube.com",
  "x.com",
  "twitter.com",
  "linkedin.com",
  "www.linkedin.com",
  "behance.net",
  "www.behance.net",
  "dribbble.com",
];

export function linkProblem(url: string): string | null {
  const value = url.trim();
  if (!value) return "Add the URL or remove the row.";
  if (value.startsWith("mailto:")) {
    const address = value.slice("mailto:".length);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return "That doesn't look like an email address.";
    return null;
  }
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return "Not a valid address. Start it with https://";
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return "Use an https:// link or a mailto: address.";
  }
  const path = parsed.pathname.replace(/\/+$/, "");
  if (!path && PLACEHOLDER_HOSTS.includes(parsed.hostname)) {
    return "This is the site's front page, not your profile. Add your username.";
  }
  return null;
}

type Link = { label: string; url: string };
type MenuItem = { label: string; href: string };

export function SettingsForm({ settings }: { settings: Settings }) {
  const draft = useEditorDraft("settings", {
    socials: (settings.socials ?? []) as Link[],
    nav: (settings.nav ?? []) as MenuItem[],
  });
  const [pending, startTransition] = useTransition();

  const blocking = draft.value.socials.some((link) => linkProblem(link.url));

  function onSave() {
    if (blocking) {
      draft.markError("one of the links goes nowhere yet, it says which");
      return;
    }
    const snapshot = draft.value;
    draft.markSaving();
    startTransition(async () => {
      const res = await saveSettingsData({
        socials: snapshot.socials
          .map((s) => ({ label: s.label.trim(), url: s.url.trim() }))
          .filter((s) => s.label && s.url),
        nav: snapshot.nav
          .map((n) => ({ label: n.label.trim(), href: n.href.trim() }))
          .filter((n) => n.label && n.href),
      });
      if (res.status === "error") draft.markError(res.message ?? "save failed");
      else draft.markSaved(snapshot, res.savedAt);
    });
  }

  return (
    <div className="max-w-2xl">
      <div className="empty:hidden [&:not(:empty)]:mb-6">
        <DraftRecoveryNotice recovery={draft.recovery} onAccept={draft.acceptRecovery} onDiscard={draft.discardRecovery} />
      </div>

      <h2 className="mb-1 font-display text-lg font-semibold">Where to find you</h2>
      <FoldingList
        label="Where to find you"
        labelHidden
        hint="Only accounts you use. They stand at the end of Home, on Connect and in the footer."
        itemLabel="Link"
        rows={draft.value.socials}
        onChange={(socials) => draft.setValue((prev) => ({ ...prev, socials }))}
        blank={() => ({ label: "", url: "" })}
        name={(link) => link.label.trim()}
        detail={(link) => link.url.replace(/^(https?:\/\/(www\.)?|mailto:)/, "")}
        problem={(link) => linkProblem(link.url)}
        empty="No links yet, so visitors have no way to find you outside this site."
      >
        {(link, change) => (
          <>
            <Field label="Name">
              <TextInput value={link.label} placeholder="Instagram" onChange={(event) => change({ ...link, label: event.target.value })} />
            </Field>
            <div>
              <Field label="Address">
                <TextInput value={link.url} inputMode="url" autoCapitalize="none" placeholder="https://… or mailto:you@…" aria-invalid={linkProblem(link.url) ? true : undefined} onChange={(event) => change({ ...link, url: event.target.value })} />
              </Field>
              {link.url.trim() && linkProblem(link.url) && <p role="alert" className="mt-1.5 text-sm text-red">{linkProblem(link.url)}</p>}
            </div>
          </>
        )}
      </FoldingList>

      <h2 className="mb-1 mt-10 font-display text-lg font-semibold">The site&apos;s menu</h2>
      <FoldingList
        label="The site's menu"
        labelHidden
        hint="In this order, at the top of every page."
        itemLabel="Item"
        rows={draft.value.nav}
        onChange={(nav) => draft.setValue((prev) => ({ ...prev, nav }))}
        blank={() => ({ label: "", href: "/" })}
        name={(item) => item.label.trim()}
        detail={(item) => item.href}
        empty="The menu is empty."
      >
        {(item, change) => (
          <>
            <Field label="Name">
              <TextInput value={item.label} onChange={(event) => change({ ...item, label: event.target.value })} />
            </Field>
            <Field label="Address on the site" hint="It starts with a slash: /works">
              <TextInput value={item.href} autoCapitalize="none" onChange={(event) => change({ ...item, href: event.target.value })} />
            </Field>
          </>
        )}
      </FoldingList>

      <SaveBar state={draft.save} busy={pending} onSave={onSave} label="Save settings" overTabs />
    </div>
  );
}
