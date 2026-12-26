export interface LabRow {
  label: string;
  things: { name: string; href: string }[];
}

/** What is on the page and what of it can be tried, one line each, every name a way to it. */
export function LabContents({ rows }: { rows: LabRow[] }) {
  return (
    <nav aria-label="In the Lab">
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
        {rows.filter((row) => row.things.length > 0).map((row) => (
          <div key={row.label} className="contents">
            <dt className="font-hand text-lg leading-[1.35] text-faint">{row.label}</dt>
            <dd className="flex flex-wrap gap-x-3.5">
              {row.things.map((thing) => (
                <a key={thing.href} href={thing.href} className="py-0.5 font-medium text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:text-pen">{thing.name}</a>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </nav>
  );
}
