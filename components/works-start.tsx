import { Fragment } from "react";
import Link from "next/link";
import type { Project } from "@/lib/types";
import { startWith } from "@/lib/works-fields";

/** For somebody with a minute: where to start, in one sentence. The order is the one Hilman chose in Studio. */
export function WorksStart({ projects }: { projects: Project[] }) {
  const works = startWith(projects);
  if (works.length === 0) return null;
  return (
    <p className="mt-3 text-lg text-pretty leading-relaxed text-soft">
      If you only have a minute, start with{" "}
      {works.map((work, at) => (
        <Fragment key={work.id}>
          {at === 0 ? "" : at === works.length - 1 ? " or " : ", "}
          <Link href={`/works/${work.slug}`} className="font-medium text-pen underline underline-offset-4">{work.title}</Link>
        </Fragment>
      ))}
      .
    </p>
  );
}
