"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HiddenNotice } from "./hidden-notice";
import { ActionSheet, MoreButton, type ActionItem } from "./mobile/action-sheet";
import { StatusLine } from "./mobile/status-line";
import { StudioIcon } from "./studio-icon";
import { useSyncState } from "./studio-runtime";
import { Thumb } from "./thumb";
import { arrangeProjects, bulkDeleteItems, bulkUpdateItems } from "@/app/admin/actions";
import { cn } from "@/lib/utils";

/**
 * Works and Journal: what is on the site, and what is not there yet.
 *
 * A row is a picture and a title, because that is how a work is recognised.
 * Being on the site is the normal thing, so it is said once, over the list,
 * and not on every row; the drafts stand apart under their own name.
 *
 * Three rules from before still hold.
 *
 * Nothing in a row changes the public site by itself. Publishing is a named
 * choice in the ••• menu, not a badge under your thumb in a scrolling list.
 *
 * Nothing calls router.refresh() for a change we already know the shape of.
 * The row updates itself, and goes back if the server disagrees.
 *
 * There is no second, quicker editor here. Two ways to save one row, with two
 * ideas of what saved means, is what Studio was rebuilt to get rid of.
 */

export interface DirectoryItem {
  id: string;
  title: string;
  slug: string;
  status: "published" | "draft";
  featured: boolean;
  /** The line under the title: "Design · 2026", "12 Sep". */
  meta: string;
  /** What the kinds filter on: a work's stream. */
  group?: string;
  /** Its picture on the site: a public id or an address. */
  image?: string | null;
  /** Set when the item is published but screened out of the public site. */
  hiddenReasons?: string[];
}

export interface ContentDirectoryProps {
  kind: "project" | "journal";
  title: string;
  items: DirectoryItem[];
  newHref: string;
  /** "/works" or "/journal" — where a live item can be read. */
  publicBase: string;
  /** Works come in kinds; notes have nothing to group by. */
  groups?: { value: string; label: string }[];
  searchPlaceholder: string;
}

/** Fetched when it is asked for: it brings the drag library with it. */
const ArrangeWorks = dynamic(() => import("./arrange-works").then((mod) => mod.ArrangeWorks), {
  loading: () => <p className="py-6 text-sm text-soft">Getting them ready to move…</p>,
});

/** From how many rows a search field is worth its place. Under it, looking is quicker than typing. */
const ENOUGH_TO_SEARCH = 16;

const QUIET = "min-h-12 px-3 text-sm font-medium text-soft transition-colors hover:text-ink";

