import { useId } from "react";

/** The rubber stamp an entry gets once somebody has read it to the end, with the day they did. */
export function ReadStamp({ day }: { day: string }) {
  const ring = useId();
  return (
    <svg aria-hidden className="read-stamp" viewBox="0 0 120 120" fill="none" stroke="currentColor">
      <circle cx="60" cy="60" r="56.5" strokeWidth="3" />
      <circle cx="60" cy="60" r="36" strokeWidth="1.75" />
      <defs>
        <path id={`${ring}t`} d="M17.5 60a42.5 42.5 0 0 1 85 0" />
        <path id={`${ring}b`} d="M10 60a50 50 0 0 0 100 0" />
      </defs>
      <g fill="currentColor" stroke="none" fontWeight="700" textAnchor="middle">
        <text fontSize="11.5" letterSpacing="1.7"><textPath href={`#${ring}t`} startOffset="50%">READ TO THE END</textPath></text>
        <text fontSize="10" letterSpacing="1.5"><textPath href={`#${ring}b`} startOffset="50%">HILMAN’S JOURNAL</textPath></text>
        <text x="60" y="66" fontSize="17">{day}</text>
      </g>
    </svg>
  );
}
