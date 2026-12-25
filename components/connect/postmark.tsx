import { useId } from "react";

/** The cancellation that lands on the stamp once the card has gone: where, and on which day. */
export function Postmark({ day }: { day: string }) {
  const ring = useId();
  return (
    <svg aria-hidden className="postmark" viewBox="0 0 168 84" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="42" cy="42" r="39" />
      <circle cx="42" cy="42" r="25" />
      <path id={ring} d="M42 42m-29.5 0a29.5 29.5 0 1 1 59 0a29.5 29.5 0 1 1 -59 0" stroke="none" />
      <text fill="currentColor" stroke="none" fontSize="10.5" fontWeight="700" letterSpacing="2.2">
        <textPath href={`#${ring}`} startOffset="25%" textAnchor="middle">SURABAYA</textPath>
        <textPath href={`#${ring}`} startOffset="75%" textAnchor="middle">HILMAN</textPath>
      </text>
      <text x="42" y="46" fill="currentColor" stroke="none" fontSize="11.5" fontWeight="700" textAnchor="middle">{day}</text>
      {[20, 34, 48, 62].map((y) => <path key={y} d={`M80 ${y}q11 -9 22 0t22 0t22 0t22 0`} />)}
    </svg>
  );
}