export function ContentDirectory({ kind, title, items, newHref, publicBase, groups, searchPlaceholder }: ContentDirectoryProps) {
  const router = useRouter();
  const sync = useSyncState();

  const [search, setSearch] = useState("");
  const [way, setWay] = useState("all");
  const [mode, setMode] = useState<"browse" | "select" | "arrange">("browse");
  const [selected, setSelected] = useState<string[]>([]);
  const [deleting, setDeleting] = useState(false);

  /** What we already know the server will say, so a change shows at once. */
  const [overrides, setOverrides] = useState<Record<string, "published" | "draft">>({});
  const [order, setOrder] = useState<string[] | null>(null);
  const [busy, setBusy] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(null);

  // New server data supersedes anything we were guessing at.
  useEffect(() => {
    setOverrides({});
    setOrder(null);
  }, [items]);

  const all = useMemo(() => {
    const rows = items.map((item) => ({ ...item, status: overrides[item.id] ?? item.status }));
    if (!order) return rows;
    const place = new Map(order.map((id, index) => [id, index]));
    const rank = (item: DirectoryItem) => (item.featured ? -1 : place.get(item.id) ?? order.length);
    return rows.sort((a, b) => rank(a) - rank(b));
  }, [items, overrides, order]);

  const isDraft = (item: DirectoryItem) => item.status === "draft";
  const isHidden = (item: DirectoryItem) => !isDraft(item) && Boolean(item.hiddenReasons?.length);
  const kinds = (groups ?? [])
    .map((group) => ({ ...group, first: all.findIndex((item) => item.group === group.value) }))
    .filter((group) => group.first >= 0)
    .sort((a, b) => a.first - b.first);
  const ways = [
    { value: "all", label: "All" },
    ...kinds,
    ...(all.some(isDraft) ? [{ value: "drafts", label: "Drafts" }] : []),
  ];
  // The last draft was published, or the last film deleted: its button is gone,
  // and so is the reason to be looking at an empty list.
  const chosen = ways.some((option) => option.value === way) ? way : "all";

  const needle = search.trim().toLowerCase();
  const visible = all.filter(
    (item) =>
      (chosen === "all" || (chosen === "drafts" ? isDraft(item) : item.group === chosen)) &&
      (!needle || `${item.title} ${item.slug}`.toLowerCase().includes(needle))
  );
  const sections = [
    { name: "On the site", rows: visible.filter((item) => !isDraft(item) && !isHidden(item)) },
    { name: "Published, but not on the site", rows: visible.filter(isHidden) },
    { name: "Drafts", rows: visible.filter(isDraft) },
  ].filter((section) => section.rows.length > 0);

  const live = all.filter((item) => !isDraft(item));
  const canArrange = kind === "project" && chosen === "all" && !needle && live.filter((item) => !item.featured).length > 1;

  const leave = () => {
    setMode("browse");
    setSelected([]);
    setDeleting(false);
  };

  async function setStatus(ids: string[], status: "published" | "draft") {
    if (ids.length === 0) return;
    setError(null);
    setBusy(ids);

    const previous = Object.fromEntries(ids.map((id) => [id, all.find((item) => item.id === id)?.status ?? "draft"]));
    setOverrides((current) => ({ ...current, ...Object.fromEntries(ids.map((id) => [id, status])) }));

    const result = await bulkUpdateItems(kind, ids, { status });
    setBusy([]);

    if (result.status === "error") {
      // Put the rows back where they were: the public site never changed.
      setOverrides((current) => ({ ...current, ...previous }));
      setError(result.message ?? "That change didn't go through.");
      return;
    }
    leave();
  }

  async function remove(ids: string[]) {
    if (ids.length === 0) return;
    setError(null);
    setBusy(ids);
    const result = await bulkDeleteItems(kind, ids);
    setBusy([]);
    setDeleting(false);

    if (result.status === "error") {
      setError(result.message ?? "That couldn't be deleted.");
      return;
    }
    leave();
    // A delete genuinely removes a row from the list, so this one has to
    // re-read — there is nothing left locally to show in its place.
    router.refresh();
  }

  async function arrange(ids: string[]) {
    setError(null);
    setBusy(ids);
    const result = await arrangeProjects(ids);
    setBusy([]);
    if (result.status === "error") {
      setError(result.message ?? "The new order wasn't saved.");
      return;
    }
    setOrder(ids);
    leave();
  }

  const menuItem = all.find((item) => item.id === menuFor) ?? null;
  const name = kind === "project" ? "work" : "note";

  const tools =
    mode === "select" ? (
      <button type="button" onClick={leave} className={cn(QUIET, "text-ink")}>Done</button>
    ) : (
      <>
        {canArrange && (
          <button
            type="button"
            disabled={!sync.reachable}
            onClick={() => {
              setError(null);
              setMode("arrange");
            }}
            className={cn(QUIET, "disabled:opacity-40")}
          >
            Arrange
          </button>
        )}
        {all.length > 0 && <button type="button" onClick={() => setMode("select")} className={QUIET}>Select</button>}
      </>
    );

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">{title}</h1>
        {mode !== "arrange" && (
          <Link href={newHref} prefetch={false} className="flex min-h-12 shrink-0 items-center gap-1.5 rounded-md bg-hl pl-3 pr-4 text-sm font-semibold text-hl-ink">
            <StudioIcon name="plus" size={18} />
            New {name}
          </Link>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-md border border-red bg-red-soft px-3.5 py-3 text-sm text-red">
          {error}
        </p>
      )}

      {mode === "arrange" ? (
        <div className="mt-3">
          <ArrangeWorks items={live} saving={busy.length > 0} onSave={(ids) => void arrange(ids)} onCancel={leave} />
        </div>
      ) : (
        <>
          {ways.length > 1 && (
            <div role="group" aria-label={`Which ${name}s to show`} className="-mx-4 mt-3 flex overflow-x-auto px-1 [scrollbar-width:none] sm:-mx-3 sm:px-0 [&::-webkit-scrollbar]:hidden">
              {ways.map((option) => (
                <button key={option.value} type="button" aria-pressed={chosen === option.value} onClick={() => setWay(option.value)} className={cn("min-h-12 shrink-0 rounded-md px-3 text-base transition-colors", chosen === option.value ? "bg-raise font-medium text-ink" : "text-soft hover:text-ink")}>{option.label}</button>
              ))}
            </div>
          )}

          {items.length >= ENOUGH_TO_SEARCH && (
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="mt-3 min-h-12 w-full rounded-md border border-line bg-raise px-3.5 text-base text-ink outline-none transition-colors placeholder:text-faint focus:border-pen"
            />
          )}

          {sections.length === 0 && (
            <div className="mt-8 border-y border-line py-10 text-center">
              <p className="text-base text-soft">{all.length === 0 ? `No ${name}s yet.` : "Nothing matches that."}</p>
              {all.length > 0 && (
                <button type="button" onClick={() => { setSearch(""); setWay("all"); }} className="mt-1 min-h-12 px-3 text-sm font-medium text-pen underline underline-offset-4">Show all of them</button>
              )}
            </div>
          )}

          {sections.map((section, index) => (
            <section key={section.name} aria-label={section.name} className={index === 0 ? "mt-3" : "mt-9"}>
              <div className="flex min-h-12 items-center justify-between gap-3">
                <h2 className="font-display text-lg font-semibold">{section.name}</h2>
                {index === 0 && <div className="-mr-3 flex shrink-0">{tools}</div>}
              </div>
              <ul className="divide-y divide-line border-y border-line">
                {section.rows.map((item) => (
                  <Row
                    key={item.id}
                    item={item}
                    kind={kind}
                    busy={busy.includes(item.id)}
                    selecting={mode === "select"}
                    selected={selected.includes(item.id)}
                    onSelect={(on) => {
                      setDeleting(false);
                      setSelected((current) => (on ? [...current, item.id] : current.filter((id) => id !== item.id)));
                    }}
                    onMenu={() => setMenuFor(item.id)}
                  />
                ))}
              </ul>
            </section>
          ))}
        </>
      )}

      <ActionSheet
        open={menuItem !== null}
        onClose={() => setMenuFor(null)}
        title={menuItem?.title || "Untitled"}
        subtitle={menuItem?.status === "published" ? "On the site" : "Draft, only you can see it"}
        items={menuItem ? rowActions(menuItem) : []}
      />

      {mode === "select" && (
        <div className="sticky bottom-[calc(64px+env(safe-area-inset-bottom))] z-10 -mx-4 mt-6 border-t border-line bg-paper px-4 py-3 sm:mx-0 sm:px-0 lg:bottom-0">
          {deleting ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="grow text-sm font-semibold text-red">Delete {selected.length === 1 ? `this ${name}` : `these ${selected.length} ${name}s`} for good? This can&apos;t be undone.</p>
              <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
                <button type="button" onClick={() => setDeleting(false)} className="min-h-12 rounded-md border border-line-strong px-5 text-sm font-semibold text-ink">Keep {selected.length === 1 ? "it" : "them"}</button>
                <button type="button" disabled={busy.length > 0} onClick={() => void remove(selected)} className="min-h-12 rounded-md bg-red px-5 text-sm font-semibold text-red-ink disabled:opacity-50">{busy.length > 0 ? "Deleting…" : "Delete"}</button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <p aria-live="polite" className="grow text-sm text-soft">{selected.length === 0 ? `Tap the ${name}s you mean.` : `${selected.length} selected`}</p>
              <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto">
                <button type="button" disabled={!sync.reachable || busy.length > 0 || selected.length === 0} onClick={() => void setStatus(selected, "published")} className="min-h-12 rounded-md border border-line-strong px-4 text-sm font-semibold text-ink disabled:opacity-40">Publish</button>
                <button type="button" disabled={!sync.reachable || busy.length > 0 || selected.length === 0} onClick={() => void setStatus(selected, "draft")} className="min-h-12 rounded-md border border-line-strong px-4 text-sm font-semibold text-ink disabled:opacity-40">To draft</button>
                <button type="button" disabled={!sync.reachable || busy.length > 0 || selected.length === 0} onClick={() => setDeleting(true)} className="min-h-12 rounded-md px-4 text-sm font-semibold text-red disabled:opacity-40">Delete</button>
              </div>
              {!sync.reachable && <StatusLine tone="neutral">Publishing and deleting need a connection.</StatusLine>}
            </div>
          )}
        </div>
      )}
    </div>
  );

  function rowActions(item: DirectoryItem): ActionItem[] {
    const editHref = `/admin/${kind === "project" ? "projects" : "journal"}/${item.id}`;
    const published = item.status === "published";
    const offline = !sync.reachable;

    return [
      { id: "edit", label: "Edit", href: editHref },
      ...(published && !item.hiddenReasons?.length && item.slug
        ? [{ id: "view", label: "See it on the site", href: `${publicBase}/${item.slug}`, external: true } as ActionItem]
        : []),
      published
        ? {
            id: "unpublish",
            label: "Move to drafts",
            detail: offline ? "Needs a connection" : "Takes it off the site",
            disabled: offline,
            onSelect: () => void setStatus([item.id], "draft"),
          }
        : {
            id: "publish",
            label: "Publish",
            detail: offline ? "Needs a connection" : "Puts it on the site",
            disabled: offline,
            onSelect: () => void setStatus([item.id], "published"),
          },
      {
        id: "delete",
        label: "Delete",
        tone: "danger",
        disabled: offline,
        confirm: `Delete “${item.title || "this"}” for good? This can't be undone.`,
        onSelect: () => void remove([item.id]),
      },
    ];
  }
}

