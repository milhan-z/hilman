import type { WayToReach } from "@/lib/ways-to-reach";
import { CopyButton } from "./copy-button";

/**
 * His email, his names on the networks, his CV: said in words, not in icons,
 * because an address is something people read, copy and pass on.
 */
export function WaysToReach({ ways }: { ways: WayToReach[] }) {
  if (ways.length === 0) return null;
  return (
    <dl className="connect-ways">
      {ways.map((way) => {
        const away = /^https?:/.test(way.href);
        return (
          <div key={way.label}>
            <dt>{way.label}</dt>
            <dd>
              <a href={way.href} {...(away && { target: "_blank", rel: "noopener noreferrer" })}>
                {way.words}
                {away && <span className="sr-only"> (opens in a new tab)</span>}
              </a>
              {way.copy && <CopyButton value={way.copy} />}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
