/** The top of every list and form in Studio: its name, what you can start there, and a line when the name is not enough. */
export function ScreenHeading({ title, line, children }: { title: string; line?: string; children?: React.ReactNode }) {
  return (
    <header>
      <div className="flex min-h-12 items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">{title}</h1>
        {children}
      </div>
      {line && <p className="mt-1 max-w-prose text-sm leading-relaxed text-soft">{line}</p>}
    </header>
  );
}