/** One work or note. The whole row is the target, to open it or to tick it. */
function Row({ item, kind, busy, selecting, selected, onSelect, onMenu }: {
  item: DirectoryItem;
  kind: "project" | "journal";
  busy: boolean;
  selecting: boolean;
  selected: boolean;
  onSelect: (on: boolean) => void;
  onMenu: () => void;
}) {
  const face = "flex min-h-[76px] min-w-0 flex-1 items-center gap-3.5 py-2.5 transition-colors";
  const inside = (
    <>
      <Thumb src={item.image} kind={kind} corner={item.group === "digital-lab"} />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-base font-medium leading-snug text-ink">{item.title || "Untitled"}</span>
        <span className="mt-0.5 block truncate text-sm text-soft">{[item.featured && "Pinned", item.meta].filter(Boolean).join(" · ")}</span>
      </span>
    </>
  );

  return (
    <li className={cn("transition-opacity", busy && "opacity-60")}>
      <div className="flex items-stretch">
        {selecting ? (
          <label className={cn(face, "cursor-pointer")}>
            <input type="checkbox" checked={selected} onChange={(event) => onSelect(event.target.checked)} className="h-6 w-6 shrink-0 accent-[var(--pen)]" />
            {inside}
          </label>
        ) : (
          <>
            <Link href={`/admin/${kind === "project" ? "projects" : "journal"}/${item.id}`} prefetch={false} className={cn(face, "hover:bg-raise active:bg-card-hover")}>
              {inside}
            </Link>
            <MoreButton onClick={onMenu} label={`More actions for ${item.title || "Untitled"}`} className="self-center" />
          </>
        )}
      </div>
      {item.hiddenReasons?.length ? (
        <div className="pb-3">
          <HiddenNotice reasons={item.hiddenReasons} />
        </div>
      ) : null}
    </li>
  );
}
