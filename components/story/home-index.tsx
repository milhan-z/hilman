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
    <section aria-labelledby="home-index-heading" className="mx-auto max-w-wide px-5 pt-10 sm:px-8 sm:pt-24 lg:px-12">
      <h2 id="home-index-heading" className="font-display text-3xl font-semibold leading-[1.08] tracking-tight text-balance sm:text-4xl">{heading}</h2>
      <div className="mt-4 grid gap-x-24 gap-y-5 sm:mt-10 sm:gap-y-12 lg:grid-cols-2">
        <Group group={first} />
        <div className="min-w-0 space-y-5 sm:space-y-10">
          {rest.map((group) => <Group key={group.title} group={group} />)}
        </div>
      </div>
    </section>
  );
}

function Group({ group }: { group: IndexGroup }) {
  return (
    <div className="min-w-0">
      <h3 className="font-semibold sm:text-lg">{group.title}</h3>
      {group.rows.length > 0 ? (
        <ul className="mt-0.5 sm:mt-2">
          {group.rows.map((row) => (
            <li key={row.href}>
              <Link href={row.href} className="story-row group">
                <span className="min-w-0 break-words font-display text-lg font-medium leading-snug transition-colors group-hover:text-pen sm:text-xl">{row.label}</span>
                <span aria-hidden className="story-dots" />
                {row.detail && <span className="max-w-[14rem] shrink-0 text-right text-[0.8125rem] leading-snug text-soft sm:max-w-none sm:text-sm">{row.detail}</span>}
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
