import Link from "next/link";
import { Thumb } from "./thumb";

export interface RecentRow {
  id: string;
  kind: "project" | "journal";
  title: string;
  status: string;
  /** "9 h ago" */
  when: string;
  image: string | null;
  /** Shown by its top left corner, like the site does with an interface. */
  corner: boolean;
}

/** What you touched last, on Studio's Home. Drafts say so; being on the site is the normal thing. */
export function RecentList({ rows }: { rows: RecentRow[] }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {rows.map((row) => (
        <li key={`${row.kind}-${row.id}`}>
          <Link
            href={`/admin/${row.kind === "project" ? "projects" : "journal"}/${row.id}`}
            prefetch={false}
            className="flex min-h-[76px] items-center gap-3.5 py-2.5 transition-colors hover:bg-raise active:bg-card-hover"
          >
            <Thumb src={row.image} kind={row.kind} corner={row.corner} />
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-base font-medium leading-snug text-ink">{row.title || "Untitled"}</span>{" "}
              <span className="mt-0.5 block truncate text-sm text-soft">
                {[row.status !== "published" && "Draft", row.kind === "project" ? "Work" : "Note", row.when].filter(Boolean).join(" · ")}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
