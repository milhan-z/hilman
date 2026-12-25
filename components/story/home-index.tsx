import Link from "next/link";
import { ArrowLink } from "@/components/ui";

export interface IndexRow {
  href: string;
  label: string;
  /** What stands at the end of the dots: a year, a prize, a date, a few words. */
  detail?: string;
}

export interface IndexGroup {
  title: string;
  rows: IndexRow[];
  /** Said instead of rows when there are none to show, or they could not be read. */
  empty?: string;
  /** The full page these rows are a part of, when there is one. */
  more?: { href: string; label: string };
}

/**
 * The contents page at the back of the notebook: everything the scroll above
 * did not stop at, by name, with dots running to the year. Names and not
 * cards, because the pages they lead to have the pictures.
 *
 * The first group has the left side to itself; the rest share the right.
 */
export function HomeIndex({ heading, groups }: { heading: string; groups: IndexGroup[] }) {
  const [first, ...rest] = groups;
  return (
    <section aria-labelledby="home-index-heading" className="mx-auto max-w-wide px-5 pt-20 sm:px-8 sm:pt-28 lg:px-12">
      <h2 id="home-index-heading" className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-balance sm:text-5xl">{heading}</h2>
      <div className="mt-10 grid gap-x-24 gap-y-12 sm:mt-14 lg:grid-cols-2">
        <Group group={first} />
        <div className="min-w-0 space-y-12">
          {rest.map((group) => <Group key={group.title} group={group} />)}
        </div>
      </div>
    </section>
  );
}

function Group({ group }: { group: IndexGroup }) {
  return (
    <div className="min-w-0">
      <h3 className="text-lg font-semibold">{group.title}</h3>
      {group.rows.length > 0 ? (
        <ul className="mt-2">
          {group.rows.map((row) => (
            <li key={row.href}>
              <Link href={row.href} className="story-row group">
                <span className="min-w-0 break-words font-display text-xl font-medium leading-snug transition-colors group-hover:text-pen sm:text-2xl">{row.label}</span>
                <span aria-hidden className="story-dots" />
                {row.detail && <span className="max-w-[8.5rem] shrink-0 text-balance text-right text-sm leading-snug text-soft sm:max-w-none">{row.detail}</span>}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        group.empty && <p className="mt-3 max-w-sm text-soft">{group.empty}</p>
      )}
      {group.more && <ArrowLink href={group.more.href} className="mt-1">{group.more.label}</ArrowLink>}
    </div>
  );
}
