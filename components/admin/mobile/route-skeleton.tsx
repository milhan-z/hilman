/**
 * What a screen looks like before its data arrives.
 *
 * Deliberately not a spinner. A spinner says "something is happening
 * somewhere"; a skeleton in the shape of the destination says "this is Works,
 * and they are coming", which is the thing a tap needs to confirm within the
 * first frame.
 *
 * Server components, no "use client": these are prefetched along with the
 * route, so they have to cost nothing to render.
 */

function Bar({ w, h = "h-4" }: { w: string; h?: string }) {
  return <div aria-hidden className={`${h} ${w} rounded bg-line`} />;
}

/** The pulse is one animation on the wrapper, not one per bar. */
function Pulse({ children }: { children: React.ReactNode }) {
  return <div className="animate-pulse motion-reduce:animate-none">{children}</div>;
}

/**
 * `pictures`: the lists of works and notes, which are a picture and two lines
 * a row. The others are two lines.
 */
export function ListSkeleton({ title, rows = 6, pictures = false }: { title: string; rows?: number; pictures?: boolean }) {
  return (
    <div className="max-w-4xl">
      <h1 className="flex min-h-12 items-center font-display text-2xl font-bold sm:text-3xl">{title}</h1>
      <Pulse>
        <ul aria-hidden className="mt-6 divide-y divide-line border-y border-line">
          {Array.from({ length: rows }, (_, index) => (
            <li
              key={index}
              className="flex min-h-[76px] items-center gap-3.5"
              // Later rows matter less; fading them stops the page reading as
              // a wall of grey bars.
              style={{ opacity: 1 - index * 0.13 }}
            >
              {pictures && <div className="h-14 w-[4.5rem] shrink-0 rounded-[3px] bg-line" />}
              <div className="min-w-0 flex-1 space-y-2">
                <Bar w="w-2/3" />
                <Bar w="w-1/3" h="h-3" />
              </div>
            </li>
          ))}
        </ul>
      </Pulse>
      <p className="sr-only" role="status">
        Loading {title.toLowerCase()}…
      </p>
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div className="max-w-6xl space-y-6">
      <Pulse>
        <div className="space-y-6">
          <div className="space-y-2">
            <Bar w="w-48" h="h-7" />
            <Bar w="w-32" h="h-4" />
          </div>
          <div className="h-[76px] rounded-lg border border-line bg-surface" />
          <div className="grid grid-cols-2 gap-2.5">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="h-[68px] rounded-lg border border-line bg-surface" />
            ))}
          </div>
          <div className="space-y-2.5">
            <Bar w="w-24" h="h-4" />
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="h-14 rounded-lg border border-line bg-surface" />
            ))}
          </div>
        </div>
      </Pulse>
      <p className="sr-only" role="status">
        Loading the studio…
      </p>
    </div>
  );
}

export function EditorSkeleton() {
  return (
    <div className="space-y-4">
      <Pulse>
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Bar w="w-8" h="h-8" />
            <Bar w="w-40" h="h-5" />
          </div>
          <Bar w="w-28" h="h-3" />
          <div className="h-12 rounded-md border border-line bg-surface" />
          <div className="space-y-3 rounded-lg border border-line bg-surface p-5">
            <Bar w="w-3/4" h="h-8" />
            <Bar w="w-1/2" h="h-4" />
            <div className="pt-4" />
            <Bar w="w-full" h="h-4" />
            <Bar w="w-full" h="h-4" />
            <Bar w="w-4/5" h="h-4" />
          </div>
        </div>
      </Pulse>
      <p className="sr-only" role="status">
        Opening the editor…
      </p>
    </div>
  );
}
